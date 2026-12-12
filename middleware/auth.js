const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/env');

function unauthorized(req, res) {
  if (req.accepts(['html', 'json']) === 'json') {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  return res.redirect('/login');
}

module.exports = function auth(req, res, next) {
  const token = req.session && req.session.token;
  if (!token) {
    return unauthorized(req, res);
  }

  try {
    jwt.verify(token, getJwtSecret());
    return next();
  } catch (err) {
    return unauthorized(req, res);
  }
};
