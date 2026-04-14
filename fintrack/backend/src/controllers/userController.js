const bcrypt = require('bcryptjs');
const { query } = require('../config/database');

exports.getProfile = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, currency, timezone, opening_balance, mode, plan, avatar_url, email_verified, last_login, created_at FROM users WHERE id=$1',
      [req.user.id]
    );
    res.json({ success: true, data: { user: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, currency, timezone, opening_balance, mode } = req.body;
    const result = await query(
      'UPDATE users SET name=$1, currency=$2, timezone=$3, opening_balance=$4, mode=$5, updated_at=NOW() WHERE id=$6 RETURNING id, name, email, currency, timezone, opening_balance, mode, plan',
      [name, currency, timezone, opening_balance, mode, req.user.id]
    );
    res.json({ success: true, data: { user: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
    const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!valid) return res.status(400).json({ success: false, message: 'Current password incorrect' });
    const hash = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password_hash=$1, updated_at=NOW() WHERE id=$2', [hash, req.user.id]);
    await query('DELETE FROM refresh_tokens WHERE user_id=$1', [req.user.id]);
    res.json({ success: true, message: 'Password changed. Please log in again.' });
  } catch (err) { next(err); }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;
    const result = await query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
    const valid = await bcrypt.compare(password, result.rows[0].password_hash);
    if (!valid) return res.status(400).json({ success: false, message: 'Incorrect password' });
    await query('UPDATE users SET is_active=false, email=$1, updated_at=NOW() WHERE id=$2',
      [`deleted_${Date.now()}@deleted.com`, req.user.id]);
    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (err) { next(err); }
};
