import React, { useEffect, useState, useCallback } from 'react';
import { Plus, TrendingUp, TrendingDown, Wallet, ArrowUpRight, RefreshCw } from 'lucide-react';
import {
  LineChart, Line, PieChart, Pie, Cell,
  ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useT } from '../hooks/useT';
import { txApi, finApi } from '../utils/api';
import { formatCurrency, formatShortDate } from '../utils/format';
import TransactionModal from '../components/transactions/TransactionModal';
import SubscriptionToast from '../components/common/SubscriptionToast';

// ── Периоды (как было раньше) ─────────────────────────────────────
const PERIODS = [
  { key: '1d',  label: '1 день'    },
  { key: '1w',  label: '1 неделя'  },
  { key: '1m',  label: '1 месяц'   },
  { key: '6m',  label: '6 мес'     },
  { key: '1y',  label: '1 год'     },
  { key: '5y',  label: '5 лет'     },
  { key: 'all', label: 'Всё время' },
];

function periodRange(key) {
  const now = new Date();
  const fmt = d => d.toISOString().substring(0, 10);
  const today = fmt(now);
  if (key === '1d')  return { start: today, end: today };
  if (key === '1w')  { const d = new Date(now); d.setDate(d.getDate() - 7);         return { start: fmt(d), end: today }; }
  if (key === '1m')  { const d = new Date(now); d.setMonth(d.getMonth() - 1);       return { start: fmt(d), end: today }; }
  if (key === '6m')  { const d = new Date(now); d.setMonth(d.getMonth() - 6);       return { start: fmt(d), end: today }; }
  if (key === '1y')  { const d = new Date(now); d.setFullYear(d.getFullYear() - 1); return { start: fmt(d), end: today }; }
  if (key === '5y')  { const d = new Date(now); d.setFullYear(d.getFullYear() - 5); return { start: fmt(d), end: today }; }
  return { start: null, end: null };
}

function formatXLabel(value, periodKey) {
  if (!value) return '';
  try {
    if (periodKey === '1d' || periodKey === '1w' || periodKey === '1m') {
      const [, m, d] = value.split('-');
      return `${d}.${m}`;
    }
    const [y, m] = value.split('-');
    return new Date(parseInt(y), parseInt(m) - 1)
      .toLocaleDateString('ru', { month: 'short', year: '2-digit' });
  } catch { return value; }
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

// ── Тултип ────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label, currency, periodKey }) => {
  if (!active || !payload?.length) return null;
  const hasValues = payload.some(p => p.value > 0);
  if (!hasValues) return null;
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)',
      borderRadius: 10, padding: '10px 14px', fontSize: 12, minWidth: 175,
      boxShadow: 'var(--shadow-lg)',
    }}>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>
        {formatXLabel(label, periodKey)}
      </p>
      {payload.map(p => p.value > 0 && (
        <div key={p.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
            <span style={{ color: 'var(--text-secondary)' }}>{p.name}</span>
          </div>
          <span style={{ fontFamily: 'DM Mono', fontWeight: 600, color: p.color }}>
            {formatCurrency(p.value, currency)}
          </span>
        </div>
      ))}
    </div>
  );
};

// ── Кастомная точка ───────────────────────────────────────────────
const CustomDot = ({ cx, cy, stroke, value }) => {
  if (!value || value === 0 || !cx || !cy) return null;
  return (
    <circle cx={cx} cy={cy} r={5}
      fill={stroke}
      stroke="var(--bg-surface)"
      strokeWidth={2.5}
    />
  );
};


