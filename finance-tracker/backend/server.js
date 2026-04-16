const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*' }));
app.use(express.json());

require('./db/database').getDb();

// Запускаем планировщик подписок
require('./subscriptionScheduler').startScheduler();

app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api', require('./routes/finance'));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

const adminPath = require('path').join(__dirname, '..', 'admin.html');
app.get('/admin', (req, res) => res.sendFile(adminPath));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 FinTrack API: http://localhost:${PORT}`);
  console.log(`📱 С телефона:   http://192.168.0.104:${PORT}`);
});

module.exports = app;