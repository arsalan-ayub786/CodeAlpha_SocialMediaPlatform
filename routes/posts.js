const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// Har post ke saath author, like count, comment count aur "maine like kiya?" wapas bhejta hai
const POST_SELECT = `
  SELECT
    p.id, p.content, p.created_at,
    u.id AS user_id, u.name, u.username, u.avatar_color,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS like_count,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
    EXISTS (SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked_by_me
  FROM posts p
  JOIN users u ON u.id = p.user_id
`;

function shape(row) {
  return { ...row, liked_by_me: !!row.liked_by_me };
}

// GET /api/posts
// ?feed=following  -> sirf meri aur follow kiye hue logon ki posts
// ?user=username   -> kisi ek user ki posts (profile page ke liye)
// ?limit=20&offset=0
router.get('/', auth, (req, res) => {
  const me = req.user.id;
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
  const offset = parseInt(req.query.offset, 10) || 0;

  let sql = POST_SELECT + ' WHERE 1=1';
  const params = [me];

  if (req.query.feed === 'following') {
    sql += ' AND (p.user_id = ? OR p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?))';
    params.push(me, me);
  }
  if (req.query.user) {
    sql += ' AND u.username = ?';
    params.push(String(req.query.user).toLowerCase());
  }

  sql += ' ORDER BY p.id DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  res.json(db.prepare(sql).all(...params).map(shape));
});

// GET /api/posts/:id
router.get('/:id', auth, (req, res) => {
  const row = db.prepare(POST_SELECT + ' WHERE p.id = ?').get(req.user.id, req.params.id);
  if (!row) return res.status(404).json({ error: 'Post not found' });
  res.json(shape(row));
});

// POST /api/posts   Body: { content }
router.post('/', auth, (req, res) => {
  const content = (req.body.content || '').trim();

  if (!content) return res.status(400).json({ error: 'Post cannot be empty' });
  if (content.length > 500) return res.status(400).json({ error: 'Post is too long (max 500 characters)' });

  const result = db
    .prepare('INSERT INTO posts (user_id, content) VALUES (?, ?)')
    .run(req.user.id, content);

  const row = db.prepare(POST_SELECT + ' WHERE p.id = ?').get(req.user.id, result.lastInsertRowid);
  res.status(201).json(shape(row));
});

// DELETE /api/posts/:id   (sirf apni post)
router.delete('/:id', auth, (req, res) => {
  const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own posts' });
  }

  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  res.json({ message: 'Post deleted' });
});

// POST /api/posts/:id/like   (like ho to unlike, unlike ho to like)
router.post('/:id/like', auth, (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const existing = db
    .prepare('SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?')
    .get(req.user.id, post.id);

  if (existing) {
    db.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run(req.user.id, post.id);
  } else {
    db.prepare('INSERT INTO likes (user_id, post_id) VALUES (?, ?)').run(req.user.id, post.id);
  }

  const like_count = db.prepare('SELECT COUNT(*) AS c FROM likes WHERE post_id = ?').get(post.id).c;
  res.json({ liked: !existing, like_count });
});

module.exports = router;