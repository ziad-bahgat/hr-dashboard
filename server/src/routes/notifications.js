import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

router.get('/', (req, res) => {
  const data = db.listNotificationsForUser(req.user.id);
  res.json(data);
});

router.post('/:id/read', (req, res) => {
  const id = Number(req.params.id);
  db.markNotificationAsRead(id);
  res.json({ ok: true });
});

router.post('/read-all', (req, res) => {
  db.markAllNotificationsAsRead(req.user.id);
  res.json({ ok: true });
});

export default router;