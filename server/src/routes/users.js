import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { db } from '../db.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

const uploadDir = path.resolve('server/uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `avatar_${req.user.id}${ext}`);
  },
});
const upload = multer({ storage });

// Current user's details
router.get('/me', (req, res) => {
  const details = db.getUserDetails(req.user.id);
  res.json(details);
});

// Update current profile (name, avatar, socials)
router.put('/me', (req, res) => {
  const { name, avatarUrl, linkedinUrl, whatsapp } = req.body || {};
  const updated = db.updateUserProfile(req.user.id, {
    name,
    profile_url: avatarUrl,
    linkedin_url: linkedinUrl,
    whatsapp,
  });
  res.json(updated);
});

// Manager: Update specific employee balances manually
router.put('/:id/balances', requireRole('Manager'), (req, res) => {
  const id = Number(req.params.id);
  const { annualBalance, casualBalance } = req.body || {};
  
  // Natively update using raw database execute to bypass massive updates if we only need balances
  db.database.prepare(
    `UPDATE users SET annual_balance = ?, casual_balance = ?, updated_at = ? WHERE id = ?`
  ).run(annualBalance, casualBalance, new Date().toISOString(), id);
  
  res.json({ ok: true, annual_balance: annualBalance, casual_balance: casualBalance });
});

// Upload avatar
router.post('/me/avatar', upload.single('avatar'), (req, res) => {
  const relPath = `/uploads/${path.basename(req.file.path)}`;
  const updated = db.updateUserProfile(req.user.id, { profile_url: relPath });
  res.json(updated);
});

// Change password
router.put('/me/password', (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long' });
  }
  if (!/\d/.test(newPassword)) {
    return res.status(400).json({ error: 'New password must contain at least one number' });
  }

  const user = db.getUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (currentPassword && !bcrypt.compareSync(currentPassword, user.password_hash)) {
    return res.status(400).json({ error: 'Current password incorrect' });
  }
  const hash = bcrypt.hashSync(newPassword, 10);
  db.changeUserPassword(req.user.id, hash);
  res.json({ ok: true });
});

// Users listing
router.get('/', (req, res) => {
  if (req.user.role === 'Viewer' || req.user.role === 'Manager') {
    const data = db.getAllUserStats();
    return res.json(data);
  }
  const data = db.listUsers();
  res.json(data);
});

// Manager: live attendance + weekly schedule for all employees
router.get('/tracking', requireRole('Manager'), (req, res) => {
  try {
    const liveStatus = db.getAllEmployeesLiveStatus();

    const now = new Date();
    const currentYear  = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-based

    const result = liveStatus.map(emp => {
      const assignedShifts    = db.getEmployeeShifts(emp.id);
      const scheduledHours    = db.getScheduledHoursForMonth(emp.id, currentYear, currentMonth);
      return { ...emp, assignedShifts, scheduledHoursThisMonth: Math.round(scheduledHours * 100) / 100 };
    });

    res.json(result);
  } catch (error) {
    console.error('Error fetching employee tracking data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Specific user details (Viewer and Manager)
router.get('/:id', requireRole('Viewer', 'Manager'), (req, res) => {
  const userId = Number(req.params.id);
  const details = db.getUserDetails(userId);
  if (!details) return res.status(404).json({ error: 'Not found' });
  
  // Get comprehensive details including shifts and tasks
  const comprehensiveDetails = db.getUserProfile(userId);
  res.json(comprehensiveDetails);
});

// Comprehensive employee details with shifts, tasks, and hours (Viewer and Manager)
router.get('/:id/comprehensive', requireRole('Viewer', 'Manager'), (req, res) => {
  const userId = Number(req.params.id);
  const details = db.getUserDetails(userId);
  if (!details) return res.status(404).json({ error: 'Not found' });
  
  try {
    const comprehensiveDetails = db.getUserProfile(userId);

    const now = new Date();
    const currentMonth = now.getMonth() + 1; // 1-based
    const currentYear = now.getFullYear();

    // Scheduled hours: sum start→end from assigned shifts this month
    const totalHoursScheduled = db.getScheduledHoursForMonth(userId, currentYear, currentMonth);

    // Worked hours: sum completed check-in/check-out sessions this month
    const monthlyShifts = comprehensiveDetails.shifts.filter(shift => {
      if (!shift.check_in_time || !shift.check_out_time) return false;
      const d = new Date(shift.check_in_time);
      return d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear;
    });
    const totalHoursWorked = monthlyShifts.reduce((total, shift) => {
      const checkIn  = new Date(shift.check_in_time);
      const checkOut = new Date(shift.check_out_time);
      return total + Math.max(0, (checkOut - checkIn) / (1000 * 60 * 60));
    }, 0);

    // Current status
    const currentShift = db.getOpenShiftForUser(userId);
    const currentStatus   = currentShift ? 'In' : 'Out';
    const currentLocation = currentShift?.check_in_location_name || 'N/A';
    const lastCheckIn     = currentShift?.check_in_time || null;

    // Assigned shifts (from employee-shifts table)
    const assignedShifts = db.getEmployeeShifts(userId);

    const result = {
      ...comprehensiveDetails,
      currentStatus,
      currentLocation,
      lastCheckIn,
      totalHoursScheduled: Math.round(totalHoursScheduled * 100) / 100,
      totalHoursWorked:    Math.round(totalHoursWorked    * 100) / 100,
      monthlyShifts,
      assignedShifts,
    };

    res.json(result);
  } catch (error) {
    console.error('Error getting comprehensive employee details:', error);
    res.status(500).json({ error: 'Internal server error' });
  }

});


export default router;