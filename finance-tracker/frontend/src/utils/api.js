import axios from 'axios';

// ─────────────────────────────────────────────────────────────────
// ВАЖНО: замени строку ниже на свой URL с Render!
// Пример: 'https://fintrack-backend.onrender.com/api'
//
// Либо добавь переменную REACT_APP_API_URL в настройках Vercel
// (Project → Settings → Environment Variables)
// ─────────────────────────────────────────────────────────────────
const PRODUCTION_API = 'https://fintrack-ciz7.onrender.com/api';

const getBase = () => {
  // 1. Переменная окружения (Vercel → Settings → Environment Variables)
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }

  // 2. Локальная разработка — localhost
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return `http://localhost:3001/api`;
  }

  // 3. Локалка по IP (для телефона в одной сети)
  if (window.location.hostname.startsWith('192.168.') || window.location.hostname.startsWith('10.')) {
    return `http://${window.location.hostname}:3001/api`;
  }

  // 4. Продакшн — хардкод на Render (запасной вариант)
  return PRODUCTION_API;
};

const BASE = getBase();

console.log('[API] Base URL:', BASE); // для отладки в F12 → Console

const api = axios.create({ baseURL: BASE });

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('ft_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r.data,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ft_token');
      window.location.href = '/login';
    }
    return Promise.reject(err.response?.data || err);
  }
);

export const authApi = {
  login:      d          => api.post('/auth/login', d),
  register:   d          => api.post('/auth/register', d),
  me:         ()         => api.get('/auth/me'),
  googleAuth: credential => api.post('/auth/google', { credential }),
};

export const txApi = {
  list:    p      => api.get('/transactions', { params: p }),
  create:  d      => api.post('/transactions', d),
  update:  (id, d) => api.put(`/transactions/${id}`, d),
  delete:  id     => api.delete(`/transactions/${id}`),
  summary: p      => api.get('/transactions/analytics/summary', { params: p }),
};

export const finApi = {
  accounts:       ()       => api.get('/accounts'),
  createAccount:  d        => api.post('/accounts', d),
  updateAccount:  (id, d)  => api.put(`/accounts/${id}`, d),
  deleteAccount:  id       => api.delete(`/accounts/${id}`),

  categories:     ()       => api.get('/categories'),
  createCategory: d        => api.post('/categories', d),
  updateCategory: (id, d)  => api.put(`/categories/${id}`, d),
  deleteCategory: id       => api.delete(`/categories/${id}`),

  budgets:        ()       => api.get('/budgets'),
  createBudget:   d        => api.post('/budgets', d),
  updateBudget:   (id, d)  => api.put(`/budgets/${id}`, d),
  deleteBudget:   id       => api.delete(`/budgets/${id}`),

  goals:          ()       => api.get('/goals'),
  createGoal:     d        => api.post('/goals', d),
  updateGoal:     (id, d)  => api.put(`/goals/${id}`, d),
  deleteGoal:     id       => api.delete(`/goals/${id}`),
  depositGoal:    (id, d)  => api.post(`/goals/${id}/deposit`, d),
  withdrawGoal:   (id, d)  => api.post(`/goals/${id}/withdraw`, d),

  subscriptions:  ()       => api.get('/subscriptions'),
  createSub:      d        => api.post('/subscriptions', d),
  updateSub:      (id, d)  => api.put(`/subscriptions/${id}`, d),
  deleteSub:      id       => api.delete(`/subscriptions/${id}`),

  updateSettings: d        => api.put('/settings', d),
  exportCsv:      ()       => `${BASE}/export/csv?token=${localStorage.getItem('ft_token')}`,
};

export default api;