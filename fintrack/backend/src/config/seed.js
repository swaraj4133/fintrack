require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool, query } = require('./database');
const logger = require('../utils/logger');

const seed = async () => {
  logger.info('🌱 Seeding database with demo data...');

  try {
    // Create demo user
    const passwordHash = await bcrypt.hash('Demo@1234', 12);
    const userResult = await query(
      `INSERT INTO users (name, email, password_hash, currency, email_verified, opening_balance)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      ['Demo User', 'demo@fintrack.app', passwordHash, '₹', true, 50000]
    );
    const userId = userResult.rows[0].id;
    logger.info(`Demo user created: demo@fintrack.app / Demo@1234`);

    // Insert default categories
    const cats = [
      ['Food & dining','expense','🍽','#f59e0b'],
      ['Transport','expense','🚗','#3b82f6'],
      ['Shopping','expense','🛍','#ec4899'],
      ['Health','expense','💊','#10b981'],
      ['Utilities','expense','⚡','#8b5cf6'],
      ['Entertainment','expense','🎮','#ef4444'],
      ['Rent','expense','🏠','#f97316'],
      ['Education','expense','📚','#06b6d4'],
      ['Travel','expense','✈','#84cc16'],
      ['Other','expense','📌','#6b7280'],
      ['Salary','income','💼','#10b981'],
      ['Freelance','income','💻','#6c63ff'],
      ['Business','income','📊','#f59e0b'],
      ['Investment','income','📈','#3b82f6'],
      ['Gift','income','🎁','#ec4899'],
      ['Other income','income','💰','#6b7280'],
    ];
    for (const [name, type, icon, color] of cats) {
      await query(
        `INSERT INTO categories (user_id, name, type, icon, color, is_default)
         VALUES ($1,$2,$3,$4,$5,true) ON CONFLICT DO NOTHING`,
        [userId, name, type, icon, color]
      );
    }

    // Insert 3 months of demo transactions
    const now = new Date();
    const transactions = [];
    for (let m = 0; m < 3; m++) {
      const month = ((now.getMonth() - m + 12) % 12) + 1;
      const year  = now.getMonth() - m < 0 ? now.getFullYear() - 1 : now.getFullYear();
      const pad   = (n) => String(n).padStart(2, '0');
      const d     = (day) => `${year}-${pad(month)}-${pad(day)}`;

      transactions.push(
        { type:'income',  amount:85000,  category:'Salary',        date:d(1),  note:'Monthly salary' },
        { type:'income',  amount:12000,  category:'Freelance',     date:d(5),  note:'Web design project' },
        { type:'expense', amount:18000,  category:'Rent',          date:d(2),  note:'Monthly rent' },
        { type:'expense', amount:6800,   category:'Food & dining', date:d(8),  note:'Groceries + dining out' },
        { type:'expense', amount:3400,   category:'Transport',     date:d(10), note:'Fuel + Uber' },
        { type:'expense', amount:2900,   category:'Shopping',      date:d(12), note:'Clothes & accessories' },
        { type:'expense', amount:1600,   category:'Entertainment', date:d(15), note:'Netflix, movies' },
        { type:'expense', amount:4300,   category:'Utilities',     date:d(3),  note:'Electricity, internet, gas' },
        { type:'expense', amount:2200,   category:'Health',        date:d(18), note:'Gym + medicines' },
        { type:'expense', amount:1900,   category:'Education',     date:d(20), note:'Udemy courses' },
        { type:'expense', amount:800,    category:'Food & dining', date:d(22), note:'Team lunch' },
        { type:'expense', amount:500,    category:'Transport',     date:d(25), note:'Auto rickshaw' },
      );
    }

    for (const tx of transactions) {
      await query(
        `INSERT INTO transactions (user_id, type, amount, category_name, date, note, account, mode)
         VALUES ($1,$2,$3,$4,$5,$6,'default','personal')`,
        [userId, tx.type, tx.amount, tx.category, tx.date, tx.note]
      );
    }
    logger.info(`Inserted ${transactions.length} demo transactions`);

    // Demo budgets
    const budgets = [
      ['Food & dining', 8000], ['Transport', 5000], ['Shopping', 5000],
      ['Entertainment', 3000], ['Utilities', 5000], ['Health', 4000],
    ];
    for (const [cat, limit] of budgets) {
      await query(
        `INSERT INTO budgets (user_id, category_name, monthly_limit, alert_at_percent)
         VALUES ($1,$2,$3,80) ON CONFLICT (user_id, category_name) DO NOTHING`,
        [userId, cat, limit]
      );
    }
    logger.info('Inserted demo budgets');

    // Demo debts
    const debts = [
      ['Home loan (HDFC)', 'HDFC Bank', 3500000, 2800000, 28000, 8.5, 'home'],
      ['Car loan (SBI)',   'SBI',        600000,   220000, 12000, 9.2, 'car'],
      ['Personal loan',   'Bajaj Finance', 200000,  85000,  9500,13.0, 'personal'],
    ];
    for (const [name, lender, total, remaining, emi, rate, type] of debts) {
      await query(
        `INSERT INTO debts (user_id, name, lender, total_amount, remaining_amount, monthly_emi, interest_rate, debt_type)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [userId, name, lender, total, remaining, emi, rate, type]
      );
    }
    logger.info('Inserted demo debts');

    // Demo investments
    const investments = [
      ['Nifty 50 Index Fund', 'Mutual Fund', 'NIFTY50', 150000, 187000, 'Groww'],
      ['HDFC Bank',           'Stocks',      'HDFC',     50000,  62000, 'Zerodha'],
      ['Bitcoin',             'Crypto',      'BTC',      25000,  41000, 'CoinDCX'],
      ['Sovereign Gold Bond', 'Gold',        'SGB',      40000,  47000, 'RBI'],
      ['SBI Fixed Deposit',   'FD/RD',       'SBI-FD',  100000, 107500, 'SBI'],
    ];
    for (const [name, type, ticker, invested, current, platform] of investments) {
      await query(
        `INSERT INTO investments (user_id, name, investment_type, ticker, amount_invested, current_value, platform)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [userId, name, type, ticker, invested, current, platform]
      );
    }
    logger.info('Inserted demo investments');

    // Demo goals
    const goals = [
      ['Emergency fund', 300000, 120000, '🛡', '#6c63ff'],
      ['Dream vacation to Bali', 150000, 45000, '✈', '#38bdf8'],
      ['New MacBook Pro', 200000, 60000, '💻', '#4ade80'],
      ['Home down payment', 1000000, 250000, '🏠', '#f59e0b'],
    ];
    for (const [name, target, current, icon, color] of goals) {
      const targetDate = new Date();
      targetDate.setMonth(targetDate.getMonth() + 12);
      await query(
        `INSERT INTO goals (user_id, name, target_amount, current_amount, target_date, icon, color)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [userId, name, target, current, targetDate.toISOString().split('T')[0], icon, color]
      );
    }
    logger.info('Inserted demo goals');

    logger.info('✅ Seed completed successfully!');
    logger.info('Login: demo@fintrack.app / Demo@1234');
  } catch (err) {
    logger.error('Seed failed:', err);
    throw err;
  } finally {
    pool.end();
  }
};

seed().catch(console.error);
