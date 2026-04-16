const { getDb } = require('./db/database');
const { v4: uuidv4 } = require('uuid');

function processSubscriptions() {
  try {
    const db = getDb();
    const today = new Date().toISOString().substring(0, 10);

    // Находим все активные подписки у которых next_billing_date <= сегодня
    const dueSubs = db.prepare(`
      SELECT s.*, u.currency
      FROM subscriptions s
      JOIN users u ON u.id = s.user_id
      WHERE s.is_active = 1
        AND s.next_billing_date <= ?
    `).all(today);

    if (dueSubs.length === 0) return;

    console.log(`📅 Планировщик: найдено ${dueSubs.length} подписок к списанию`);

    for (const sub of dueSubs) {
      try {
        // Берём счёт пользователя (если указан, иначе дефолтный)
        const accountId = sub.account_id || db.prepare(
          "SELECT id FROM accounts WHERE user_id=? AND is_default=1 LIMIT 1"
        ).get(sub.user_id)?.id || db.prepare(
          "SELECT id FROM accounts WHERE user_id=? LIMIT 1"
        ).get(sub.user_id)?.id;

        if (!accountId) {
          console.log(`⚠️  Нет счёта для подписки "${sub.name}" (user: ${sub.user_id})`);
          continue;
        }

        // Создаём транзакцию-расход
        const txId = uuidv4();
        db.prepare(`
          INSERT INTO transactions (id, user_id, account_id, category_id, type, amount, note, date)
          VALUES (?, ?, ?, ?, 'expense', ?, ?, ?)
        `).run(txId, sub.user_id, accountId, sub.category_id, sub.amount, `Подписка: ${sub.name}`, today);

        // Вычисляем следующую дату списания
        const nextDate = calcNextDate(sub.next_billing_date, sub.billing_cycle);

        db.prepare("UPDATE subscriptions SET next_billing_date=? WHERE id=?")
          .run(nextDate, sub.id);

        console.log(`✅ Списано ${sub.amount} за "${sub.name}", следующее: ${nextDate}`);
      } catch (err) {
        console.error(`❌ Ошибка при обработке подписки "${sub.name}":`, err.message);
      }
    }
  } catch (err) {
    console.error('❌ Ошибка планировщика подписок:', err.message);
  }
}

function calcNextDate(dateStr, cycle) {
  const d = new Date(dateStr);
  switch (cycle) {
    case 'weekly':  d.setDate(d.getDate() + 7);   break;
    case 'monthly': d.setMonth(d.getMonth() + 1);  break;
    case 'yearly':  d.setFullYear(d.getFullYear() + 1); break;
  }
  return d.toISOString().substring(0, 10);
}

function startScheduler() {
  console.log('🕐 Планировщик подписок запущен');

  // Запускаем сразу при старте
  processSubscriptions();

  // Затем каждые 10 минут
  setInterval(processSubscriptions, 10 * 60 * 1000);
}

module.exports = { startScheduler, processSubscriptions };