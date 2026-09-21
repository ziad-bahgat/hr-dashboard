import { Router } from 'express';
import { db } from '../db.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

// List requests for current user (same as /me)
router.get('/', (req, res) => {
  const data = db.listRequestsForUser(req.user.id);
  res.json(data);
});

// Employee: create a request
router.post('/', (req, res) => {
  const { managerId, subject, type, body, startDate, endDate } = req.body || {};
  
  try {
    const created = db.createRequest({ userId: req.user.id, managerId, subject, type, body, startDate, endDate });
    
    if (managerId) {
      const notif = db.createNotification({
        userId: managerId,
        message: `New Leave Request pending from ${req.user.name || 'an Employee'}.`,
        type: 'Request'
      });
      const io = req.app.get('io');
      if (io) io.to(`user-${managerId}`).emit('notification', notif);
    }

    res.status(201).json(created);
  } catch (err) {
    if (err.message === 'COLLISION_DOUBLE_BOOKED') {
      return res.status(400).json({ error: 'You already have an existing leave request that overlaps with these dates. Double booking is not permitted.' });
    }
    console.error('Request Creation Error:', err);
    res.status(500).json({ error: 'Failed to create request.' });
  }
});

// Employee: list my requests
router.get('/me', (req, res) => {
  const data = db.listRequestsForUser(req.user.id);
  res.json(data);
});

// Manager: list pending requests
router.get('/pending', requireRole('Manager'), (req, res) => {
  const allManagerRequests = db.listRequestsForManager(req.user.id);
  const pendingOnly = allManagerRequests.filter(r => r.status === 'Under Review');
  res.json(pendingOnly);
});

// Manager: list ALL requests
router.get('/all-manager', requireRole('Manager'), (req, res) => {
  res.json(db.listRequestsForManager(req.user.id));
});

// Manager: update request status
router.put('/:id/status', requireRole('Manager'), (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  
  try {
    const updated = db.updateRequestStatus(id, status, req.user.id);
    if (!updated) return res.status(404).json({ error: 'Not found' });
    
    const notif = db.createNotification({
      userId: updated.user_id,
      message: `Your Leave Request for ${updated.start_date || 'A single Date'} to ${updated.end_date || 'A single Date'} was ${status}!`,
      type: 'Status Update'
    });
    
    const io = req.app.get('io');
    if (io) io.to(`user-${updated.user_id}`).emit('notification', notif);

    res.json(updated);
  } catch (err) {
    if (err.message === 'COLLISION_DOUBLE_BOOKED') {
      return res.status(400).json({ error: 'This employee already has an approved leave request that overlaps with these dates. Double booking is blocked by the system.' });
    }
    console.error('Status Error:', err);
    res.status(500).json({ error: 'Failed to update request status' });
  }
});

export default router;