const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const ctrl = require('../controllers/analyticsController');

router.use(protect);
router.get('/dashboard', ctrl.getDashboard);
router.get('/monthly', ctrl.getMonthlyReport);
router.get('/net-worth', ctrl.getNetWorth);
router.get('/cashflow', ctrl.getCashflow);

module.exports = router;
