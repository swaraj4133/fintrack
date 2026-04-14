// ─── Budget Controller ────────────────────────────────────
const { query } = require('../config/database');

exports.getBudgets = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const now = new Date();
    const m = parseInt(month) || now.getMonth() + 1;
    const y = parseInt(year) || now.getFullYear();
    const startDate = `${y}-${String(m).padStart(2, '0')}-01`;
    const endDate = new Date(y, m, 0).toISOString().split('T')[0];

    const result = await query(`
      SELECT b.*,
        COALESCE(SUM(t.amount), 0) as spent,
        ROUND(COALESCE(SUM(t.amount),0) / b.monthly_limit * 100, 1) as pct_used,
        b.monthly_limit - COALESCE(SUM(t.amount),0) as remaining
      FROM budgets b
      LEFT JOIN transactions t ON t.user_id=b.user_id AND t.category_name=b.category_name
        AND t.type='expense' AND t.date BETWEEN $2 AND $3
      WHERE b.user_id=$1 AND b.is_active=true
      GROUP BY b.id ORDER BY pct_used DESC
    `, [req.user.id, startDate, endDate]);

    res.json({ success: true, data: { budgets: result.rows } });
  } catch (err) { next(err); }
};

exports.createBudget = async (req, res, next) => {
  try {
    const { category_name, monthly_limit, alert_at_percent = 80 } = req.body;
    const result = await query(
      `INSERT INTO budgets (user_id, category_name, monthly_limit, alert_at_percent)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (user_id, category_name) DO UPDATE SET monthly_limit=$3, alert_at_percent=$4, updated_at=NOW()
       RETURNING *`,
      [req.user.id, category_name, monthly_limit, alert_at_percent]
    );
    res.status(201).json({ success: true, data: { budget: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.updateBudget = async (req, res, next) => {
  try {
    const { monthly_limit, alert_at_percent } = req.body;
    const result = await query(
      'UPDATE budgets SET monthly_limit=$1, alert_at_percent=$2, updated_at=NOW() WHERE id=$3 AND user_id=$4 RETURNING *',
      [monthly_limit, alert_at_percent, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Budget not found' });
    res.json({ success: true, data: { budget: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.deleteBudget = async (req, res, next) => {
  try {
    const result = await query('DELETE FROM budgets WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Budget not found' });
    res.json({ success: true, message: 'Budget deleted' });
  } catch (err) { next(err); }
};

// ─── Debt Controller ──────────────────────────────────────
exports.getDebts = async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM debts WHERE user_id=$1 ORDER BY remaining_amount DESC', [req.user.id]);
    const summary = result.rows.reduce((a, d) => ({
      total: a.total + parseFloat(d.remaining_amount),
      emi: a.emi + parseFloat(d.monthly_emi),
    }), { total: 0, emi: 0 });
    res.json({ success: true, data: { debts: result.rows, summary } });
  } catch (err) { next(err); }
};

exports.createDebt = async (req, res, next) => {
  try {
    const { name, lender, total_amount, remaining_amount, monthly_emi, interest_rate, start_date, end_date, debt_type, notes } = req.body;
    const result = await query(
      `INSERT INTO debts (user_id,name,lender,total_amount,remaining_amount,monthly_emi,interest_rate,start_date,end_date,debt_type,notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [req.user.id, name, lender, total_amount, remaining_amount || total_amount, monthly_emi || 0, interest_rate || 0, start_date, end_date, debt_type || 'personal', notes]
    );
    res.status(201).json({ success: true, data: { debt: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.updateDebt = async (req, res, next) => {
  try {
    const { name, remaining_amount, monthly_emi, interest_rate, notes, is_paid } = req.body;
    const result = await query(
      'UPDATE debts SET name=$1,remaining_amount=$2,monthly_emi=$3,interest_rate=$4,notes=$5,is_paid=$6,updated_at=NOW() WHERE id=$7 AND user_id=$8 RETURNING *',
      [name, remaining_amount, monthly_emi, interest_rate, notes, is_paid, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Debt not found' });
    res.json({ success: true, data: { debt: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.payEMI = async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE debts SET remaining_amount = GREATEST(0, remaining_amount - monthly_emi),
       is_paid = CASE WHEN remaining_amount - monthly_emi <= 0 THEN true ELSE false END,
       updated_at=NOW() WHERE id=$1 AND user_id=$2 RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Debt not found' });
    res.json({ success: true, data: { debt: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.deleteDebt = async (req, res, next) => {
  try {
    const result = await query('DELETE FROM debts WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Debt not found' });
    res.json({ success: true, message: 'Debt deleted' });
  } catch (err) { next(err); }
};

// ─── Investment Controller ────────────────────────────────
exports.getInvestments = async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM investments WHERE user_id=$1 ORDER BY current_value DESC', [req.user.id]);
    const summary = result.rows.reduce((a, i) => ({
      invested: a.invested + parseFloat(i.amount_invested),
      current: a.current + parseFloat(i.current_value || i.amount_invested),
    }), { invested: 0, current: 0 });
    summary.returns = summary.current - summary.invested;
    summary.returnsPct = summary.invested > 0 ? Math.round(summary.returns / summary.invested * 100 * 10) / 10 : 0;
    res.json({ success: true, data: { investments: result.rows, summary } });
  } catch (err) { next(err); }
};

exports.createInvestment = async (req, res, next) => {
  try {
    const { name, investment_type, ticker, units, buy_price, amount_invested, current_value, purchase_date, platform, notes } = req.body;
    const result = await query(
      `INSERT INTO investments (user_id,name,investment_type,ticker,units,buy_price,amount_invested,current_value,purchase_date,platform,notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [req.user.id, name, investment_type, ticker, units, buy_price, amount_invested, current_value || amount_invested, purchase_date, platform, notes]
    );
    res.status(201).json({ success: true, data: { investment: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.updateInvestment = async (req, res, next) => {
  try {
    const { name, current_value, units, notes } = req.body;
    const result = await query(
      'UPDATE investments SET name=$1,current_value=$2,units=$3,notes=$4,updated_at=NOW() WHERE id=$5 AND user_id=$6 RETURNING *',
      [name, current_value, units, notes, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Investment not found' });
    res.json({ success: true, data: { investment: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.deleteInvestment = async (req, res, next) => {
  try {
    const result = await query('DELETE FROM investments WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Investment not found' });
    res.json({ success: true, message: 'Investment deleted' });
  } catch (err) { next(err); }
};

// ─── Goal Controller ──────────────────────────────────────
exports.getGoals = async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM goals WHERE user_id=$1 ORDER BY target_date ASC NULLS LAST', [req.user.id]);
    res.json({ success: true, data: { goals: result.rows } });
  } catch (err) { next(err); }
};

exports.createGoal = async (req, res, next) => {
  try {
    const { name, target_amount, current_amount, target_date, icon, color } = req.body;
    const result = await query(
      'INSERT INTO goals (user_id,name,target_amount,current_amount,target_date,icon,color) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [req.user.id, name, target_amount, current_amount || 0, target_date, icon || '🎯', color || '#6c63ff']
    );
    res.status(201).json({ success: true, data: { goal: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.updateGoal = async (req, res, next) => {
  try {
    const { name, target_amount, current_amount, target_date, is_completed } = req.body;
    const result = await query(
      'UPDATE goals SET name=$1,target_amount=$2,current_amount=$3,target_date=$4,is_completed=$5,updated_at=NOW() WHERE id=$6 AND user_id=$7 RETURNING *',
      [name, target_amount, current_amount, target_date, is_completed, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Goal not found' });
    res.json({ success: true, data: { goal: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.deleteGoal = async (req, res, next) => {
  try {
    const result = await query('DELETE FROM goals WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Goal not found' });
    res.json({ success: true, message: 'Goal deleted' });
  } catch (err) { next(err); }
};
