const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { validate, budgetRules, uuidParam } = require('../middleware/validate');
const ctrl = require('../controllers/resourceControllers');

router.use(protect);
router.route('/').get(ctrl.getBudgets).post(budgetRules, validate, ctrl.createBudget);
router.route('/:id').put(uuidParam, validate, ctrl.updateBudget).delete(uuidParam, validate, ctrl.deleteBudget);

module.exports = router;