// ── Валюты с флагами ──────────────────────────────────────────────
const CURRENCIES = [
  { code: 'USD', name: 'Доллар США',       flag: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30"><rect width="60" height="30" fill="#B22234"/><rect y="3.33" width="60" height="3.33" fill="#fff"/><rect y="9.99" width="60" height="3.33" fill="#fff"/><rect y="16.65" width="60" height="3.33" fill="#fff"/><rect y="23.31" width="60" height="3.33" fill="#fff"/><rect width="24" height="16.15" fill="#3C3B6E"/></svg> },
  { code: 'EUR', name: 'Евро',             flag: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600"><rect width="900" height="600" fill="#003399"/><polygon points="450.0,132.0 454.7,143.5 467.1,144.4 457.6,152.5 460.6,164.6 450.0,158.0 439.4,164.6 442.4,152.5 432.9,144.4 445.3,143.5" fill="#FFCC00"/><polygon points="525.0,152.1 529.7,163.6 542.1,164.5 532.6,172.6 535.6,184.7 525.0,178.1 514.4,184.7 517.4,172.6 507.9,164.5 520.3,163.6" fill="#FFCC00"/><polygon points="579.9,207.0 584.6,218.5 597.0,219.4 587.5,227.5 590.5,239.6 579.9,233.0 569.3,239.6 572.3,227.5 562.8,219.4 575.2,218.5" fill="#FFCC00"/><polygon points="600.0,282.0 604.7,293.5 617.1,294.4 607.6,302.5 610.6,314.6 600.0,308.0 589.4,314.6 592.4,302.5 582.9,294.4 595.3,293.5" fill="#FFCC00"/><polygon points="579.9,357.0 584.6,368.5 597.0,369.4 587.5,377.5 590.5,389.6 579.9,383.0 569.3,389.6 572.3,377.5 562.8,369.4 575.2,368.5" fill="#FFCC00"/><polygon points="525.0,411.9 529.7,423.4 542.1,424.3 532.6,432.4 535.6,444.5 525.0,437.9 514.4,444.5 517.4,432.4 507.9,424.3 520.3,423.4" fill="#FFCC00"/><polygon points="450.0,432.0 454.7,443.5 467.1,444.4 457.6,452.5 460.6,464.6 450.0,458.0 439.4,464.6 442.4,452.5 432.9,444.4 445.3,443.5" fill="#FFCC00"/><polygon points="375.0,411.9 379.7,423.4 392.1,424.3 382.6,432.4 385.6,444.5 375.0,437.9 364.4,444.5 367.4,432.4 357.9,424.3 370.3,423.4" fill="#FFCC00"/><polygon points="320.1,357.0 324.8,368.5 337.2,369.4 327.7,377.5 330.7,389.6 320.1,383.0 309.5,389.6 312.5,377.5 303.0,369.4 315.4,368.5" fill="#FFCC00"/><polygon points="300.0,282.0 304.7,293.5 317.1,294.4 307.6,302.5 310.6,314.6 300.0,308.0 289.4,314.6 292.4,302.5 282.9,294.4 295.3,293.5" fill="#FFCC00"/><polygon points="320.1,207.0 324.8,218.5 337.2,219.4 327.7,227.5 330.7,239.6 320.1,233.0 309.5,239.6 312.5,227.5 303.0,219.4 315.4,218.5" fill="#FFCC00"/><polygon points="375.0,152.1 379.7,163.6 392.1,164.5 382.6,172.6 385.6,184.7 375.0,178.1 364.4,184.7 367.4,172.6 357.9,164.5 370.3,163.6" fill="#FFCC00"/></svg> },
  { code: 'UAH', name: 'Гривна',           flag: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="3" height="1" fill="#005BBB"/><rect y="1" width="3" height="1" fill="#FFD500"/></svg> },
  { code: 'RUB', name: 'Рубль',            flag: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="3" height=".667" fill="#fff"/><rect y=".667" width="3" height=".667" fill="#0039A6"/><rect y="1.334" width="3" height=".667" fill="#D52B1E"/></svg> },
  { code: 'GBP', name: 'Фунт стерлингов', flag: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30"><rect width="60" height="30" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="4"/><path d="M30,0 V30 M0,15 H60" stroke="#fff" strokeWidth="10"/><path d="M30,0 V30 M0,15 H60" stroke="#C8102E" strokeWidth="6"/></svg> },
  { code: 'PLN', name: 'Злотый',           flag: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="3" height="1" fill="#fff"/><rect y="1" width="3" height="1" fill="#DC143C"/></svg> },
  { code: 'CHF', name: 'Франк',            flag: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#D52B1E"/><rect x="13" y="6" width="6" height="20" fill="#fff"/><rect x="6" y="13" width="20" height="6" fill="#fff"/></svg> },
  { code: 'JPY', name: 'Иена',             flag: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="3" height="2" fill="#fff"/><circle cx="1.5" cy="1" r=".6" fill="#BC002D"/></svg> },
  { code: 'CNY', name: 'Юань',             flag: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="3" height="2" fill="#DE2910"/><g fill="#FFDE00" transform="translate(.5,.35)"><polygon points="0,-.5 .15,.45 -.4,-.17 .4,-.17 -.15,.45" transform="scale(.35) translate(0,-.1)"/></g></svg> },
];

function Flag({ flag, size = 22 }) {
  return (
    <div style={{ width: size * 1.4, height: size, borderRadius: 3, overflow: 'hidden', flexShrink: 0, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {React.cloneElement(flag, { style: { width: '100%', height: '100%', display: 'block' } })}
    </div>
  );
}

// Кэш курсов в sessionStorage на 1 день
function getRatesCache(base) {
  try {
    const raw = sessionStorage.getItem('fx_' + base);
    if (!raw) return null;
    const { ts, rates } = JSON.parse(raw);
    if (Date.now() - ts > 86400000) return null; // старше суток
    return rates;
  } catch { return null; }
}
function setRatesCache(base, rates) {
  try { sessionStorage.setItem('fx_' + base, JSON.stringify({ ts: Date.now(), rates })); } catch {}
}

function useCurrencyRates(base) {
  const [rates, setRates]   = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError]   = React.useState(false);
  const [updatedAt, setUpdatedAt] = React.useState(null);

  const fetchRates = React.useCallback(async (force = false) => {
    if (!base) return;
    setLoading(true);
    setError(false);
    // Сначала проверяем кэш
    if (!force) {
      const cached = getRatesCache(base);
      if (cached) {
        setRates(cached);
        setUpdatedAt(new Date());
        setLoading(false);
        return;
      }
    }
    try {
      // Бесплатный API без ключа
      const res = await fetch(`https://open.er-api.com/v6/latest/${base}`);
      const data = await res.json();
      if (data.result === 'success' && data.rates) {
        setRates(data.rates);
        setRatesCache(base, data.rates);
        setUpdatedAt(new Date());
      } else {
        throw new Error('bad response');
      }
    } catch {
      // Fallback: пробуем второй бесплатный API
      try {
        const res2 = await fetch(`https://api.exchangerate-api.com/v4/latest/${base}`);
        const data2 = await res2.json();
        if (data2.rates) {
          setRates(data2.rates);
          setRatesCache(base, data2.rates);
          setUpdatedAt(new Date());
        } else throw new Error();
      } catch {
        setError(true);
      }
    } finally {
      setLoading(false);
    }
  }, [base]);

  React.useEffect(() => { fetchRates(); }, [fetchRates]);
  return { rates, loading, error, updatedAt, refetch: () => fetchRates(true) };
}

// ── Виджет курсов валют ───────────────────────────────────────────
function CurrencyWidget({ baseCurrency }) {
  const base = baseCurrency || 'USD';
  const { rates, loading, error, updatedAt, refetch } = useCurrencyRates(base);

  const shown = CURRENCIES.filter(c => c.code !== base);



  // rates[X] = сколько X за 1 базовой. Нам нужно обратное: сколько базовой за 1 X
  const getRate = (code) => {
    const r = rates?.[code];
    if (!r) return null;
    return 1 / r; // инвертируем: UAH/USD → сколько UAH за 1 USD
  };

  const fmtRate = (val) => {
    if (!val) return '—';
    if (val >= 100) return val.toLocaleString('ru', { maximumFractionDigits: 0 });
    if (val >= 10)  return val.toLocaleString('ru', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (val >= 1)   return val.toLocaleString('ru', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    return val.toLocaleString('ru', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
  };

  const baseInfo = CURRENCIES.find(c => c.code === base) || { name: base };

  return (
    <div className="card">
      {/* Шапка */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700 }}>Курсы валют</h3>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'var(--accent-light)', color: 'var(--accent)', padding: '3px 8px', borderRadius: 'var(--radius-full)', fontWeight: 600, fontSize: 11 }}>
            <Flag flag={baseInfo.flag || <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="3" height="2" fill="#888"/></svg>} size={13} />
            {base}
          </span>
          {/* Подсказка */}

        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {updatedAt && !loading && (
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
              обновлено {updatedAt.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button onClick={refetch} className="btn btn-ghost btn-icon btn-sm" title="Обновить">
            <RefreshCw size={13} style={{ animation: loading ? 'spin 0.7s linear infinite' : 'none' }} />
          </button>
        </div>
      </div>

      {error ? (
        <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: 12 }}>
          <div style={{ marginBottom: 10 }}>⚠️ Не удалось загрузить курсы валют</div>
          <button className="btn btn-secondary btn-sm" onClick={refetch}>Повторить</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          {shown.map(cur => {
            const rate = getRate(cur.code);
            return (
              <div key={cur.code} style={{
                background: 'var(--bg-elevated)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                border: '1px solid var(--border)',
                transition: 'border-color 0.15s, transform 0.15s',
                cursor: 'default',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; }}
              >
                {/* Флаг */}
                <div style={{ flexShrink: 0 }}>
                  <Flag flag={cur.flag} size={26} />
                </div>

                {/* Инфо */}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2, fontWeight: 500 }}>
                    {cur.name}
                  </div>
                  {loading ? (
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <div style={{ height: 13, width: 50, background: 'var(--bg-overlay)', borderRadius: 4, animation: 'pulse-bg 1.2s ease-in-out infinite' }} />
                      <span style={{ color: 'var(--border-strong)' }}>/</span>
                      <div style={{ height: 13, width: 50, background: 'var(--bg-overlay)', borderRadius: 4, animation: 'pulse-bg 1.2s ease-in-out infinite', animationDelay: '0.2s' }} />
                    </div>
                  ) : (
                    <div style={{ fontFamily: 'DM Mono', fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {fmtRate(rate)}
                    </div>
                  )}
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>{cur.code}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Главный компонент ─────────────────────────────────────────────
export default function Dashboard() {
  const { user }  = useAuth();
  const T         = useT();
  const [period, setPeriod]       = useState('6m');
  const [summary, setSummary]     = useState(null);
  const [recentTx, setRecentTx]   = useState([]);
  const [accounts, setAccounts]   = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading]     = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { start, end } = periodRange(period);
      const params = { period };
      if (start) { params.start_date = start; params.end_date = end; }

      const [s, tx, accs] = await Promise.all([
        txApi.summary(params),
        txApi.list({ limit: 7 }),
        finApi.accounts(),
      ]);
      setSummary(s);
      setRecentTx(tx.transactions);
      setAccounts(accs);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { load(); }, [load]);

  const totalBalance = summary?.balance ?? accounts.reduce((s, a) => s + (a.balance || 0), 0);
  const savings      = (summary?.income || 0) - (summary?.expenses || 0);
  const chartData    = summary?.monthly || [];
  const pieData      = (summary?.byCategory || []).slice(0, 6);
  const periodLabel  = PERIODS.find(p => p.key === period)?.label;
  const hasData      = chartData.some(p => p.income > 0 || p.expenses > 0);

  return (
    <>
      <div className="page-header">
        <div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {greeting()}, {user?.name?.split(' ')[0]} 👋
          </p>
          <h1 className="page-title">{T('nav_dashboard')}</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={15} /> {T('dash_add_transaction')}
        </button>
      </div>

      <div className="page-content" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── Карточки ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }} className="stat-cards-grid">
          <div className="stat-card" style={{ borderLeft: '3px solid var(--accent)' }}>
            <div className="stat-label">
              <Wallet size={12} style={{ display: 'inline', marginRight: 4 }} />
              {T('dash_total_balance')}
            </div>
            <div className="stat-value" style={{ fontSize: 20 }}>{formatCurrency(totalBalance, user?.currency)}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{accounts.length} {T('dash_accounts')}</div>
          </div>
          <div className="stat-card" style={{ borderLeft: '3px solid var(--green)' }}>
            <div className="stat-label">
              <TrendingUp size={12} style={{ display: 'inline', marginRight: 4 }} />
              {T('dash_income')}
            </div>
            <div className="stat-value" style={{ fontSize: 20, color: 'var(--green)' }}>{formatCurrency(summary?.income || 0, user?.currency)}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{periodLabel}</div>
          </div>
          <div className="stat-card" style={{ borderLeft: '3px solid var(--red)' }}>
            <div className="stat-label">
              <TrendingDown size={12} style={{ display: 'inline', marginRight: 4 }} />
              {T('dash_expenses')}
            </div>
            <div className="stat-value" style={{ fontSize: 20, color: 'var(--red)' }}>{formatCurrency(summary?.expenses || 0, user?.currency)}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{periodLabel}</div>
          </div>
          <div className="stat-card" style={{ borderLeft: `3px solid ${savings >= 0 ? 'var(--accent)' : 'var(--amber)'}` }}>
            <div className="stat-label">{T('dash_net_savings')}</div>
            <div className="stat-value" style={{ fontSize: 20, color: savings >= 0 ? 'var(--accent)' : 'var(--amber)' }}>{formatCurrency(savings, user?.currency)}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{periodLabel}</div>
          </div>
        </div>

        {/* ── График ── */}
        <div className="card">
          {/* Шапка */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700 }}>Обзор доходов и расходов</h3>
              {/* Легенда */}
              <div style={{ display: 'flex', gap: 14 }}>
                {[
                  { color: 'var(--green)', label: 'Доходы' },
                  { color: 'var(--red)',   label: 'Расходы' },
                ].map(({ color, label }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                    <svg width="26" height="12" style={{ overflow: 'visible' }}>
                      <line x1="0" y1="6" x2="14" y2="6" stroke={color} strokeWidth="2.5" />
                      <circle cx="20" cy="6" r="5" fill={color} stroke="var(--bg-surface)" strokeWidth="2.5" />
                    </svg>
                    {label}
                  </div>
                ))}
              </div>
            </div>

            {/* Переключатель периода */}
            <div style={{ display: 'flex', gap: 3 }}>
              {PERIODS.map(p => (
                <button key={p.key} onClick={() => setPeriod(p.key)} style={{
                  padding: '5px 12px',
                  borderRadius: 'var(--radius-full)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 500,
                  fontFamily: 'DM Sans, sans-serif',
                  background: period === p.key ? 'var(--accent)' : 'var(--bg-elevated)',
                  color:      period === p.key ? 'white'         : 'var(--text-secondary)',
                  transition: 'all 0.15s',
                  boxShadow:  period === p.key ? '0 2px 8px var(--accent-glow)' : 'none',
                }}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Сам график */}
          {loading ? (
            <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="spinner" style={{ width: 28, height: 28 }} />
            </div>
          ) : !hasData ? (
            <div style={{ height: 260, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 13 }}>
              <TrendingUp size={36} style={{ opacity: 0.2 }} />
              <span>Нет данных за выбранный период</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart
                data={chartData}
                margin={{ top: 12, right: 20, left: -10, bottom: 0 }}
              >
                {/* Сетка только горизонтальная */}
                <CartesianGrid
                  strokeDasharray="5 5"
                  stroke="var(--border)"
                  vertical={false}
                />

                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)', fontFamily: 'DM Sans' }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickMargin={10}
                  tickFormatter={v => formatXLabel(v, period)}
                />

                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)', fontFamily: 'DM Sans' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
                  width={45}
                />

                <Tooltip
                  content={<ChartTooltip currency={user?.currency} periodKey={period} />}
                  cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1, strokeDasharray: '4 4' }}
                />

                <ReferenceLine y={0} stroke="var(--border-strong)" />

                {/* Зелёная линия — Доходы */}
                <Line
                  type="linear"
                  dataKey="income"
                  name="Доходы"
                  stroke="var(--green)"
                  strokeWidth={2.5}
                  dot={<CustomDot />}
                  activeDot={{ r: 8, fill: 'var(--green)', stroke: 'var(--bg-surface)', strokeWidth: 3 }}
                  connectNulls={false}
                />

                {/* Красная линия — Расходы */}
                <Line
                  type="linear"
                  dataKey="expenses"
                  name="Расходы"
                  stroke="var(--red)"
                  strokeWidth={2.5}
                  dot={<CustomDot />}
                  activeDot={{ r: 8, fill: 'var(--red)', stroke: 'var(--bg-surface)', strokeWidth: 3 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* ── Нижний ряд ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16 }} className="dashboard-bottom">

          {/* Последние транзакции */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700 }}>{T('dash_recent')}</h3>
              <a href="/app/transactions" style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 3 }}>
                {T('dash_view_all')} <ArrowUpRight size={12} />
              </a>
            </div>
            {recentTx.length === 0
              ? <div className="empty-state"><p className="empty-state-title">{T('dash_no_transactions')}</p></div>
              : recentTx.map(tx => (
                <div key={tx.id} className="tx-item">
                  <div className="tx-icon" style={{ background: (tx.category_color || '#6C63FF') + '22', color: tx.category_color || 'var(--text-muted)' }}>
                    {tx.type === 'income' ? '↑' : tx.type === 'transfer' ? '⇄' : '↓'}
                  </div>
                  <div className="tx-info">
                    <div className="tx-name">{tx.note || tx.category_name || 'Транзакция'}</div>
                    <div className="tx-meta">
                      {tx.category_name && <span>{tx.category_name} · </span>}
                      {formatShortDate(tx.date)}
                    </div>
                  </div>
                  <div className={`tx-amount ${tx.type === 'income' ? 'amount-positive' : tx.type === 'expense' ? 'amount-negative' : ''}`}>
                    {tx.type === 'income' ? '+' : tx.type === 'expense' ? '−' : ''}
                    {formatCurrency(tx.amount, user?.currency)}
                  </div>
                </div>
              ))
            }
          </div>

          {/* Пирог */}
          <div className="card">
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>{T('dash_spending_category')}</h3>
            {pieData.length === 0
              ? <div className="empty-state" style={{ padding: 24 }}><p>{T('dash_no_expense_data')}</p></div>
              : <>
                  <ResponsiveContainer width="100%" height={130}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={36} outerRadius={58} paddingAngle={3} dataKey="total">
                        {pieData.map((c, i) => <Cell key={i} fill={c.color || '#7C6EFA'} />)}
                      </Pie>
                      <Tooltip
                        formatter={v => formatCurrency(v, user?.currency)}
                        contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {pieData.slice(0, 5).map((d, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: d.color || '#7C6EFA', flexShrink: 0 }} />
                          <span style={{ color: 'var(--text-secondary)' }}>{d.name || 'Прочее'}</span>
                        </div>
                        <span style={{ fontFamily: 'DM Mono', fontWeight: 500 }}>{formatCurrency(d.total, user?.currency)}</span>
                      </div>
                    ))}
                  </div>
                </>
            }
          </div>
        </div>
      </div>

        {/* ── Курсы валют ── */}
        <CurrencyWidget baseCurrency={user?.currency} />

      {showModal && <TransactionModal onClose={() => setShowModal(false)} onSaved={load} />}
      <SubscriptionToast />
    </>
  );
}