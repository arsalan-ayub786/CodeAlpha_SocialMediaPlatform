require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

require('./db'); // database aur tables initialize karta hai

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Frontend files (HTML, CSS, JS) public folder se serve hoti hain
app.use(express.static(path.join(__dirname, 'public')));

// ---------- API routes ----------
app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api', require('./routes/comments'));
app.use('/api/users', require('./routes/users'));

// Ye hamesha sab API routes ke baad aata hai
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});