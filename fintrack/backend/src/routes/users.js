const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const ctrl = require('../controllers/userController');

router.use(protect);
router.get('/profile', ctrl.getProfile);
router.put('/profile', ctrl.updateProfile);
router.put('/change-password',
  [body('currentPassword').notEmpty(), body('newPassword').isLength({ min: 8 })],
  validate, ctrl.changePassword
);
router.delete('/account',
  [body('password').notEmpty()],
  validate, ctrl.deleteAccount
);

module.exports = router;
