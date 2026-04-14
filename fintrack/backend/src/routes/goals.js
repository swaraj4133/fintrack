const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { validate, goalRules, uuidParam } = require('../middleware/validate');
const ctrl = require('../controllers/resourceControllers');

router.use(protect);
router.route('/').get(ctrl.getGoals).post(goalRules, validate, ctrl.createGoal);
router.route('/:id').put(uuidParam, validate, ctrl.updateGoal).delete(uuidParam, validate, ctrl.deleteGoal);

module.exports = router;
