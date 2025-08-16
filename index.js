import 'dotenv/config';
if (!process.env.JWT_SECRET) {
  console.warn('WARNING: JWT_SECRET not set; using insecure dev fallback. Set JWT_SECRET in backend/.env');
}

import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';
import videoRoutes from './routes/videoRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { initDb } from './lib/db.js';
import { seedDefaults } from './lib/seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 5000;

// Ensure uploads/videos exists
const uploadDir = path.join(__dirname, 'uploads', 'videos');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// DB init
initDb();

// Seed defaults (idempotent; will only add missing stuff)
await seedDefaults();

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: process.env.ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(morgan('dev'));

// Serve uploaded videos statically
const staticUploadDir = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads', 'videos');
app.use('/uploads/videos', express.static(staticUploadDir));

const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads', 'videos');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

app.get('/', (_req, res) => res.json({ message: 'tiktiny backend ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
