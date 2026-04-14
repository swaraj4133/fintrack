const express = require('express');
const router = express.Router();
const { protect, requirePro } = require('../middleware/auth');
const { validate, transactionRules, uuidParam } = require('../middleware/validate');
const ctrl = require('../controllers/transactionController');

router.use(protect);
router.get('/export', requirePro, ctrl.exportTransactions);
router.get('/categories', ctrl.getCategories);
router.post('/bulk-delete', ctrl.bulkDelete);
router.route('/').get(ctrl.getTransactions).post(transactionRules, validate, ctrl.createTransaction);
router.route('/:id')
  .get(uuidParam, validate, ctrl.getTransaction)
  .put(uuidParam, transactionRules, validate, ctrl.updateTransaction)
  .delete(uuidParam, validate, ctrl.deleteTransaction);

module.exports = router;
