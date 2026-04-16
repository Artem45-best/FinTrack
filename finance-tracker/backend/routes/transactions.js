const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// ── Список транзакций ──────────────────────────────────────────────
router.get('/', (req, res) => {
  const db = getDb();
  const { type, category_id, account_id, start_date, end_date, search, limit = 50, offset = 0 } = req.query;

  let where = 'WHERE t.user_id = ?';
  const params = [req.userId];

  if (type)        { where += ' AND t.type = ?';                         params.push(type); }
  if (category_id) { where += ' AND t.category_id = ?';                  params.push(category_id); }
  if (account_id)  { where += ' AND t.account_id = ?';                   params.push(account_id); }
  if (start_date)  { where += ' AND t.date >= ?';                        params.push(start_date); }
  if (end_date)    { where += ' AND t.date <= ?';                        params.push(end_date); }
  if (search)      { where += ' AND (t.note LIKE ? OR c.name LIKE ?)';   params.push(`%${search}%`, `%${search}%`); }

  const total = db.prepare(`SELECT COUNT(*) as n FROM transactions t LEFT JOIN categories c ON t.category_id = c.id ${where}`).get(...params).n;

  const rows = db.prepare(`
    SELECT t.*,
           c.name  as category_name,  c.color as category_color, c.icon as category_icon,
           a.name  as account_name,   a.color as account_color
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    LEFT JOIN accounts   a ON t.account_id  = a.id
    ${where}
    ORDER BY t.date DESC, t.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(limit), parseInt(offset));

  res.json({ transactions: rows, total });
});

// ── Создать транзакцию ─────────────────────────────────────────────
router.post('/', (req, res) => {
  const db = getDb();
  const { account_id, category_id, type, amount, note, date,
          is_recurring, recurring_interval, transfer_to_account_id } = req.body;

  if (!account_id || !type || !amount || !date)
    return res.status(400).json({ error: 'Missing required fields' });

  const id = uuidv4();
  db.prepare(`
    INSERT INTO transactions
      (id, user_id, account_id, category_id, type, amount, note, date,
       is_recurring, recurring_interval, transfer_to_account_id)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)
  `).run(id, req.userId, account_id, category_id || null, type,
         parseFloat(amount), note || null, date,
         is_recurring ? 1 : 0, recurring_interval || null, transfer_to_account_id || null);

  const tx = db.prepare(`
    SELECT t.*, c.name as category_name, c.color as category_color,
                c.icon as category_icon, a.name as account_name
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    LEFT JOIN accounts   a ON t.account_id  = a.id
    WHERE t.id = ?
  `).get(id);

  res.json(tx);
});

// ── Обновить транзакцию ────────────────────────────────────────────
router.put('/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
                     .get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  const { account_id, category_id, type, amount, note, date } = req.body;
  db.prepare(`
    UPDATE transactions
    SET account_id=?, category_id=?, type=?, amount=?, note=?, date=?
    WHERE id=?
  `).run(account_id, category_id || null, type, parseFloat(amount),
         note || null, date, req.params.id);

  const tx = db.prepare(`
    SELECT t.*, c.name as category_name, c.color as category_color,
                c.icon as category_icon, a.name as account_name
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    LEFT JOIN accounts   a ON t.account_id  = a.id
    WHERE t.id = ?
  `).get(req.params.id);

  res.json(tx);
});

// ── Удалить транзакцию ─────────────────────────────────────────────
router.delete('/:id', (req, res) => {
  const db = getDb();
  const tx = db.prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
               .get(req.params.id, req.userId);
  if (!tx) return res.status(404).json({ error: 'Not found' });

  db.prepare('DELETE FROM transactions WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ── Аналитика / сводка ─────────────────────────────────────────────
router.get('/analytics/summary', (req, res) => {
  const db = getDb();
  const { start_date, end_date, period } = req.query;

  // Диапазон дат для графика зависит от выбранного периода
  let chartGroupFormat = '%Y-%m';      // по умолчанию — по месяцам
  let chartDateFilter  = "date >= date('now', '-6 months')";

  if (period === '1d') {
    chartGroupFormat = '%Y-%m-%d %H';
    chartDateFilter  = "date = date('now')";
  } else if (period === '1w') {
    chartGroupFormat = '%Y-%m-%d';
    chartDateFilter  = "date >= date('now', '-7 days')";
  } else if (period === '1m') {
    chartGroupFormat = '%Y-%m-%d';
    chartDateFilter  = "date >= date('now', '-30 days')";
  } else if (period === '6m') {
    chartGroupFormat = '%Y-%m';
    chartDateFilter  = "date >= date('now', '-6 months')";
  } else if (period === '1y') {
    chartGroupFormat = '%Y-%m';
    chartDateFilter  = "date >= date('now', '-12 months')";
  } else if (period === '5y') {
    chartGroupFormat = '%Y-%m';
    chartDateFilter  = "date >= date('now', '-60 months')";
  } else if (period === 'all') {
    chartGroupFormat = '%Y-%m';
    chartDateFilter  = '1=1';
  }

  // Сводка за выбранный период (карточки)
  const dateWhere = start_date && end_date
    ? `AND date >= '${start_date}' AND date <= '${end_date}'`
    : '';

  const income = db.prepare(`
    SELECT COALESCE(SUM(amount),0) as total
    FROM transactions
    WHERE user_id=? AND type='income' ${dateWhere}
  `).get(req.userId).total;

  const expenses = db.prepare(`
    SELECT COALESCE(SUM(amount),0) as total
    FROM transactions
    WHERE user_id=? AND type='expense' ${dateWhere}
  `).get(req.userId).total;

  // По категориям
  const byCategory = db.prepare(`
    SELECT c.name, c.color, c.icon, COALESCE(SUM(t.amount),0) as total
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE t.user_id=? AND t.type='expense' ${dateWhere}
    GROUP BY t.category_id
    ORDER BY total DESC
    LIMIT 10
  `).all(req.userId);

  // График — группировка зависит от периода
  const monthly = db.prepare(`
    SELECT strftime('${chartGroupFormat}', date) as month,
      SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) as income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expenses
    FROM transactions
    WHERE user_id=? AND ${chartDateFilter}
    GROUP BY month
    ORDER BY month
  `).all(req.userId);

  // Текущий баланс = initial_balance счетов + доходы − расходы по транзакциям
  const balanceRow = db.prepare(`
    SELECT
      COALESCE(SUM(a.initial_balance), 0)
      + COALESCE((SELECT SUM(amount) FROM transactions WHERE user_id=? AND type='income'),  0)
      - COALESCE((SELECT SUM(amount) FROM transactions WHERE user_id=? AND type='expense'), 0)
      as balance
    FROM accounts a WHERE a.user_id=?
  `).get(req.userId, req.userId, req.userId);

  res.json({
    income,
    expenses,
    byCategory,
    monthly,
    balance: balanceRow.balance,
  });
});

module.exports = router;