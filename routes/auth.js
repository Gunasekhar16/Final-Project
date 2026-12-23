const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../schema/user');
const { getJwtSecret } = require('../config/env');

router.get('/', (req, res) => {
  res.render('signup', { error: null });
});

router.get('/signup', (req, res) => {
  res.render('signup', { error: null });
});

router.get('/login', (req, res) => {
  res.render('login', { error: null });
});

router.post('/signup', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.render('signup', { error: 'Username, email, and password are required' });
  }

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      return res.render('signup', { error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, email, password: hashedPassword });
    await user.save();

    const token = jwt.sign({ id: user._id }, getJwtSecret(), { expiresIn: '7d' });
    req.session.token = token;
    return res.redirect('/books-list');
  } catch (err) {
    return res.render('signup', { error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.render('login', { error: 'Email and password are required' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.render('login', { error: 'User not found' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.render('login', { error: 'Invalid password' });
    }

    const token = jwt.sign({ id: user._id }, getJwtSecret(), { expiresIn: '7d' });
    req.session.token = token;
    return res.redirect('/books-list');
  } catch (err) {
    return res.render('login', { error: err.message });
  }
});

router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Failed to logout' });
    }
    return res.redirect('/login');
  });
});

module.exports = router;
