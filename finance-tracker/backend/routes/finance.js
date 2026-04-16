const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// ===== ACCOUNTS =====
router.get('/accounts', (req, res) => {
  const db = getDb();
  const accounts = db.prepare(`
    SELECT a.*,
      COALESCE(a.initial_balance, 0)
      + COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id=a.id AND type='income'),0)
      - COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id=a.id AND type='expense'),0)
      as balance
    FROM accounts a
    WHERE a.user_id = ?
    ORDER BY a.is_default DESC, a.name
  `).all(req.userId);
  res.json(accounts);
});

router.post('/accounts', (req, res) => {
  const db = getDb();
  const { name, type, balance = 0, color = '#6C63FF', icon = 'wallet' } = req.body;
  if (!name || !type) return res.status(400).json({ error: 'name and type required' });
  const id = uuidv4();
  const bal = parseFloat(balance) || 0;
  db.prepare('INSERT INTO accounts (id, user_id, name, type, balance, initial_balance, color, icon) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.userId, name, type, bal, bal, color, icon);
  res.json(db.prepare('SELECT * FROM accounts WHERE id = ?').get(id));
});

router.put('/accounts/:id', (req, res) => {
  try {
    const db = getDb();
    const { name, type, color, icon, balance } = req.body;
    console.log('PUT account:', req.params.id, { name, type, balance });
    if (balance !== undefined && balance !== null && !isNaN(parseFloat(balance))) {
      const bal = parseFloat(balance);
      const txSum = db.prepare(`
        SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0)
             - COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as net
        FROM transactions WHERE account_id=?
      `).get(req.params.id);
      const newInitial = bal - (txSum?.net || 0);
      console.log('newInitial:', newInitial, 'txNet:', txSum?.net);
      db.prepare('UPDATE accounts SET name=?, type=?, color=?, icon=?, initial_balance=? WHERE id=? AND user_id=?')
        .run(name, type, color, icon, newInitial, req.params.id, req.userId);
    } else {
      db.prepare('UPDATE accounts SET name=?, type=?, color=?, icon=? WHERE id=? AND user_id=?')
        .run(name, type, color, icon, req.params.id, req.userId);
    }
    const acc = db.prepare(`
      SELECT a.*,
        COALESCE(a.initial_balance, 0)
        + COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id=a.id AND type='income'),0)
        - COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id=a.id AND type='expense'),0)
        as balance
      FROM accounts a WHERE a.id=?
    `).get(req.params.id);
    console.log('Result balance:', acc?.balance);
    res.json(acc);
  } catch(e) {
    console.error('PUT account error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

router.delete('/accounts/:id', (req, res) => {
  try {
    const db = getDb();
    db.pragma('foreign_keys = OFF');
    db.prepare('UPDATE transactions SET account_id = NULL WHERE account_id = ?').run(req.params.id);
    db.prepare('DELETE FROM accounts WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
    db.pragma('foreign_keys = ON');
    res.json({ success: true });
  } catch(e) {
    db.pragma('foreign_keys = ON');
    res.status(500).json({ error: e.message });
  }
});

// ===== CATEGORIES =====
router.get('/categories', (req, res) => {
  const db = getDb();
  const categories = db.prepare('SELECT * FROM categories WHERE user_id IS NULL OR user_id = ? ORDER BY name').all(req.userId);
  res.json(categories);
});

router.post('/categories', (req, res) => {
  const db = getDb();
  const { name, type, icon = 'tag', color = '#6C63FF' } = req.body;
  if (!name || !type) return res.status(400).json({ error: 'name and type required' });
  const id = uuidv4();
  db.prepare('INSERT INTO categories (id, user_id, name, type, icon, color) VALUES (?, ?, ?, ?, ?, ?)').run(id, req.userId, name, type, icon, color);
  res.json(db.prepare('SELECT * FROM categories WHERE id = ?').get(id));
});

router.put('/categories/:id', (req, res) => {
  const db = getDb();
  const cat = db.prepare('SELECT * FROM categories WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!cat) return res.status(404).json({ error: 'Not found or system category' });
  const { name, icon, color } = req.body;
  db.prepare('UPDATE categories SET name=?, icon=?, color=? WHERE id=? AND user_id=?').run(name, icon, color, req.params.id, req.userId);
  res.json(db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id));
});

router.delete('/categories/:id', (req, res) => {
  const db = getDb();
  const cat = db.prepare('SELECT * FROM categories WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!cat) return res.status(404).json({ error: 'Not found or system category' });
  db.prepare('UPDATE transactions SET category_id = NULL WHERE category_id = ? AND user_id = ?').run(req.params.id, req.userId);
  db.prepare('DELETE FROM categories WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  res.json({ success: true });
});

// ===== BUDGETS =====
router.get('/budgets', (req, res) => {
  const db = getDb();
  const budgets = db.prepare(`
    SELECT b.*, c.name as category_name, c.color as category_color, c.icon as category_icon,
      COALESCE((SELECT SUM(t.amount) FROM transactions t 
        WHERE t.category_id = b.category_id AND t.user_id = ? AND t.type = 'expense'
        AND t.date >= date('now', 'start of month')), 0) as spent
    FROM budgets b
    LEFT JOIN categories c ON b.category_id = c.id
    WHERE b.user_id = ?
    ORDER BY b.created_at DESC
  `).all(req.userId, req.userId);
  res.json(budgets);
});

router.post('/budgets', (req, res) => {
  const db = getDb();
  const { category_id, amount, period = 'monthly', start_date } = req.body;
  const id = uuidv4();
  const startDate = start_date || new Date().toISOString().substring(0, 7) + '-01';
  db.prepare('INSERT INTO budgets (id, user_id, category_id, amount, period, start_date) VALUES (?, ?, ?, ?, ?, ?)').run(id, req.userId, category_id, amount, period, startDate);
  const budget = db.prepare(`SELECT b.*, c.name as category_name, c.color as category_color, c.icon as category_icon FROM budgets b LEFT JOIN categories c ON b.category_id = c.id WHERE b.id = ?`).get(id);
  res.json(budget);
});

router.put('/budgets/:id', (req, res) => {
  const db = getDb();
  const { amount, period } = req.body;
  db.prepare('UPDATE budgets SET amount=?, period=? WHERE id=? AND user_id=?').run(amount, period, req.params.id, req.userId);
  const budget = db.prepare(`SELECT b.*, c.name as category_name, c.color as category_color, c.icon as category_icon FROM budgets b LEFT JOIN categories c ON b.category_id = c.id WHERE b.id = ?`).get(req.params.id);
  res.json(budget);
});

router.delete('/budgets/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  res.json({ success: true });
});

// ===== GOALS =====
router.get('/goals', (req, res) => {
  const db = getDb();
  const goals = db.prepare('SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC').all(req.userId);
  res.json(goals);
});

router.post('/goals', (req, res) => {
  const db = getDb();
  const { name, target_amount, current_amount = 0, deadline, icon = 'target', color = '#6C63FF', notes } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO goals (id, user_id, name, target_amount, current_amount, deadline, icon, color, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.userId, name, target_amount, current_amount, deadline, icon, color, notes);
  res.json(db.prepare('SELECT * FROM goals WHERE id = ?').get(id));
});

router.put('/goals/:id', (req, res) => {
  const db = getDb();
  const { name, target_amount, current_amount, deadline, icon, color, notes } = req.body;
  db.prepare('UPDATE goals SET name=?, target_amount=?, current_amount=?, deadline=?, icon=?, color=?, notes=? WHERE id=? AND user_id=?').run(name, target_amount, current_amount, deadline, icon, color, notes, req.params.id, req.userId);
  res.json(db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id));
});

router.delete('/goals/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM goals WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  res.json({ success: true });
});

// Пополнить цель со счёта
router.post('/goals/:id/deposit', (req, res) => {
  const db = getDb();
  const { amount, account_id } = req.body;

  if (!amount || parseFloat(amount) <= 0)
    return res.status(400).json({ error: 'Укажите сумму' });
  if (!account_id)
    return res.status(400).json({ error: 'Укажите счёт' });

  const goal = db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?')
                 .get(req.params.id, req.userId);
  if (!goal) return res.status(404).json({ error: 'Цель не найдена' });

  const account = db.prepare('SELECT * FROM accounts WHERE id = ? AND user_id = ?')
                    .get(account_id, req.userId);
  if (!account) return res.status(404).json({ error: 'Счёт не найден' });

  const sum = parseFloat(amount);

  // Считаем реальный баланс счёта
  const balRow = db.prepare(`
    SELECT
      COALESCE(a.initial_balance, a.balance, 0)
      + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id=a.id AND t.type='income'), 0)
      - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id=a.id AND t.type='expense'), 0)
      as balance
    FROM accounts a WHERE a.id=?
  `).get(account_id);

  const realBalance = balRow ? balRow.balance : 0;
  if (realBalance < sum)
    return res.status(400).json({ error: 'Недостаточно средств на счёте' });

  // Создаём транзакцию-расход со счёта
  const txId = require('uuid').v4();
  db.prepare(`
    INSERT INTO transactions (id, user_id, account_id, category_id, type, amount, note, date)
    VALUES (?, ?, ?, NULL, 'expense', ?, ?, date('now'))
  `).run(txId, req.userId, account_id, sum, `Пополнение цели: ${goal.name}`);

  // Увеличиваем накопления цели
  const newAmount = Math.min(goal.current_amount + sum, goal.target_amount);
  db.prepare('UPDATE goals SET current_amount = ? WHERE id = ?').run(newAmount, req.params.id);

  const updatedGoal = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
  res.json({ goal: updatedGoal, transaction_id: txId, deposited: sum });
});

// Снять деньги с цели обратно на счёт
router.post('/goals/:id/withdraw', (req, res) => {
  const db = getDb();
  const { amount, account_id } = req.body;

  if (!amount || parseFloat(amount) <= 0)
    return res.status(400).json({ error: 'Укажите сумму' });

  const goal = db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?')
                 .get(req.params.id, req.userId);
  if (!goal) return res.status(404).json({ error: 'Цель не найдена' });

  const sum = Math.min(parseFloat(amount), goal.current_amount);
  if (sum <= 0) return res.status(400).json({ error: 'Нечего снимать' });

  // Создаём транзакцию-доход на счёт
  const txId = require('uuid').v4();
  db.prepare(`
    INSERT INTO transactions (id, user_id, account_id, category_id, type, amount, note, date)
    VALUES (?, ?, ?, NULL, 'income', ?, ?, date('now'))
  `).run(txId, req.userId, account_id, sum, `Снятие с цели: ${goal.name}`);

  // Уменьшаем накопления цели
  const newAmount = goal.current_amount - sum;
  db.prepare('UPDATE goals SET current_amount = ? WHERE id = ?').run(newAmount, req.params.id);

  const updatedGoal = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
  res.json({ goal: updatedGoal, transaction_id: txId, withdrawn: sum });
});

// ===== SUBSCRIPTIONS =====
router.get('/subscriptions', (req, res) => {
  const db = getDb();
  const subs = db.prepare(`
    SELECT s.*, c.name as category_name FROM subscriptions s
    LEFT JOIN categories c ON s.category_id = c.id
    WHERE s.user_id = ? ORDER BY s.next_billing_date
  `).all(req.userId);
  res.json(subs);
});

router.post('/subscriptions', (req, res) => {
  const db = getDb();
  const { name, amount, billing_cycle, next_billing_date, category_id, account_id, color = '#6C63FF', icon = 'repeat' } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO subscriptions (id, user_id, name, amount, billing_cycle, next_billing_date, category_id, account_id, color, icon) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.userId, name, amount, billing_cycle, next_billing_date, category_id, account_id, color, icon);
  res.json(db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(id));
});

router.put('/subscriptions/:id', (req, res) => {
  const db = getDb();
  const { name, amount, billing_cycle, next_billing_date, is_active, color, icon } = req.body;
  db.prepare('UPDATE subscriptions SET name=?, amount=?, billing_cycle=?, next_billing_date=?, is_active=?, color=?, icon=? WHERE id=? AND user_id=?').run(name, amount, billing_cycle, next_billing_date, is_active ? 1 : 0, color, icon, req.params.id, req.userId);
  res.json(db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(req.params.id));
});

router.delete('/subscriptions/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM subscriptions WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  res.json({ success: true });
});

// ===== USER SETTINGS =====
router.put('/settings', (req, res) => {
  const db = getDb();
  const { currency, language, theme, name } = req.body;
  db.prepare('UPDATE users SET currency=?, language=?, theme=?, name=? WHERE id=?').run(currency, language, theme, name, req.userId);
  const user = db.prepare('SELECT id, email, name, currency, language, theme FROM users WHERE id=?').get(req.userId);
  res.json(user);
});

// ===== EXPORT =====
router.get('/export/csv', (req, res) => {
  const db = getDb();
  const transactions = db.prepare(`
    SELECT t.date, t.type, t.amount, c.name as category, t.note, a.name as account
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    LEFT JOIN accounts a ON t.account_id = a.id
    WHERE t.user_id = ?
    ORDER BY t.date DESC
  `).all(req.userId);

  let csv = 'Date,Type,Amount,Category,Note,Account\n';
  for (const tx of transactions) {
    csv += `${tx.date},${tx.type},${tx.amount},"${tx.category || ''}","${tx.note || ''}","${tx.account || ''}"\n`;
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=transactions.csv');
  res.send(csv);
});

module.exports = router;