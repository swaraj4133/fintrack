const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

const generateTokens = (userId) => {
  const accessToken = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
  const refreshToken = jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
  return { accessToken, refreshToken };
};

const storeRefreshToken = async (userId, token, req) => {
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await query(
    'INSERT INTO refresh_tokens (user_id, token, expires_at, device_info, ip_address) VALUES ($1, $2, $3, $4, $5)',
    [userId, token, expiresAt, req.headers['user-agent']?.slice(0, 255), req.ip]
  );
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, currency = '₹' } = req.body;

    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const verifyToken = crypto.randomBytes(32).toString('hex');

    const result = await query(
      `INSERT INTO users (name, email, password_hash, currency, email_verify_token)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, currency, plan, mode`,
      [name, email, passwordHash, currency, verifyToken]
    );

    const user = result.rows[0];

    // Insert default categories
    const defaultCategories = [
      { name: 'Food & dining', type: 'expense', icon: '🍽', color: '#f59e0b' },
      { name: 'Transport', type: 'expense', icon: '🚗', color: '#3b82f6' },
      { name: 'Shopping', type: 'expense', icon: '🛍', color: '#ec4899' },
      { name: 'Health', type: 'expense', icon: '💊', color: '#10b981' },
      { name: 'Utilities', type: 'expense', icon: '⚡', color: '#8b5cf6' },
      { name: 'Entertainment', type: 'expense', icon: '🎮', color: '#ef4444' },
      { name: 'Rent', type: 'expense', icon: '🏠', color: '#f97316' },
      { name: 'Education', type: 'expense', icon: '📚', color: '#06b6d4' },
      { name: 'Travel', type: 'expense', icon: '✈', color: '#84cc16' },
      { name: 'Other', type: 'expense', icon: '📌', color: '#6b7280' },
      { name: 'Salary', type: 'income', icon: '💼', color: '#10b981' },
      { name: 'Freelance', type: 'income', icon: '💻', color: '#6c63ff' },
      { name: 'Business', type: 'income', icon: '📊', color: '#f59e0b' },
      { name: 'Investment', type: 'income', icon: '📈', color: '#3b82f6' },
      { name: 'Gift', type: 'income', icon: '🎁', color: '#ec4899' },
      { name: 'Other income', type: 'income', icon: '💰', color: '#6b7280' },
    ];

    for (const cat of defaultCategories) {
      await query(
        'INSERT INTO categories (user_id, name, type, icon, color, is_default) VALUES ($1, $2, $3, $4, $5, true)',
        [user.id, cat.name, cat.type, cat.icon, cat.color]
      );
    }

    try {
      await emailService.sendVerificationEmail(email, name, verifyToken);
    } catch (emailErr) {
      logger.warn('Email send failed:', emailErr.message);
    }

    const { accessToken, refreshToken } = generateTokens(user.id);
    await storeRefreshToken(user.id, refreshToken, req);

    await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { user, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await query(
      'SELECT id, name, email, password_hash, plan, currency, mode, is_active FROM users WHERE email = $1',
      [email]
    );

    if (!result.rows.length) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Account deactivated. Contact support.' });
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const { accessToken, refreshToken } = generateTokens(user.id);
    await storeRefreshToken(user.id, refreshToken, req);
    await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    const { password_hash, ...safeUser } = user;

    res.json({
      success: true,
      message: 'Login successful',
      data: { user: safeUser, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};

exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ success: false, message: 'Refresh token required' });

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    const stored = await query(
      'SELECT * FROM refresh_tokens WHERE token = $1 AND user_id = $2 AND expires_at > NOW()',
      [refreshToken, decoded.id]
    );

    if (!stored.rows.length) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    await query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(decoded.id);
    await storeRefreshToken(decoded.id, newRefreshToken, req);

    res.json({ success: true, data: { accessToken, refreshToken: newRefreshToken } });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }
    next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const result = await query('SELECT id, name FROM users WHERE email = $1', [email]);

    // Always return success to prevent email enumeration
    if (!result.rows.length) {
      return res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
    }

    const user = result.rows[0];
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await query(
      'UPDATE users SET reset_password_token = $1, reset_password_expires = $2 WHERE id = $3',
      [hashedToken, expires, user.id]
    );

    try {
      await emailService.sendPasswordResetEmail(email, user.name, resetToken);
    } catch (e) {
      logger.warn('Reset email failed:', e.message);
    }

    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const result = await query(
      'SELECT id FROM users WHERE reset_password_token = $1 AND reset_password_expires > NOW()',
      [hashedToken]
    );

    if (!result.rows.length) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }

    const hash = await bcrypt.hash(password, 12);
    await query(
      'UPDATE users SET password_hash = $1, reset_password_token = NULL, reset_password_expires = NULL WHERE id = $2',
      [hash, result.rows[0].id]
    );

    await query('DELETE FROM refresh_tokens WHERE user_id = $1', [result.rows[0].id]);

    res.json({ success: true, message: 'Password reset successful. Please log in.' });
  } catch (err) {
    next(err);
  }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;
    const result = await query(
      'UPDATE users SET email_verified = true, email_verify_token = NULL WHERE email_verify_token = $1 RETURNING id',
      [token]
    );
    if (!result.rows.length) {
      return res.status(400).json({ success: false, message: 'Invalid or already used verification link' });
    }
    res.json({ success: true, message: 'Email verified successfully' });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
};
