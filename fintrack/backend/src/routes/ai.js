const express = require('express');
const router  = express.Router();
const rateLimit = require('express-rate-limit');
const { protect } = require('../middleware/auth');
const { chat, getUsage } = require('../controllers/aiController');

// Strict rate limit on AI endpoint — max 30 requests/minute per IP
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many AI requests. Please wait a moment.' },
  keyGenerator: (req) => req.user?.id || req.ip,
});

router.use(protect);
router.post('/chat',  aiLimiter, chat);
router.get('/usage',  getUsage);

module.exports = router;
