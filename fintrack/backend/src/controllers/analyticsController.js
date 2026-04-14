const { query } = require('../config/database');

exports.getDashboard = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { month, year } = req.query;
    const now = new Date();
    const m = parseInt(month) || now.getMonth() + 1;
    const y = parseInt(year) || now.getFullYear();
    const startDate = `${y}-${String(m).padStart(2, '0')}-01`;
    const endDate = new Date(y, m, 0).toISOString().split('T')[0];

    const [statsRes, balanceRes, catBreakRes, trendRes, budgetRes, recentRes] = await Promise.all([
      query(`
        SELECT
          COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as income,
          COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) as expense,
          COUNT(*) as tx_count
        FROM transactions WHERE user_id=$1 AND date BETWEEN $2 AND $3
      `, [userId, startDate, endDate]),

      query(`
        SELECT
          (SELECT COALESCE(opening_balance,0) FROM users WHERE id=$1) +
          COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END), 0) as balance
        FROM transactions WHERE user_id=$1
      `, [userId]),

      query(`
        SELECT category_name, SUM(amount) as total, COUNT(*) as count
        FROM transactions WHERE user_id=$1 AND type='expense' AND date BETWEEN $2 AND $3
        GROUP BY category_name ORDER BY total DESC LIMIT 8
      `, [userId, startDate, endDate]),

      query(`
        SELECT
          TO_CHAR(date, 'YYYY-MM') as month,
          COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as income,
          COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) as expense
        FROM transactions WHERE user_id=$1 AND date >= NOW() - INTERVAL '6 months'
        GROUP BY TO_CHAR(date,'YYYY-MM') ORDER BY month
      `, [userId]),

      query(`
        SELECT b.category_name, b.monthly_limit,
          COALESCE(SUM(t.amount), 0) as spent,
          ROUND(COALESCE(SUM(t.amount),0)/b.monthly_limit*100,1) as pct
        FROM budgets b
        LEFT JOIN transactions t ON t.user_id=b.user_id AND t.category_name=b.category_name
          AND t.type='expense' AND t.date BETWEEN $2 AND $3
        WHERE b.user_id=$1 AND b.is_active=true
        GROUP BY b.id, b.category_name, b.monthly_limit ORDER BY pct DESC
      `, [userId, startDate, endDate]),

      query(`
        SELECT type, amount, category_name, date, note FROM transactions
        WHERE user_id=$1 ORDER BY date DESC, created_at DESC LIMIT 10
      `, [userId]),
    ]);

    const stats = statsRes.rows[0];
    const balance = parseFloat(balanceRes.rows[0]?.balance || 0);
    const income = parseFloat(stats.income);
    const expense = parseFloat(stats.expense);
    const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;

    res.json({
      success: true,
      data: {
        stats: { income, expense, balance, savingsRate, txCount: parseInt(stats.tx_count), net: income - expense },
        categoryBreakdown: catBreakRes.rows,
        monthlyTrend: trendRes.rows,
        budgets: budgetRes.rows,
        recentTransactions: recentRes.rows,
      },
    });
  } catch (err) { next(err); }
};

exports.getMonthlyReport = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { month, year } = req.query;
    const now = new Date();
    const m = parseInt(month) || now.getMonth() + 1;
    const y = parseInt(year) || now.getFullYear();
    const startDate = `${y}-${String(m).padStart(2, '0')}-01`;
    const endDate = new Date(y, m, 0).toISOString().split('T')[0];

    const [summaryRes, dailyRes, catRes, topRes] = await Promise.all([
      query(`
        SELECT
          COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as income,
          COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) as expense,
          COUNT(*) as count
        FROM transactions WHERE user_id=$1 AND date BETWEEN $2 AND $3
      `, [userId, startDate, endDate]),

      query(`
        SELECT EXTRACT(DAY FROM date) as day,
          COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) as expense,
          COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as income
        FROM transactions WHERE user_id=$1 AND date BETWEEN $2 AND $3
        GROUP BY day ORDER BY day
      `, [userId, startDate, endDate]),

      query(`
        SELECT category_name, type, SUM(amount) as total, COUNT(*) as count
        FROM transactions WHERE user_id=$1 AND date BETWEEN $2 AND $3
        GROUP BY category_name, type ORDER BY total DESC
      `, [userId, startDate, endDate]),

      query(`
        SELECT * FROM transactions WHERE user_id=$1 AND date BETWEEN $2 AND $3
        AND type='expense' ORDER BY amount DESC LIMIT 5
      `, [userId, startDate, endDate]),
    ]);

    res.json({
      success: true,
      data: {
        summary: summaryRes.rows[0],
        dailyBreakdown: dailyRes.rows,
        categoryBreakdown: catRes.rows,
        topExpenses: topRes.rows,
      },
    });
  } catch (err) { next(err); }
};

exports.getNetWorth = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [balanceRes, debtRes, investRes, userRes] = await Promise.all([
      query(`SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END),0) as tx_balance FROM transactions WHERE user_id=$1`, [userId]),
      query(`SELECT COALESCE(SUM(remaining_amount),0) as total_debt FROM debts WHERE user_id=$1 AND is_paid=false`, [userId]),
      query(`SELECT COALESCE(SUM(current_value),0) as portfolio FROM investments WHERE user_id=$1`, [userId]),
      query(`SELECT opening_balance FROM users WHERE id=$1`, [userId]),
    ]);

    const openingBalance = parseFloat(userRes.rows[0]?.opening_balance || 0);
    const txBalance = parseFloat(balanceRes.rows[0]?.tx_balance || 0);
    const totalDebt = parseFloat(debtRes.rows[0]?.total_debt || 0);
    const portfolio = parseFloat(investRes.rows[0]?.portfolio || 0);
    const cashBalance = openingBalance + txBalance;
    const netWorth = cashBalance + portfolio - totalDebt;

    res.json({
      success: true,
      data: { cashBalance, portfolio, totalDebt, netWorth, openingBalance },
    });
  } catch (err) { next(err); }
};

exports.getCashflow = async (req, res, next) => {
  try {
    const { months = 12 } = req.query;
    const result = await query(`
      SELECT TO_CHAR(date,'YYYY-MM') as month,
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) as income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as expense
      FROM transactions WHERE user_id=$1 AND date >= NOW() - INTERVAL '${parseInt(months)} months'
      GROUP BY TO_CHAR(date,'YYYY-MM') ORDER BY month
    `, [req.user.id]);
    res.json({ success: true, data: { cashflow: result.rows } });
  } catch (err) { next(err); }
};
