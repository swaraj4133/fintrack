const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { validate, investmentRules, uuidParam } = require('../middleware/validate');
const ctrl = require('../controllers/resourceControllers');

router.use(protect);
router.route('/').get(ctrl.getInvestments).post(investmentRules, validate, ctrl.createInvestment);
router.route('/:id').put(uuidParam, validate, ctrl.updateInvestment).delete(uuidParam, validate, ctrl.deleteInvestment);

module.exports = router;
