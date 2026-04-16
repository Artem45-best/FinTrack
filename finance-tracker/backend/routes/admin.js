const router = require('express').Router();
const { getDb } = require('../db/database');

router.get('/stats', (req, res) => {
  try {
    const db = getDb();
    const totalUsers    = db.prepare('SELECT COUNT(*) as n FROM users').get().n;
    const todayUsers    = db.prepare("SELECT COUNT(*) as n FROM users WHERE date(created_at) = date('now')").get().n;
    const weekUsers     = db.prepare("SELECT COUNT(*) as n FROM users WHERE created_at >= datetime('now', '-7 days')").get().n;
    const totalTx       = db.prepare('SELECT COUNT(*) as n FROM transactions').get().n;
    const totalGoals    = db.prepare('SELECT COUNT(*) as n FROM goals').get().n;
    const totalAccs     = db.prepare('SELECT COUNT(*) as n FROM accounts').get().n;
    const totalSubs     = db.prepare('SELECT COUNT(*) as n FROM subscriptions').get().n;
    const totalIncome   = db.prepare("SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE type='income'").get().s;
    const totalExpenses = db.prepare("SELECT COALESCE(SUM(amount),0) as s FROM transactions WHERE type='expense'").get().s;
    const activeToday   = db.prepare("SELECT COUNT(DISTINCT user_id) as n FROM transactions WHERE created_at >= datetime('now', '-1 day')").get().n;
    const activeWeek    = db.prepare("SELECT COUNT(DISTINCT user_id) as n FROM transactions WHERE created_at >= datetime('now', '-7 days')").get().n;

    const regByDay = db.prepare(`
      SELECT date(created_at) as day, COUNT(*) as count
      FROM users WHERE created_at >= date('now', '-14 days')
      GROUP BY day ORDER BY day
    `).all();

    const txByDay = db.prepare(`
      SELECT date(created_at) as day, COUNT(*) as count
      FROM transactions WHERE created_at >= date('now', '-14 days')
      GROUP BY day ORDER BY day
    `).all();

    const topUsers = db.prepare(`
      SELECT u.name, u.email, u.created_at,
        COUNT(t.id) as tx_count,
        COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount ELSE 0 END),0) as income,
        COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount ELSE 0 END),0) as expenses
      FROM users u LEFT JOIN transactions t ON t.user_id = u.id
      GROUP BY u.id ORDER BY tx_count DESC LIMIT 10
    `).all();

    const langStats     = db.prepare('SELECT language, COUNT(*) as count FROM users GROUP BY language ORDER BY count DESC').all();
    const currencyStats = db.prepare('SELECT currency, COUNT(*) as count FROM users GROUP BY currency ORDER BY count DESC').all();

    res.json({
      users:    { total: totalUsers, today: todayUsers, week: weekUsers, activeToday, activeWeek },
      content:  { transactions: totalTx, goals: totalGoals, accounts: totalAccs, subscriptions: totalSubs },
      money:    { totalIncome, totalExpenses },
      charts:   { regByDay, txByDay },
      topUsers, langStats, currencyStats,
      generatedAt: new Date().toISOString(),
    });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;