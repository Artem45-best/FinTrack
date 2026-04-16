const { getDb } = require('./database');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

async function seed() {
  const db = getDb();
  console.log('🌱 Seeding database...');

  const userId = 'demo-user-001';
  const passwordHash = await bcrypt.hash('demo123', 10);
  db.prepare(`INSERT OR REPLACE INTO users (id, email, password_hash, name, currency, theme) VALUES (?, ?, ?, ?, ?, ?)`).run(
    userId, 'demo@fintrack.app', passwordHash, 'Alex Johnson', 'USD', 'dark'
  );

  // ===== СИСТЕМНЫЕ КАТЕГОРИИ =====
  const systemCategories = [
    // --- ДОХОДЫ ---
    { id: 'cat-salary',      name: 'Зарплата',          type: 'income',  icon: 'briefcase',    color: '#10B981' },
    { id: 'cat-freelance',   name: 'Фриланс',           type: 'income',  icon: 'laptop',       color: '#06B6D4' },
    { id: 'cat-business',    name: 'Бизнес',            type: 'income',  icon: 'building-2',   color: '#8B5CF6' },
    { id: 'cat-investment',  name: 'Инвестиции',        type: 'income',  icon: 'trending-up',  color: '#F59E0B' },
    { id: 'cat-rental',      name: 'Аренда',            type: 'income',  icon: 'home',         color: '#EC4899' },
    { id: 'cat-dividends',   name: 'Дивиденды',         type: 'income',  icon: 'percent',      color: '#84CC16' },
    { id: 'cat-gift-in',     name: 'Подарок',           type: 'income',  icon: 'gift',         color: '#F97316' },
    { id: 'cat-bonus',       name: 'Премия / Бонус',    type: 'income',  icon: 'star',         color: '#EAB308' },
    { id: 'cat-pension',     name: 'Пенсия / Пособие',  type: 'income',  icon: 'shield',       color: '#14B8A6' },
    { id: 'cat-side-job',    name: 'Подработка',        type: 'income',  icon: 'wrench',       color: '#A855F7' },
    { id: 'cat-cashback',    name: 'Кэшбэк',            type: 'income',  icon: 'refresh-cw',   color: '#0EA5E9' },
    { id: 'cat-sale',        name: 'Продажа',           type: 'income',  icon: 'tag',          color: '#6366F1' },
    { id: 'cat-other-in',    name: 'Прочий доход',      type: 'income',  icon: 'plus-circle',  color: '#64748B' },

    // --- РАСХОДЫ: ЕДА ---
    { id: 'cat-food',        name: 'Рестораны / Кафе',  type: 'expense', icon: 'utensils',     color: '#EF4444' },
    { id: 'cat-grocery',     name: 'Продукты',          type: 'expense', icon: 'shopping-cart', color: '#F97316' },
    { id: 'cat-coffee',      name: 'Кофе',              type: 'expense', icon: 'coffee',       color: '#92400E' },
    { id: 'cat-delivery',    name: 'Доставка еды',      type: 'expense', icon: 'truck',        color: '#DC2626' },
    { id: 'cat-fastfood',    name: 'Фастфуд',           type: 'expense', icon: 'zap',          color: '#F59E0B' },
    { id: 'cat-alcohol',     name: 'Бар / Алкоголь',    type: 'expense', icon: 'wine',         color: '#7C3AED' },

    // --- РАСХОДЫ: ТРАНСПОРТ ---
    { id: 'cat-transport',   name: 'Транспорт',         type: 'expense', icon: 'bus',          color: '#3B82F6' },
    { id: 'cat-car',         name: 'Автомобиль',        type: 'expense', icon: 'car',          color: '#1D4ED8' },
    { id: 'cat-taxi',        name: 'Такси / Uber',      type: 'expense', icon: 'navigation',   color: '#0EA5E9' },
    { id: 'cat-fuel',        name: 'Бензин',            type: 'expense', icon: 'fuel',         color: '#F97316' },
    { id: 'cat-parking',     name: 'Парковка',          type: 'expense', icon: 'square-parking', color: '#64748B' },
    { id: 'cat-carwash',     name: 'Автомойка',         type: 'expense', icon: 'droplets',     color: '#06B6D4' },
    { id: 'cat-carservice',  name: 'Автосервис',        type: 'expense', icon: 'settings',     color: '#6B7280' },
    { id: 'cat-flight',      name: 'Авиабилеты',        type: 'expense', icon: 'plane',        color: '#84CC16' },

    // --- РАСХОДЫ: ПОКУПКИ ---
    { id: 'cat-shopping',    name: 'Шоппинг',           type: 'expense', icon: 'shopping-bag', color: '#A855F7' },
    { id: 'cat-clothes',     name: 'Одежда / Обувь',    type: 'expense', icon: 'shirt',        color: '#EC4899' },
    { id: 'cat-electronics', name: 'Электроника',       type: 'expense', icon: 'smartphone',   color: '#6366F1' },
    { id: 'cat-furniture',   name: 'Мебель / Дом',      type: 'expense', icon: 'armchair',     color: '#78716C' },
    { id: 'cat-cosmetics',   name: 'Косметика',         type: 'expense', icon: 'sparkles',     color: '#F472B6' },
    { id: 'cat-gifts',       name: 'Подарки',           type: 'expense', icon: 'gift',         color: '#EF4444' },
    { id: 'cat-market',      name: 'Рынок / Базар',     type: 'expense', icon: 'store',        color: '#D97706' },
    { id: 'cat-books',       name: 'Книги / Канцтовары',type: 'expense', icon: 'book-open',    color: '#0EA5E9' },

    // --- РАСХОДЫ: ЗДОРОВЬЕ ---
    { id: 'cat-health',      name: 'Медицина',          type: 'expense', icon: 'heart-pulse',  color: '#14B8A6' },
    { id: 'cat-pharmacy',    name: 'Аптека',            type: 'expense', icon: 'pill',         color: '#10B981' },
    { id: 'cat-dentist',     name: 'Стоматолог',        type: 'expense', icon: 'smile',        color: '#06B6D4' },
    { id: 'cat-gym',         name: 'Спортзал',          type: 'expense', icon: 'dumbbell',     color: '#F97316' },
    { id: 'cat-sport',       name: 'Спорт',             type: 'expense', icon: 'trophy',       color: '#EAB308' },
    { id: 'cat-pool',        name: 'Бассейн',           type: 'expense', icon: 'waves',        color: '#3B82F6' },
    { id: 'cat-massage',     name: 'Массаж / Спа',      type: 'expense', icon: 'hand',         color: '#EC4899' },
    { id: 'cat-beauty',      name: 'Салон красоты',     type: 'expense', icon: 'scissors',     color: '#A855F7' },

    // --- РАСХОДЫ: ЖИЛЬЁ ---
    { id: 'cat-rent',        name: 'Аренда жилья',      type: 'expense', icon: 'home',         color: '#6366F1' },
    { id: 'cat-mortgage',    name: 'Ипотека',           type: 'expense', icon: 'landmark',     color: '#4F46E5' },
    { id: 'cat-utilities',   name: 'Коммунальные',      type: 'expense', icon: 'zap',          color: '#EAB308' },
    { id: 'cat-internet',    name: 'Интернет / Связь',  type: 'expense', icon: 'wifi',         color: '#06B6D4' },
    { id: 'cat-repair',      name: 'Ремонт',            type: 'expense', icon: 'hammer',       color: '#78716C' },
    { id: 'cat-cleaning',    name: 'Уборка / Клининг',  type: 'expense', icon: 'sparkles',     color: '#10B981' },

    // --- РАСХОДЫ: РАЗВЛЕЧЕНИЯ ---
    { id: 'cat-entertainment', name: 'Кино / Театр',   type: 'expense', icon: 'film',         color: '#EC4899' },
    { id: 'cat-games',       name: 'Игры',              type: 'expense', icon: 'gamepad-2',    color: '#8B5CF6' },
    { id: 'cat-concerts',    name: 'Концерты',          type: 'expense', icon: 'music',        color: '#F97316' },
    { id: 'cat-travel',      name: 'Путешествия',       type: 'expense', icon: 'map-pin',      color: '#84CC16' },
    { id: 'cat-hotel',       name: 'Отель',             type: 'expense', icon: 'bed',          color: '#0EA5E9' },
    { id: 'cat-subscriptions', name: 'Подписки',        type: 'expense', icon: 'repeat',       color: '#F43F5E' },
    { id: 'cat-photography', name: 'Фото / Видео',      type: 'expense', icon: 'camera',       color: '#64748B' },

    // --- РАСХОДЫ: ОБРАЗОВАНИЕ ---
    { id: 'cat-education',   name: 'Образование',       type: 'expense', icon: 'graduation-cap', color: '#3B82F6' },
    { id: 'cat-courses',     name: 'Курсы / Тренинги',  type: 'expense', icon: 'monitor',      color: '#6366F1' },
    { id: 'cat-kids',        name: 'Дети',              type: 'expense', icon: 'baby',         color: '#F472B6' },
    { id: 'cat-kindergarten',name: 'Садик / Школа',     type: 'expense', icon: 'school',       color: '#EAB308' },

    // --- РАСХОДЫ: ПРОЧЕЕ ---
    { id: 'cat-pets',        name: 'Животные',          type: 'expense', icon: 'paw-print',    color: '#D97706' },
    { id: 'cat-insurance',   name: 'Страховка',         type: 'expense', icon: 'shield-check', color: '#059669' },
    { id: 'cat-taxes',       name: 'Налоги',            type: 'expense', icon: 'receipt',      color: '#DC2626' },
    { id: 'cat-charity',     name: 'Благотворительность',type: 'expense',icon: 'heart',        color: '#EF4444' },
    { id: 'cat-other-exp',   name: 'Прочие расходы',    type: 'expense', icon: 'more-horizontal', color: '#64748B' },
  ];

  const catStmt = db.prepare(`INSERT OR REPLACE INTO categories (id, user_id, name, type, icon, color, is_system) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  for (const cat of systemCategories) {
    catStmt.run(cat.id, null, cat.name, cat.type, cat.icon, cat.color, 1);
  }

  // Accounts
  const accounts = [
    { id: 'acc-checking', name: 'Основной счёт',  type: 'bank',  initial: 10000, color: '#6C63FF', icon: 'building',    is_default: 1 },
    { id: 'acc-savings',  name: 'Накопления',      type: 'bank',  initial: 50000, color: '#10B981', icon: 'piggy-bank',  is_default: 0 },
    { id: 'acc-cash',     name: 'Наличные',        type: 'cash',  initial: 5000,  color: '#F59E0B', icon: 'wallet',      is_default: 0 },
    { id: 'acc-card',     name: 'Кредитная карта', type: 'card',  initial: 0,     color: '#EF4444', icon: 'credit-card', is_default: 0 },
  ];

  const accStmt = db.prepare(`INSERT OR REPLACE INTO accounts (id, user_id, name, type, balance, initial_balance, color, icon, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const acc of accounts) {
    accStmt.run(acc.id, userId, acc.name, acc.type, acc.initial, acc.initial, acc.color, acc.icon, acc.is_default);
  }

  // Transactions
  const txStmt = db.prepare(`INSERT OR REPLACE INTO transactions (id, user_id, account_id, category_id, type, amount, note, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const now = new Date();

  for (let m = 0; m < 3; m++) {
    const year = now.getFullYear();
    const month = now.getMonth() - m;
    const monthDate = new Date(year, month, 1);
    const monthStr = monthDate.toISOString().substring(0, 7);

    txStmt.run(uuidv4(), userId, 'acc-checking', 'cat-salary',    'income',  5500,  'Зарплата',           `${monthStr}-01`);
    if (m < 2) txStmt.run(uuidv4(), userId, 'acc-checking', 'cat-freelance', 'income', Math.round(800 + Math.random() * 600), 'Фриланс проект', `${monthStr}-15`);

    txStmt.run(uuidv4(), userId, 'acc-checking', 'cat-rent',       'expense', 1400,  'Аренда квартиры',    `${monthStr}-02`);
    txStmt.run(uuidv4(), userId, 'acc-checking', 'cat-utilities',  'expense', Math.round(80+Math.random()*40), 'Электричество', `${monthStr}-10`);
    txStmt.run(uuidv4(), userId, 'acc-checking', 'cat-internet',   'expense', 25,    'Интернет',           `${monthStr}-12`);

    for (let i = 0; i < 6; i++) {
      const day = String(Math.floor(Math.random()*28)+1).padStart(2,'0');
      const notes = ['Магнит','Пятёрочка','Перекрёсток','ВкусВилл','Лента'];
      txStmt.run(uuidv4(), userId, 'acc-card', 'cat-grocery', 'expense', Math.round(500+Math.random()*1500), notes[Math.floor(Math.random()*notes.length)], `${monthStr}-${day}`);
    }

    for (let i = 0; i < 4; i++) {
      const day = String(Math.floor(Math.random()*28)+1).padStart(2,'0');
      const notes = ['Кафе','Ресторан','Суши','Пицца','Бизнес-ланч'];
      txStmt.run(uuidv4(), userId, 'acc-card', 'cat-food', 'expense', Math.round(300+Math.random()*1200), notes[Math.floor(Math.random()*notes.length)], `${monthStr}-${day}`);
    }

    for (let i = 0; i < 3; i++) {
      const day = String(Math.floor(Math.random()*28)+1).padStart(2,'0');
      const notes = ['Яндекс.Такси','Uber','Метро','Автобус'];
      txStmt.run(uuidv4(), userId, 'acc-cash', 'cat-taxi', 'expense', Math.round(150+Math.random()*400), notes[Math.floor(Math.random()*notes.length)], `${monthStr}-${day}`);
    }

    txStmt.run(uuidv4(), userId, 'acc-card', 'cat-fuel',     'expense', Math.round(2000+Math.random()*1500), 'Бензин АЗС',     `${monthStr}-08`);
    txStmt.run(uuidv4(), userId, 'acc-card', 'cat-gym',      'expense', 2500,  'Абонемент зал',    `${monthStr}-01`);
    txStmt.run(uuidv4(), userId, 'acc-card', 'cat-subscriptions', 'expense', 599, 'Яндекс Плюс',  `${monthStr}-05`);
    txStmt.run(uuidv4(), userId, 'acc-card', 'cat-subscriptions', 'expense', 299, 'Spotify',       `${monthStr}-05`);

    if (m === 0) {
      txStmt.run(uuidv4(), userId, 'acc-card', 'cat-pharmacy',  'expense', 1200, 'Аптека',        `${monthStr}-07`);
      txStmt.run(uuidv4(), userId, 'acc-card', 'cat-clothes',   'expense', Math.round(3000+Math.random()*5000), 'Одежда', `${monthStr}-14`);
      txStmt.run(uuidv4(), userId, 'acc-card', 'cat-massage',   'expense', 2500, 'Массаж',        `${monthStr}-20`);
    }
  }

  // Budgets
  const budgetStmt = db.prepare(`INSERT OR REPLACE INTO budgets (id, user_id, category_id, amount, period, start_date) VALUES (?, ?, ?, ?, ?, ?)`);
  const currentMonth = now.toISOString().substring(0, 7) + '-01';
  const budgets = [
    { cat: 'cat-grocery',   amount: 15000 },
    { cat: 'cat-food',      amount: 8000  },
    { cat: 'cat-taxi',      amount: 3000  },
    { cat: 'cat-fuel',      amount: 5000  },
    { cat: 'cat-gym',       amount: 3000  },
    { cat: 'cat-subscriptions', amount: 2000 },
    { cat: 'cat-clothes',   amount: 10000 },
    { cat: 'cat-entertainment', amount: 5000 },
  ];
  for (const b of budgets) {
    budgetStmt.run(uuidv4(), userId, b.cat, b.amount, 'monthly', currentMonth);
  }

  // Goals
  const goalStmt = db.prepare(`INSERT OR REPLACE INTO goals (id, user_id, name, target_amount, current_amount, deadline, icon, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const goals = [
    { name: 'Резервный фонд',   target: 300000, current: 85000,  deadline: '2025-12-31', icon: 'shield',  color: '#10B981' },
    { name: 'Новый MacBook',    target: 150000, current: 45000,  deadline: '2025-06-30', icon: 'monitor', color: '#6C63FF' },
    { name: 'Отпуск в Турции',  target: 80000,  current: 20000,  deadline: '2025-07-01', icon: 'plane',   color: '#F59E0B' },
    { name: 'Первый взнос',     target: 1000000,current: 120000, deadline: '2027-01-01', icon: 'home',    color: '#EF4444' },
  ];
  for (const g of goals) {
    goalStmt.run(uuidv4(), userId, g.name, g.target, g.current, g.deadline, g.icon, g.color);
  }

  // Subscriptions
  const subStmt = db.prepare(`INSERT OR REPLACE INTO subscriptions (id, user_id, name, amount, billing_cycle, next_billing_date, category_id, color, icon) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const subs = [
    { name: 'Яндекс Плюс', amount: 599,  cycle: 'monthly', next: '2026-04-05', cat: 'cat-subscriptions', color: '#EF4444', icon: 'play' },
    { name: 'Spotify',     amount: 299,  cycle: 'monthly', next: '2026-04-05', cat: 'cat-subscriptions', color: '#1DB954', icon: 'music' },
    { name: 'iCloud 50GB', amount: 99,   cycle: 'monthly', next: '2026-04-15', cat: 'cat-subscriptions', color: '#007AFF', icon: 'cloud' },
    { name: 'GitHub Pro',  amount: 350,  cycle: 'monthly', next: '2026-04-10', cat: 'cat-subscriptions', color: '#333',    icon: 'code' },
    { name: 'Абонемент зал',amount: 2500,cycle: 'monthly', next: '2026-04-01', cat: 'cat-gym',           color: '#10B981', icon: 'dumbbell' },
    { name: 'Антивирус',   amount: 1990, cycle: 'yearly',  next: '2026-09-01', cat: 'cat-subscriptions', color: '#6366F1', icon: 'shield' },
  ];
  for (const s of subs) {
    subStmt.run(uuidv4(), userId, s.name, s.amount, s.cycle, s.next, s.cat, s.color, s.icon);
  }

  console.log('✅ Seed готов! demo@fintrack.app / demo123');
}

seed().catch(console.error);