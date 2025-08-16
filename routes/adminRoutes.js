import express from 'express';
import { getDb } from '../lib/db.js';

const router = express.Router();
const db = getDb();

// Promote a user to creator (requires header X-Admin-Secret matching env CREATOR_PROMO_SECRET)
router.post('/promote-creator', (req, res) => {
  const secret = req.headers['x-admin-secret'];
  if (!secret || secret !== process.env.CREATOR_PROMO_SECRET) return res.status(403).json({ success:false, message: 'Forbidden' });
  const { email } = req.body;
  if (!email) return res.status(400).json({ success:false, message: 'Missing email' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user) return res.status(404).json({ success:false, message: 'User not found' });
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run('creator', user.id);
  res.json({ success:true, message: `User ${email} promoted to creator` });
});

export default router;

import { seedDefaults } from '../lib/seed.js';

// ...

// Re-seed on demand (requires X-Admin-Secret header)
router.post('/seed-defaults', async (req, res) => {
  const secret = req.headers['x-admin-secret'];
  if (!secret || secret !== process.env.CREATOR_PROMO_SECRET) {
    return res.status(403).json({ success:false, message: 'Forbidden' });
  }
  await seedDefaults();
  res.json({ success:true, message: 'Seeding attempted; check server logs for details.' });
});

