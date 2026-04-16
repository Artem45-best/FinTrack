const express = require('express');
const cors    = require('cors');

const app  = express();
const PORT = process.env.PORT || 3001;

// ─────────────────────────────────────────────────────────────────
// CORS — разрешаем запросы с Vercel и localhost
// Замени 'https://ТВОЙ_ПРОЕКТ.vercel.app' на свой реальный URL
// ─────────────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  // Замени на свой Vercel URL:
  process.env.FRONTEND_URL || 'fin-track-artem14.vercel.app',
];

app.use(cors({
  origin: (origin, callback) => {
    // Разрешаем запросы без origin (curl, мобильные приложения, Postman)
    if (!origin) return callback(null, true);
    // Разрешаем все vercel.app домены (включая preview deploys)
    if (origin.endsWith('.vercel.app')) return callback(null, true);
    // Разрешаем localhost любого порта
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) return callback(null, true);
    // Разрешаем если в белом списке
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);

    console.warn('[CORS] Заблокирован origin:', origin);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());

// ── Preflight для всех роутов ──────────────────────────────────
app.options('*', cors());

// ── База данных и планировщик ──────────────────────────────────
require('./db/database').getDb();
require('./subscriptionScheduler').startScheduler();

// ── Роуты ──────────────────────────────────────────────────────
app.use('/api/auth',         require('./routes/auth'));
app.use('/api/admin',        require('./routes/admin'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api',              require('./routes/finance'));

// ── Health check (Render пингует этот endpoint) ────────────────
app.get('/health', (req, res) => res.json({
  status: 'ok',
  time:   new Date().toISOString(),
  env:    process.env.NODE_ENV || 'development',
}));

const adminPath = require('path').join(__dirname, '..', 'admin.html');
app.get('/admin', (req, res) => res.sendFile(adminPath));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 FinTrack API запущен на порту ${PORT}`);
  console.log(`🌐 CORS разрешён для: ${ALLOWED_ORIGINS.join(', ')} + *.vercel.app`);
});

module.exports = app;