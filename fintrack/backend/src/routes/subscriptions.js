const express = require('express');
const crypto  = require('crypto');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const { query } = require('../config/database');
const logger = require('../utils/logger');

router.use(protect);

// GET /api/subscriptions — current plan info
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      plan:   req.user.plan,
      userId: req.user.id,
    },
  });
});

// POST /api/subscriptions/verify — verify Razorpay payment and upgrade plan
router.post('/verify', async (req, res, next) => {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

    // If Razorpay secret is set, verify the signature
    const secret = process.env.RAZORPAY_SECRET;
    if (secret && razorpay_order_id && razorpay_signature) {
      const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (expectedSig !== razorpay_signature) {
        logger.warn(`Invalid Razorpay signature for user ${req.user.id}`);
        return res.status(400).json({ success: false, message: 'Payment verification failed' });
      }
    }

    // Upgrade user to pro — expires in 31 days
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 31);

    await query(
      'UPDATE users SET plan=$1, plan_expires_at=$2, updated_at=NOW() WHERE id=$3',
      ['pro', expiresAt, req.user.id]
    );

    // Record subscription
    await query(
      `INSERT INTO subscriptions
         (user_id, plan, status, payment_provider, provider_subscription_id, amount, currency, expires_at)
       VALUES ($1, 'pro', 'active', 'razorpay', $2, 399, 'INR', $3)`,
      [req.user.id, razorpay_payment_id || 'manual', expiresAt]
    );

    logger.info(`User ${req.user.id} upgraded to Pro`);

    res.json({
      success: true,
      message: 'Plan upgraded to Pro successfully',
      data: { plan: 'pro', expiresAt },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/subscriptions/cancel — downgrade to free
router.post('/cancel', async (req, res, next) => {
  try {
    await query(
      "UPDATE users SET plan='free', plan_expires_at=NULL, updated_at=NOW() WHERE id=$1",
      [req.user.id]
    );
    await query(
      "UPDATE subscriptions SET status='cancelled' WHERE user_id=$1 AND status='active'",
      [req.user.id]
    );
    res.json({ success: true, message: 'Subscription cancelled. Plan reverts to Free.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
