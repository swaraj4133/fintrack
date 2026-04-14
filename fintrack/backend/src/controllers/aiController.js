const { query } = require('../config/database');
const logger = require('../utils/logger');

// ── Per-user rate limiting (in-memory, resets daily) ──────
const userDailyCount = new Map();

function getTodayKey(userId) {
  return `${userId}_${new Date().toISOString().split('T')[0]}`;
}

function getUserCount(userId) {
  return userDailyCount.get(getTodayKey(userId)) || 0;
}

function incrementUserCount(userId) {
  const key = getTodayKey(userId);
  userDailyCount.set(key, (userDailyCount.get(key) || 0) + 1);
  // Cleanup old entries (keep map from growing forever)
  if (userDailyCount.size > 10000) {
    const today = new Date().toISOString().split('T')[0];
    for (const [k] of userDailyCount) {
      if (!k.endsWith(today)) userDailyCount.delete(k);
    }
  }
}

// ── Limits ────────────────────────────────────────────────
const LIMITS = {
  free:     10,   // 10 messages per day for free users
  pro:      100,  // 100 messages per day for pro users
  business: 500,
};

// ── Build financial context from DB ──────────────────────
async function buildFinancialContext(userId, currency) {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year  = now.getFullYear();
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate   = new Date(year, month, 0).toISOString().split('T')[0];

  const [statsRes, budgetRes, debtRes, investRes, recentRes] = await Promise.all([
    query(`
      SELECT
        COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expense
      FROM transactions
      WHERE user_id=$1 AND date BETWEEN $2 AND $3
    `, [userId, startDate, endDate]),

    query(`
      SELECT b.category_name, b.monthly_limit,
        COALESCE(SUM(t.amount), 0) AS spent,
        ROUND(COALESCE(SUM(t.amount),0)/b.monthly_limit*100,0) AS pct
      FROM budgets b
      LEFT JOIN transactions t
        ON t.user_id=b.user_id AND t.category_name=b.category_name
        AND t.type='expense' AND t.date BETWEEN $2 AND $3
      WHERE b.user_id=$1
      GROUP BY b.id ORDER BY pct DESC
    `, [userId, startDate, endDate]),

    query(
      `SELECT name, remaining_amount, monthly_emi, interest_rate
       FROM debts WHERE user_id=$1 AND is_paid=false LIMIT 5`,
      [userId]
    ),

    query(
      `SELECT name, amount_invested, current_value
       FROM investments WHERE user_id=$1 LIMIT 5`,
      [userId]
    ),

    query(`
      SELECT type, amount, category_name, note, date
      FROM transactions
      WHERE user_id=$1
      ORDER BY date DESC, created_at DESC LIMIT 8
    `, [userId]),
  ]);

  const c    = currency || '₹';
  const fmt  = (n) => `${c}${Math.round(parseFloat(n || 0)).toLocaleString('en-IN')}`;
  const stats= statsRes.rows[0] || {};
  const inc  = parseFloat(stats.income  || 0);
  const exp  = parseFloat(stats.expense || 0);
  const rate = inc > 0 ? Math.round((inc - exp) / inc * 100) : 0;

  const budgetLines = budgetRes.rows.length
    ? budgetRes.rows.map(b =>
        `  - ${b.category_name}: spent ${fmt(b.spent)} of ${fmt(b.monthly_limit)} (${b.pct}%${parseFloat(b.pct) >= 100 ? ' — OVER BUDGET' : parseFloat(b.pct) >= 80 ? ' — near limit' : ''})`
      ).join('\n')
    : '  No budgets set yet';

  const debtLines = debtRes.rows.length
    ? debtRes.rows.map(d =>
        `  - ${d.name}: ${fmt(d.remaining_amount)} remaining, ${fmt(d.monthly_emi)}/mo EMI at ${d.interest_rate}%`
      ).join('\n')
    : '  No debts tracked';

  const investLines = investRes.rows.length
    ? investRes.rows.map(i => {
        const ret = parseFloat(i.current_value || i.amount_invested) - parseFloat(i.amount_invested);
        return `  - ${i.name}: invested ${fmt(i.amount_invested)}, now ${fmt(i.current_value)} (${ret >= 0 ? '+' : ''}${fmt(ret)})`;
      }).join('\n')
    : '  No investments tracked';

  const recentLines = recentRes.rows.length
    ? recentRes.rows.map(t =>
        `  - ${t.date}: ${t.type === 'income' ? '+' : '-'}${fmt(t.amount)} (${t.category_name}${t.note ? ` — ${t.note}` : ''})`
      ).join('\n')
    : '  No transactions yet';

  return `FINANCIAL SNAPSHOT — ${now.toLocaleString('en', { month: 'long', year: 'numeric' })}:

Monthly income:   ${fmt(inc)}
Monthly expenses: ${fmt(exp)}
Net this month:   ${fmt(inc - exp)}
Savings rate:     ${rate}%

BUDGET STATUS:
${budgetLines}

DEBTS:
${debtLines}

INVESTMENTS:
${investLines}

RECENT TRANSACTIONS:
${recentLines}`;
}

