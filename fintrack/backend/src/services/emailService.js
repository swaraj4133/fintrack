const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const baseTemplate = (content) => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body{font-family:sans-serif;background:#0f1117;margin:0;padding:0;}
  .wrap{max-width:560px;margin:40px auto;background:#1a2030;border-radius:16px;overflow:hidden;}
  .header{background:#6c63ff;padding:32px;text-align:center;}
  .header h1{color:#fff;margin:0;font-size:24px;letter-spacing:-0.5px;}
  .body{padding:32px;color:#e8eaf6;line-height:1.7;}
  .btn{display:inline-block;background:#6c63ff;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;margin:20px 0;}
  .footer{padding:20px 32px;color:#555e7a;font-size:12px;border-top:1px solid rgba(255,255,255,0.07);}
</style></head>
<body><div class="wrap">
  <div class="header"><h1>FinTrack</h1></div>
  <div class="body">${content}</div>
  <div class="footer">You received this because you have a FinTrack account. &copy; ${new Date().getFullYear()} FinTrack</div>
</div></body></html>`;

const send = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: `"${process.env.FROM_NAME || 'FinTrack'}" <${process.env.FROM_EMAIL}>`,
      to, subject, html,
    });
    logger.info(`Email sent to ${to}: ${subject}`);
  } catch (err) {
    logger.error('Email send error:', err.message);
    throw err;
  }
};

exports.sendVerificationEmail = (email, name, token) => {
  const url = `${process.env.FRONTEND_URL}/verify-email/${token}`;
  return send(email, 'Verify your FinTrack email', baseTemplate(`
    <h2>Welcome, ${name}!</h2>
    <p>Thanks for signing up. Please verify your email address to get started.</p>
    <a href="${url}" class="btn">Verify Email</a>
    <p>This link expires in 24 hours. If you didn't sign up, ignore this email.</p>
  `));
};

exports.sendPasswordResetEmail = (email, name, token) => {
  const url = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
  return send(email, 'Reset your FinTrack password', baseTemplate(`
    <h2>Password Reset</h2>
    <p>Hi ${name}, we received a request to reset your password.</p>
    <a href="${url}" class="btn">Reset Password</a>
    <p>This link expires in 1 hour. If you didn't request this, ignore this email.</p>
  `));
};

exports.sendWeeklySummary = (email, name, stats) => {
  return send(email, 'Your weekly FinTrack summary', baseTemplate(`
    <h2>Weekly Summary for ${name}</h2>
    <p>Here's how your finances looked this week:</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      <tr><td style="padding:8px;color:#8b92a9">Income</td><td style="padding:8px;color:#4ade80;font-weight:600">+${stats.income}</td></tr>
      <tr><td style="padding:8px;color:#8b92a9">Expenses</td><td style="padding:8px;color:#f87171;font-weight:600">-${stats.expense}</td></tr>
      <tr><td style="padding:8px;color:#8b92a9">Savings</td><td style="padding:8px;color:#6c63ff;font-weight:600">${stats.savings}</td></tr>
    </table>
    <a href="${process.env.FRONTEND_URL}/dashboard" class="btn">View Dashboard</a>
  `));
};
