const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

const COMMENT_SELECT = `
  SELECT
    c.id, c.post_id, c.content, c.created_at,
    u.id AS user_id, u.name, u.username, u.avatar_color
  FROM comments c
  JOIN users u ON u.id = c.user_id
`;

// GET /api/posts/:postId/comments  (purana pehle, naya baad me)
router.get('/posts/:postId/comments', auth, (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const rows = db
    .prepare(COMMENT_SELECT + ' WHERE c.post_id = ? ORDER BY c.id ASC')
    .all(post.id);

  res.json(rows);
});

// POST /api/posts/:postId/comments   Body: { content }
router.post('/posts/:postId/comments', auth, (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const content = (req.body.content || '').trim();
  if (!content) return res.status(400).json({ error: 'Comment cannot be empty' });
  if (content.length > 300) {
    return res.status(400).json({ error: 'Comment is too long (max 300 characters)' });
  }

  const result = db
    .prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)')
    .run(post.id, req.user.id, content);

  const row = db.prepare(COMMENT_SELECT + ' WHERE c.id = ?').get(result.lastInsertRowid);
  res.status(201).json(row);
});

// DELETE /api/comments/:id  (apna comment, ya jis post par comment hai uska malik delete kar sakta hai)
router.delete('/comments/:id', auth, (req, res) => {
  const comment = db
    .prepare(`
      SELECT c.id, c.user_id, p.user_id AS post_owner_id
      FROM comments c
      JOIN posts p ON p.id = c.post_id
      WHERE c.id = ?
    `)
    .get(req.params.id);

  if (!comment) return res.status(404).json({ error: 'Comment not found' });

  if (comment.user_id !== req.user.id && comment.post_owner_id !== req.user.id) {
    return res.status(403).json({ error: 'You cannot delete this comment' });
  }

  db.prepare('DELETE FROM comments WHERE id = ?').run(comment.id);
  res.json({ message: 'Comment deleted' });
});

module.exports = router;