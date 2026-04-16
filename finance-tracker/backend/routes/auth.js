const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/database');
const { JWT_SECRET } = require('../middleware/auth');

// ── Обычная регистрация ──────────────────────────────────────────
router.post('/register', async (req, res) => {
  const { email, password, name, language } = req.body;
  if (!email || !password || !name)
    return res.status(400).json({ error: 'All fields required' });

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const hash = await bcrypt.hash(password, 10);
  const id = uuidv4();
  db.prepare(
    'INSERT INTO users (id, email, password_hash, name, language) VALUES (?, ?, ?, ?, ?)'
  ).run(id, email, hash, name, language || 'en');

  // Создаём дефолтный счёт
  db.prepare(
    'INSERT INTO accounts (id, user_id, name, type, balance, is_default) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(uuidv4(), id, 'Main Account', 'bank', 0, 1);

  const token = jwt.sign({ userId: id }, JWT_SECRET, { expiresIn: '30d' });
  const user = db.prepare(
    'SELECT id, email, name, currency, language, theme FROM users WHERE id = ?'
  ).get(id);
  res.json({ token, user });
});

// ── Обычный вход ─────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  // Пользователь зарегистрирован через Google — у него нет пароля
  if (!user.password_hash) {
    return res.status(401).json({
      error: 'Этот аккаунт зарегистрирован через Google. Используйте кнопку «Войти через Google».'
    });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
  const { password_hash, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

// ── Google OAuth ─────────────────────────────────────────────────
router.post('/google', async (req, res) => {
  const { credential } = req.body;
  if (!credential) return res.status(400).json({ error: 'No credential provided' });

  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
  if (!GOOGLE_CLIENT_ID) {
    return res.status(500).json({
      error: 'Google OAuth не настроен. Добавьте GOOGLE_CLIENT_ID в backend/.env'
    });
  }

  try {
    // Верифицируем Google токен
    const { OAuth2Client } = require('google-auth-library');
    const client = new OAuth2Client(GOOGLE_CLIENT_ID);

    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, name, picture, sub: googleId } = payload;

    if (!email) return res.status(400).json({ error: 'No email in Google token' });

    const db = getDb();

    // Ищем существующего пользователя по email или google_id
    let user = db.prepare('SELECT * FROM users WHERE email = ? OR google_id = ?')
                 .get(email, googleId);

    if (user) {
      // Обновляем google_id если не было (пользователь ранее был через email)
      if (!user.google_id) {
        db.prepare('UPDATE users SET google_id = ?, avatar_url = ? WHERE id = ?')
          .run(googleId, picture || null, user.id);
      }
    } else {
      // Создаём нового пользователя
      const id = uuidv4();
      db.prepare(
        'INSERT INTO users (id, email, password_hash, name, google_id, avatar_url, language) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(id, email, null, name || email.split('@')[0], googleId, picture || null, 'ru');

      // Дефолтный счёт
      db.prepare(
        'INSERT INTO accounts (id, user_id, name, type, balance, is_default) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(uuidv4(), id, 'Основной счёт', 'bank', 0, 1);

      user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    const { password_hash, ...safeUser } = user;
    res.json({ token, user: safeUser });

  } catch (err) {
    console.error('Google auth error:', err.message);
    res.status(401).json({ error: 'Не удалось подтвердить Google аккаунт: ' + err.message });
  }
});

// ── Получить текущего пользователя ───────────────────────────────
router.get('/me', require('../middleware/auth').authMiddleware, (req, res) => {
  const db = getDb();
  const user = db.prepare(
    'SELECT id, email, name, currency, language, theme FROM users WHERE id = ?'
  ).get(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

module.exports = router;