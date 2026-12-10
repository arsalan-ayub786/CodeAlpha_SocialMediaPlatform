const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// Users ki list ke liye (search, suggestions, followers, following)
const LIST_SELECT = `
  SELECT
    u.id, u.name, u.username, u.bio, u.avatar_color,
    EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.following_id = u.id) AS is_following
  FROM users u
`;

function shapeList(rows) {
  return rows.map((r) => ({ ...r, is_following: !!r.is_following }));
}

// GET /api/users/search?q=ali
router.get('/search', auth, (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json([]);

  const like = `%${q}%`;
  const rows = db
    .prepare(LIST_SELECT + ' WHERE (u.name LIKE ? OR u.username LIKE ?) AND u.id != ? ORDER BY u.name LIMIT 20')
    .all(req.user.id, like, like, req.user.id);

  res.json(shapeList(rows));
});

// GET /api/users/suggestions  (jin ko main follow nahi karta)
router.get('/suggestions', auth, (req, res) => {
  const rows = db
    .prepare(`${LIST_SELECT}
      WHERE u.id != ?
        AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id = ?)
      ORDER BY u.id DESC LIMIT 5`)
    .all(req.user.id, req.user.id, req.user.id);

  res.json(shapeList(rows));
});

// PUT /api/users/me   Body: { name, bio }
router.put('/me', auth, (req, res) => {
  const name = (req.body.name || '').trim();
  const bio = (req.body.bio || '').trim();

  if (!name) return res.status(400).json({ error: 'Name cannot be empty' });
  if (name.length > 50) return res.status(400).json({ error: 'Name is too long (max 50 characters)' });
  if (bio.length > 160) return res.status(400).json({ error: 'Bio is too long (max 160 characters)' });

  db.prepare('UPDATE users SET name = ?, bio = ? WHERE id = ?').run(name, bio, req.user.id);

  const row = db
    .prepare('SELECT id, name, username, email, bio, avatar_color FROM users WHERE id = ?')
    .get(req.user.id);
  res.json(row);
});

// GET /api/users/:username   (profile)
router.get('/:username', auth, (req, res) => {
  const row = db
    .prepare(`
      SELECT
        u.id, u.name, u.username, u.bio, u.avatar_color, u.created_at,
        (SELECT COUNT(*) FROM posts WHERE user_id = u.id) AS post_count,
        (SELECT COUNT(*) FROM follows WHERE following_id = u.id) AS follower_count,
        (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) AS following_count,
        EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = u.id) AS is_following
      FROM users u
      WHERE u.username = ?
    `)
    .get(req.user.id, req.params.username.toLowerCase());

  if (!row) return res.status(404).json({ error: 'User not found' });

  res.json({ ...row, is_following: !!row.is_following, is_me: row.id === req.user.id });
});

// POST /api/users/:username/follow   (follow ho to unfollow, nahi to follow)
router.post('/:username/follow', auth, (req, res) => {
  const target = db
    .prepare('SELECT id FROM users WHERE username = ?')
    .get(req.params.username.toLowerCase());

  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot follow yourself' });
  }

  const existing = db
    .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
    .get(req.user.id, target.id);

  if (existing) {
    db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(req.user.id, target.id);
  } else {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(req.user.id, target.id);
  }

  const follower_count = db
    .prepare('SELECT COUNT(*) AS c FROM follows WHERE following_id = ?')
    .get(target.id).c;

  res.json({ following: !existing, follower_count });
});

// GET /api/users/:username/followers
router.get('/:username/followers', auth, (req, res) => {
  const target = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username.toLowerCase());
  if (!target) return res.status(404).json({ error: 'User not found' });

  const rows = db
    .prepare(`${LIST_SELECT}
      WHERE u.id IN (SELECT follower_id FROM follows WHERE following_id = ?)
      ORDER BY u.name`)
    .all(req.user.id, target.id);

  res.json(shapeList(rows));
});

// GET /api/users/:username/following
router.get('/:username/following', auth, (req, res) => {
  const target = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username.toLowerCase());
  if (!target) return res.status(404).json({ error: 'User not found' });

  const rows = db
    .prepare(`${LIST_SELECT}
      WHERE u.id IN (SELECT following_id FROM follows WHERE follower_id = ?)
      ORDER BY u.name`)
    .all(req.user.id, target.id);

  res.json(shapeList(rows));
});

module.exports = router;