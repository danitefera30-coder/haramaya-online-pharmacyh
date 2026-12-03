const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

function makeToken(user) {
  return jwt.sign(
    { id: user.user_id, name: user.full_name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

router.post('/register', async (req, res) => {
  try {
    const { full_name, email, password, phone } = req.body;
    if (!full_name || !email || !password) {
      return res.status(400).json({ message: 'Full name, email and password are required.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Password must contain at least 8 characters.' });
    }
    const [existing] = await db.execute('SELECT user_id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ message: 'This email is already registered.' });

    const hash = await bcrypt.hash(password, 12);
    const [result] = await db.execute(
      'INSERT INTO users (full_name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
      [full_name.trim(), email.toLowerCase().trim(), hash, phone || null, 'customer']
    );
    const user = { user_id: result.insertId, full_name, email, role: 'customer' };
    res.status(201).json({ message: 'Account created successfully.', token: makeToken(user), user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not create account.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const [rows] = await db.execute(
      'SELECT user_id, full_name, email, password_hash, role FROM users WHERE email = ?',
      [email.toLowerCase().trim()]
    );
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }
    const user = rows[0];
    delete user.password_hash;
    res.json({ message: 'Login successful.', token: makeToken(user), user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not log in.' });
  }
});

module.exports = router;
