const { query } = require('../config/database');
const logger = require('../utils/logger');

exports.getTransactions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      page = 1, limit = 20, type, category, startDate, endDate,
      search, account, mode, sortBy = 'date', sortOrder = 'DESC',
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [userId];
    const conditions = ['t.user_id = $1'];
    let paramIdx = 2;

    if (type) { conditions.push(`t.type = $${paramIdx++}`); params.push(type); }
    if (category) { conditions.push(`t.category_name = $${paramIdx++}`); params.push(category); }
    if (account) { conditions.push(`t.account = $${paramIdx++}`); params.push(account); }
    if (mode) { conditions.push(`t.mode = $${paramIdx++}`); params.push(mode); }
    if (startDate) { conditions.push(`t.date >= $${paramIdx++}`); params.push(startDate); }
    if (endDate) { conditions.push(`t.date <= $${paramIdx++}`); params.push(endDate); }
    if (search) {
      conditions.push(`(t.note ILIKE $${paramIdx} OR t.category_name ILIKE $${paramIdx})`);
      params.push(`%${search}%`); paramIdx++;
    }

    const where = conditions.join(' AND ');
    const validSorts = ['date', 'amount', 'created_at'];
    const col = validSorts.includes(sortBy) ? sortBy : 'date';
    const ord = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const countResult = await query(`SELECT COUNT(*) FROM transactions t WHERE ${where}`, params);
    const total = parseInt(countResult.rows[0].count);

    const result = await query(
      `SELECT t.*, c.icon, c.color FROM transactions t
       LEFT JOIN categories c ON c.user_id = t.user_id AND c.name = t.category_name
       WHERE ${where} ORDER BY t.${col} ${ord}, t.created_at DESC
       LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...params, parseInt(limit), offset]
    );

    // Summary stats
    const statsResult = await query(
      `SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expense
       FROM transactions t WHERE ${where}`,
      params
    );

    res.json({
      success: true,
      data: {
        transactions: result.rows,
        pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
        summary: statsResult.rows[0],
      },
    });
  } catch (err) { next(err); }
};

exports.getTransaction = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT * FROM transactions WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, data: { transaction: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.createTransaction = async (req, res, next) => {
  try {
    const { type, amount, category_name, date, note, tags, account = 'default', mode } = req.body;
    const txMode = mode || req.user.mode || 'personal';

    const result = await query(
      `INSERT INTO transactions (user_id, type, amount, category_name, date, note, tags, account, mode)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [req.user.id, type, parseFloat(amount), category_name, date, note, tags, account, txMode]
    );

    res.status(201).json({ success: true, data: { transaction: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.updateTransaction = async (req, res, next) => {
  try {
    const { type, amount, category_name, date, note, tags, account } = req.body;
    const result = await query(
      `UPDATE transactions SET type=$1, amount=$2, category_name=$3, date=$4,
       note=$5, tags=$6, account=$7, updated_at=NOW()
       WHERE id=$8 AND user_id=$9 RETURNING *`,
      [type, parseFloat(amount), category_name, date, note, tags, account, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, data: { transaction: result.rows[0] } });
  } catch (err) { next(err); }
};

exports.deleteTransaction = async (req, res, next) => {
  try {
    const result = await query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (err) { next(err); }
};

exports.bulkDelete = async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'IDs array required' });
    }
    const result = await query(
      'DELETE FROM transactions WHERE id = ANY($1::uuid[]) AND user_id = $2',
      [ids, req.user.id]
    );
    res.json({ success: true, message: `${result.rowCount} transactions deleted` });
  } catch (err) { next(err); }
};

exports.getCategories = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT * FROM categories WHERE user_id = $1 ORDER BY type, name',
      [req.user.id]
    );
    res.json({ success: true, data: { categories: result.rows } });
  } catch (err) { next(err); }
};

exports.exportTransactions = async (req, res, next) => {
  try {
    const { startDate, endDate, format = 'json' } = req.query;
    const params = [req.user.id];
    let conditions = 'user_id = $1';
    let idx = 2;
    if (startDate) { conditions += ` AND date >= $${idx++}`; params.push(startDate); }
    if (endDate) { conditions += ` AND date <= $${idx++}`; params.push(endDate); }

    const result = await query(
      `SELECT type, amount, category_name, date, note, account, mode FROM transactions WHERE ${conditions} ORDER BY date DESC`,
      params
    );

    if (format === 'csv') {
      const headers = 'Type,Amount,Category,Date,Note,Account,Mode\n';
      const rows = result.rows.map(r =>
        `${r.type},${r.amount},${r.category_name},${r.date},${r.note || ''},${r.account},${r.mode}`
      ).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=transactions.csv');
      return res.send(headers + rows);
    }

    res.json({ success: true, data: { transactions: result.rows, total: result.rows.length } });
  } catch (err) { next(err); }
};