// ── Gemini API call (FREE — 1500 req/day) ─────────────────
async function callGemini(systemPrompt, messages) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not set');

  // Convert message history to Gemini format
  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          maxOutputTokens: 800,
          temperature: 0.7,
        },
      }),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text
    || "I couldn't generate a response. Please try again.";
}

// ── Anthropic API call (paid, used as fallback) ───────────
async function callAnthropic(systemPrompt, messages) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not set');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001', // cheapest model ~$0.00025/msg
      max_tokens: 800,
      system: systemPrompt,
      messages,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Anthropic API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  return data.content?.[0]?.text || "I couldn't generate a response. Please try again.";
}

// ── Main chat endpoint ────────────────────────────────────
exports.chat = async (req, res, next) => {
  try {
    const { messages = [] } = req.body;
    const userId   = req.user.id;
    const userName = req.user.name;
    const currency = req.user.currency || '₹';
    const plan     = req.user.plan || 'free';

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ success: false, message: 'Messages array required' });
    }

    // Validate message format
    const validRoles = ['user', 'assistant'];
    for (const m of messages) {
      if (!validRoles.includes(m.role) || typeof m.content !== 'string') {
        return res.status(400).json({ success: false, message: 'Invalid message format' });
      }
    }

    // Rate limit check
    const dailyLimit = LIMITS[plan] || LIMITS.free;
    const todayCount = getUserCount(userId);

    if (todayCount >= dailyLimit) {
      return res.status(429).json({
        success: false,
        message: `Daily limit reached (${dailyLimit} messages). ${plan === 'free' ? 'Upgrade to Pro for 100 messages/day.' : 'Limit resets at midnight.'}`,
        code: 'RATE_LIMIT',
        limit: dailyLimit,
        used: todayCount,
      });
    }

    // Build financial context from real DB data
    const financialContext = await buildFinancialContext(userId, currency);

    const systemPrompt = `You are FinBot, a personal finance assistant built into FinTrack, a finance app.
The user's name is ${userName}. Their currency is ${currency}.

${financialContext}

YOUR RULES:
1. Be concise — 2-4 short paragraphs max. Use bullet points for lists.
2. Be SPECIFIC to the data above — reference their actual numbers, not generic advice.
3. If no data exists yet, encourage them to add their first transaction to unlock insights.
4. Be warm, encouraging, and practical. Sign off with an actionable suggestion.
5. Never invent numbers — only use the data provided above.
6. If asked anything outside personal finance, politely redirect to finance topics.
7. Use **bold** for key numbers and keep responses scannable.
8. Address them by first name occasionally to keep it personal.`;

    // Try Gemini first (free), fall back to Anthropic if configured
    let reply;
    const provider = process.env.AI_PROVIDER || 'gemini';

    try {
      if (provider === 'anthropic' && process.env.ANTHROPIC_API_KEY) {
        reply = await callAnthropic(systemPrompt, messages);
      } else {
        reply = await callGemini(systemPrompt, messages);
      }
    } catch (aiErr) {
      logger.error('AI provider error:', aiErr.message);
      // Fallback: try the other provider
      if (provider === 'gemini' && process.env.ANTHROPIC_API_KEY) {
        logger.info('Gemini failed, trying Anthropic fallback');
        reply = await callAnthropic(systemPrompt, messages);
      } else {
        throw aiErr;
      }
    }

    // Record usage
    incrementUserCount(userId);

    res.json({
      success: true,
      data: {
        reply,
        usage: {
          used:  todayCount + 1,
          limit: dailyLimit,
          remaining: dailyLimit - todayCount - 1,
        },
      },
    });
  } catch (err) {
    logger.error('Chat controller error:', err.message);
    next(err);
  }
};

// ── Usage endpoint ────────────────────────────────────────
exports.getUsage = async (req, res) => {
  const plan       = req.user.plan || 'free';
  const dailyLimit = LIMITS[plan] || LIMITS.free;
  const used       = getUserCount(req.user.id);
  res.json({
    success: true,
    data: { used, limit: dailyLimit, remaining: Math.max(0, dailyLimit - used), plan },
  });
};
