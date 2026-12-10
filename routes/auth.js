const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

const COLORS = ['#6366f1', '#ec4899', '#f97316', '#14b8a6', '#0ea5e9', '#8b5cf6', '#f59e0b', '#22c55e'];

function makeToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email,
    bio: row.bio,
    avatar_color: row.avatar_color,
  };
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, username, email, password } = req.body;

  if (!name || !username || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({ error: 'Username must be 3-20 letters, numbers or underscore' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const cleanUsername = username.toLowerCase();
  const cleanEmail = email.toLowerCase();

  if (db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUsername)) {
    return res.status(409).json({ error: 'Username is already taken' });
  }
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail)) {
    return res.status(409).json({ error: 'Email is already registered' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];

  const result = db
    .prepare('INSERT INTO users (name, username, email, password, avatar_color) VALUES (?, ?, ?, ?, ?)')
    .run(name.trim(), cleanUsername, cleanEmail, hash, color);

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ token: makeToken(row), user: publicUser(row) });
});

// POST /api/auth/login  (identifier = email ya username)
router.post('/login', (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Email/username and password are required' });
  }

  const id = identifier.trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ? OR username = ?').get(id, id);

  if (!row || !bcrypt.compareSync(password, row.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  res.json({ token: makeToken(row), user: publicUser(row) });
});

// GET /api/auth/me  (login zaroori)
router.get('/me', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ error: 'User not found' });
  res.json(publicUser(row));
});

module.exports = router;