import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { getDb } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function titleFromFilename(filename) {
  const base = filename.replace(/\.[^/.]+$/, '');
  return base
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());
}

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function ensureUser(db, { email, display_name, role, password }) {
  const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) return existing;
  const password_hash = bcrypt.hashSync(password, 10);
  const info = db.prepare(
    'INSERT INTO users (email, password_hash, display_name, role) VALUES (?, ?, ?, ?)'
  ).run(email.toLowerCase(), password_hash, display_name, role);
  return db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
}

export async function seedDefaults() {
  const db = getDb();

  // Ensure upload dir exists (should already be created in index.js)
  const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads', 'videos');
  ensureDir(uploadDir);

  // Demo accounts (deterministic credentials for easy testing)
  const creator = ensureUser(db, {
    email: 'creator@tiktiny.local',
    display_name: 'Demo Creator',
    role: 'creator',
    password: 'SeedPass!234'
  });
  const alice = ensureUser(db, {
    email: 'alice@tiktiny.local',
    display_name: 'Alice',
    role: 'consumer',
    password: 'SeedPass!234'
  });
  const bob = ensureUser(db, {
    email: 'bob@tiktiny.local',
    display_name: 'Bob',
    role: 'consumer',
    password: 'SeedPass!234'
  });

  // Find local videos to seed
  const allowedExt = new Set(['.mp4', '.webm', '.ogg']);
  const files = fs.readdirSync(uploadDir)
    .filter(f => allowedExt.has(path.extname(f).toLowerCase()))
    .sort();

  let inserted = 0;
  for (const f of files) {
    const filepath = '/uploads/videos/' + f;
    const exists = db.prepare('SELECT id FROM videos WHERE filepath = ?').get(filepath);
    if (exists) continue;

    const title = titleFromFilename(f);
    const info = db.prepare(`
      INSERT INTO videos (title, publisher, producer, genre, age_rating, filepath, user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      title,
      'TikTiny Demos',
      'Seed Bot',
      'Demo',
      'PG',
      filepath,
      creator.id
    );
    const vidId = info.lastInsertRowid;

    // Seed some interactions
    // Likes
    try { db.prepare('INSERT INTO likes (user_id, video_id) VALUES (?, ?)').run(alice.id, vidId); } catch {}
    try { db.prepare('INSERT INTO likes (user_id, video_id) VALUES (?, ?)').run(bob.id, vidId); } catch {}

    // Ratings (upsert-style, but these are new)
    db.prepare('INSERT INTO ratings (user_id, video_id, stars) VALUES (?, ?, ?)').run(alice.id, vidId, 5);
    db.prepare('INSERT INTO ratings (user_id, video_id, stars) VALUES (?, ?, ?)').run(bob.id, vidId, 4);

    // Comments
    db.prepare('INSERT INTO comments (user_id, video_id, text) VALUES (?, ?, ?)').run(alice.id, vidId, 'Love this demo!');
    db.prepare('INSERT INTO comments (user_id, video_id, text) VALUES (?, ?, ?)').run(bob.id, vidId, 'Smooth playback 👍');

    inserted++;
  }

  if (inserted > 0) {
    console.log(`Seed: inserted ${inserted} video(s) into the feed.`);
  } else {
    console.log('Seed: no new videos found to insert (drop some files into uploads/videos).');
  }
}
