const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { validate, debtRules, uuidParam } = require('../middleware/validate');
const ctrl = require('../controllers/resourceControllers');

router.use(protect);
router.route('/').get(ctrl.getDebts).post(debtRules, validate, ctrl.createDebt);
router.post('/:id/pay-emi', uuidParam, validate, ctrl.payEMI);
router.route('/:id').put(uuidParam, validate, ctrl.updateDebt).delete(uuidParam, validate, ctrl.deleteDebt);

module.exports = router;
