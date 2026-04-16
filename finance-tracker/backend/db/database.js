const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'finance.db');
let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
    runMigrations();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      name TEXT NOT NULL,
      currency TEXT DEFAULT 'USD',
      language TEXT DEFAULT 'en',
      theme TEXT DEFAULT 'dark',
      google_id TEXT UNIQUE,
      avatar_url TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('cash','card','bank','investment','other')),
      balance REAL DEFAULT 0,
      initial_balance REAL DEFAULT 0,
      color TEXT DEFAULT '#6C63FF',
      icon TEXT DEFAULT 'wallet',
      is_default INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income','expense')),
      icon TEXT DEFAULT 'tag',
      color TEXT DEFAULT '#6C63FF',
      is_system INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      account_id TEXT,
      category_id TEXT,
      type TEXT NOT NULL CHECK(type IN ('income','expense','transfer')),
      amount REAL NOT NULL,
      note TEXT,
      date TEXT NOT NULL,
      is_recurring INTEGER DEFAULT 0,
      recurring_interval TEXT,
      transfer_to_account_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      category_id TEXT NOT NULL,
      amount REAL NOT NULL,
      period TEXT NOT NULL CHECK(period IN ('weekly','monthly','yearly')),
      start_date TEXT NOT NULL,
      end_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL DEFAULT 0,
      deadline TEXT,
      icon TEXT DEFAULT 'target',
      color TEXT DEFAULT '#6C63FF',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      amount REAL NOT NULL,
      billing_cycle TEXT NOT NULL CHECK(billing_cycle IN ('weekly','monthly','yearly')),
      next_billing_date TEXT NOT NULL,
      category_id TEXT,
      account_id TEXT,
      color TEXT DEFAULT '#6C63FF',
      icon TEXT DEFAULT 'repeat',
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  seedCategories();
}

function seedCategories() {
  const count = db.prepare("SELECT COUNT(*) as n FROM categories WHERE is_system=1").get().n;
  if (count > 0) return;

  const cats = [
    ['Продукты','expense','🛒','#10B981'],
    ['Рестораны','expense','🍽️','#F59E0B'],
    ['Кофе','expense','☕','#92400E'],
    ['Фастфуд','expense','🍔','#EF4444'],
    ['Транспорт','expense','🚗','#3B82F6'],
    ['Такси','expense','🚕','#6366F1'],
    ['Бензин','expense','⛽','#8B5CF6'],
    ['Общественный транспорт','expense','🚌','#06B6D4'],
    ['Аренда','expense','🏠','#EC4899'],
    ['Коммунальные услуги','expense','💡','#F97316'],
    ['Интернет','expense','📡','#14B8A6'],
    ['Телефон','expense','📱','#8B5CF6'],
    ['Одежда','expense','👗','#EC4899'],
    ['Обувь','expense','👟','#F59E0B'],
    ['Красота','expense','💄','#F472B6'],
    ['Здоровье','expense','🏥','#EF4444'],
    ['Лекарства','expense','💊','#10B981'],
    ['Спорт','expense','🏋️','#3B82F6'],
    ['Развлечения','expense','🎬','#8B5CF6'],
    ['Кино','expense','🎦','#6366F1'],
    ['Музыка','expense','🎵','#EC4899'],
    ['Игры','expense','🎮','#7C3AED'],
    ['Книги','expense','📚','#92400E'],
    ['Образование','expense','🎓','#2563EB'],
    ['Путешествия','expense','✈️','#0EA5E9'],
    ['Отели','expense','🏨','#0891B2'],
    ['Подарки','expense','🎁','#EC4899'],
    ['Благотворительность','expense','❤️','#EF4444'],
    ['Домашние животные','expense','🐾','#92400E'],
    ['Ремонт','expense','🔧','#6B7280'],
    ['Мебель','expense','🛋️','#D97706'],
    ['Электроника','expense','💻','#1D4ED8'],
    ['Страхование','expense','🛡️','#059669'],
    ['Налоги','expense','📋','#DC2626'],
    ['Банковские комиссии','expense','🏦','#374151'],
    ['Магазин','expense','🛍️','#7C3AED'],
    ['Супермаркет','expense','🏪','#065F46'],
    ['Онлайн-покупки','expense','📦','#1E40AF'],
    ['Подписки','expense','🔄','#7C3AED'],
    ['Другое','expense','💸','#6B7280'],
    ['Зарплата','income','💼','#10B981'],
    ['Фриланс','income','💻','#3B82F6'],
    ['Бизнес','income','🏢','#8B5CF6'],
    ['Инвестиции','income','📈','#F59E0B'],
    ['Дивиденды','income','💰','#10B981'],
    ['Аренда','income','🏠','#06B6D4'],
    ['Продажа','income','🏷️','#EC4899'],
    ['Подарок','income','🎁','#F472B6'],
    ['Возврат','income','↩️','#14B8A6'],
    ['Кэшбэк','income','💳','#6366F1'],
    ['Премия','income','🏆','#F59E0B'],
    ['Пенсия','income','👴','#6B7280'],
    ['Стипендия','income','🎓','#2563EB'],
    ['Другое','income','💵','#10B981'],
  ];

  const insert = db.prepare("INSERT OR IGNORE INTO categories (id, user_id, name, type, icon, color, is_system) VALUES (?, NULL, ?, ?, ?, ?, 1)");
  const { v4: uuidv4 } = require('uuid');
  cats.forEach(([name, type, icon, color]) => insert.run(uuidv4(), name, type, icon, color));
  console.log(`✅ Системные категории созданы: ${cats.length}`);
}

function runMigrations() {
  // Добавляем initial_balance если её нет
  try {
    db.exec("ALTER TABLE accounts ADD COLUMN initial_balance REAL DEFAULT 0");
    console.log('✅ Миграция: добавлена колонка initial_balance');
  } catch (e) {}

  // Копируем balance в initial_balance для счетов без транзакций
  try {
    db.exec(`
      UPDATE accounts
      SET initial_balance = balance
      WHERE (initial_balance IS NULL OR initial_balance = 0)
        AND NOT EXISTS (SELECT 1 FROM transactions WHERE account_id = accounts.id)
    `);
  } catch(e) {}

  // ── Google OAuth поля ─────────────────────────────────────────
  try {
    db.exec("ALTER TABLE users ADD COLUMN google_id TEXT UNIQUE");
    console.log('✅ Миграция: добавлена колонка google_id');
  } catch(e) {}

  try {
    db.exec("ALTER TABLE users ADD COLUMN avatar_url TEXT");
    console.log('✅ Миграция: добавлена колонка avatar_url');
  } catch(e) {}

  // password_hash теперь может быть NULL (для Google-пользователей)
  // SQLite не позволяет убрать NOT NULL через ALTER, но новые записи будут с NULL
}

module.exports = { getDb };