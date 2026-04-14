const { body, param, query, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const registerRules = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and a number'),
];

const loginRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
];

const transactionRules = [
  body('type').isIn(['income', 'expense', 'transfer']).withMessage('Invalid type'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be positive'),
  body('date').isDate().withMessage('Valid date required'),
  body('category_name').trim().isLength({ min: 1, max: 100 }).withMessage('Category required'),
  body('note').optional().trim().isLength({ max: 500 }),
];

const budgetRules = [
  body('category_name').trim().isLength({ min: 1, max: 100 }).withMessage('Category required'),
  body('monthly_limit').isFloat({ gt: 0 }).withMessage('Limit must be positive'),
  body('alert_at_percent').optional().isInt({ min: 1, max: 100 }),
];

const debtRules = [
  body('name').trim().isLength({ min: 1, max: 200 }).withMessage('Name required'),
  body('total_amount').isFloat({ gt: 0 }).withMessage('Total amount must be positive'),
  body('remaining_amount').isFloat({ min: 0 }).withMessage('Remaining must be non-negative'),
  body('monthly_emi').optional().isFloat({ min: 0 }),
  body('interest_rate').optional().isFloat({ min: 0, max: 100 }),
];

const investmentRules = [
  body('name').trim().isLength({ min: 1, max: 200 }).withMessage('Name required'),
  body('investment_type').isIn(['Stocks', 'Mutual Fund', 'Crypto', 'Gold', 'Real Estate', 'FD/RD', 'Other']),
  body('amount_invested').isFloat({ gt: 0 }).withMessage('Amount must be positive'),
  body('current_value').optional().isFloat({ min: 0 }),
];

const goalRules = [
  body('name').trim().isLength({ min: 1, max: 200 }).withMessage('Name required'),
  body('target_amount').isFloat({ gt: 0 }).withMessage('Target must be positive'),
  body('current_amount').optional().isFloat({ min: 0 }),
];

const uuidParam = [param('id').isUUID().withMessage('Invalid ID format')];

module.exports = {
  validate, registerRules, loginRules, transactionRules,
  budgetRules, debtRules, investmentRules, goalRules, uuidParam,
};
