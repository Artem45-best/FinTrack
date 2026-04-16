import React, { useEffect, useState, useMemo } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
  RadialBarChart, RadialBar,
  ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ReferenceLine
} from 'recharts';
import { TrendingUp, TrendingDown, AlertTriangle, Award, Zap, Target, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { txApi } from '../utils/api';
import { formatCurrency } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';
import { useT } from '../hooks/useT';

const COLORS = ['#7C6EFA','#10B981','#EF4444','#F59E0B','#06B6D4','#EC4899','#84CC16','#A855F7','#F97316','#14B8A6'];

// ── Тултип ──────────────────────────────────────────────────────────
const TT = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-strong)', borderRadius:10, padding:'10px 14px', fontSize:12, boxShadow:'var(--shadow-lg)' }}>
      <p style={{ color:'var(--text-secondary)', marginBottom:6, fontWeight:600 }}>{label}</p>
      {payload.map(p => (
        <div key={p.name} style={{ display:'flex', justifyContent:'space-between', gap:16, marginBottom:3 }}>
          <div style={{ display:'flex', alignItems:'center', gap:5 }}>
            <div style={{ width:7, height:7, borderRadius:'50%', background:p.color }} />
            <span style={{ color:'var(--text-secondary)' }}>{p.name}</span>
          </div>
          <span style={{ fontFamily:'DM Mono', fontWeight:600, color:p.color }}>{formatCurrency(p.value, currency)}</span>
        </div>
      ))}
    </div>
  );
};

// ── Инсайт-карточка ─────────────────────────────────────────────────
function InsightCard({ icon: Icon, color, title, value, sub, trend }) {
  return (
    <div style={{ background:'var(--bg-surface)', border:'1px solid var(--border)', borderRadius:16, padding:'16px 18px', display:'flex', alignItems:'center', gap:14 }}>
      <div style={{ width:44, height:44, borderRadius:12, background:color+'20', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
        <Icon size={20} color={color} />
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:11, color:'var(--text-muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:0.8, marginBottom:3 }}>{title}</div>
        <div style={{ fontFamily:'Syne', fontSize:18, fontWeight:800, color:'var(--text-primary)', letterSpacing:-0.5 }}>{value}</div>
        {sub && <div style={{ fontSize:11, color:'var(--text-secondary)', marginTop:2 }}>{sub}</div>}
      </div>
      {trend !== undefined && (
        <div style={{ display:'flex', alignItems:'center', gap:3, fontSize:12, fontWeight:700, color: trend > 0 ? 'var(--green)' : trend < 0 ? 'var(--red)' : 'var(--text-muted)', background: trend > 0 ? 'var(--green-light)' : trend < 0 ? 'var(--red-light)' : 'var(--bg-overlay)', padding:'3px 8px', borderRadius:'var(--radius-full)' }}>
          {trend > 0 ? <ArrowUpRight size={13}/> : trend < 0 ? <ArrowDownRight size={13}/> : <Minus size={13}/>}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
  );
}

// ── Главный компонент ────────────────────────────────────────────────
export default function AnalyticsPage() {
  const { user } = useAuth();
  const T = useT();
  const [period, setPeriod] = useState('month');
  const [summary, setSummary] = useState(null);
  const [allSummary, setAllSummary] = useState(null); // за всё время для сравнения
  const [loading, setLoading] = useState(true);

  const getPeriodDates = (p) => {
    const now = new Date();
    const fmt = d => d.toISOString().substring(0,10);
    const today = fmt(now);
    if (p === 'month') {
      const m = String(now.getMonth()+1).padStart(2,'0');
      return { start:`${now.getFullYear()}-${m}-01`, end:`${now.getFullYear()}-${m}-${new Date(now.getFullYear(),now.getMonth()+1,0).getDate()}` };
    }
    if (p === '3months') { const d=new Date(now); d.setMonth(d.getMonth()-3); return { start:fmt(d), end:today }; }
    if (p === 'year') { return { start:`${now.getFullYear()}-01-01`, end:`${now.getFullYear()}-12-31` }; }
    return { start:null, end:null };
  };

  const load = async () => {
    setLoading(true);
    try {
      const { start, end } = getPeriodDates(period);
      const params = { period: period === 'month' ? '1m' : period === '3months' ? '6m' : '1y' };
      if (start) { params.start_date = start; params.end_date = end; }
      const [s, all] = await Promise.all([
        txApi.summary(params),
        txApi.summary({ period: 'all' }),
      ]);
      setSummary(s);
      setAllSummary(all);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [period]);

  // ── Вычисляемые метрики ──────────────────────────────────────────
  const metrics = useMemo(() => {
    if (!summary) return {};
    const income   = summary.income   || 0;
    const expenses = summary.expenses || 0;
    const savings  = income - expenses;
    const savingsRate = income > 0 ? Math.round(savings / income * 100) : 0;
    const monthly  = summary.monthly  || [];
    const catData  = summary.byCategory || [];

    // Средние по месяцам
    const avgIncome   = monthly.length > 0 ? Math.round(monthly.reduce((s,m)=>s+m.income,0)  / monthly.length) : 0;
    const avgExpenses = monthly.length > 0 ? Math.round(monthly.reduce((s,m)=>s+m.expenses,0) / monthly.length) : 0;

    // Лучший и худший месяц
    const bestMonth  = monthly.reduce((best, m) => m.income > (best?.income||0) ? m : best, null);
    const worstMonth = monthly.reduce((worst, m) => m.expenses > (worst?.expenses||0) ? m : worst, null);

    // Топ категория расходов
    const topCat = catData[0] || null;
    const topCatPct = expenses > 0 && topCat ? Math.round(topCat.total / expenses * 100) : 0;

    // Данные для area chart баланса (нарастающий итог)
    let running = 0;
    const balanceData = monthly.map(m => {
      running += m.income - m.expenses;
      return { month: m.month, balance: running, income: m.income, expenses: m.expenses };
    });

    // Данные для сравнения месяцев (бар)
    const compareData = monthly.map(m => ({
      month: m.month,
      Доходы: m.income,
      Расходы: m.expenses,
      Экономия: Math.max(0, m.income - m.expenses),
    }));

    // Радиальный прогресс нормы сбережений
    const radialData = [{ name: 'Сбережения', value: Math.max(0, Math.min(100, savingsRate)), fill: savingsRate >= 20 ? '#10B981' : savingsRate >= 10 ? '#F59E0B' : '#EF4444' }];

    return { income, expenses, savings, savingsRate, avgIncome, avgExpenses, bestMonth, worstMonth, topCat, topCatPct, balanceData, compareData, catData, monthly, radialData };
  }, [summary]);

  const fmtMonth = v => {
    if (!v) return '';
    try { const [y,m] = v.split('-'); return new Date(y,m-1).toLocaleDateString('ru',{month:'short', year:'2-digit'}); } catch { return v; }
  };
  const fmtK = v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v;

  const PERIODS = [
    ['month', T('analytics_this_month')],
    ['3months', T('analytics_3months')],
    ['year', T('analytics_this_year')],
  ];

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100%' }}>
      <div className="spinner" style={{ width:32, height:32 }} />
    </div>
  );

  const noData = !metrics.monthly?.length;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{T('analytics_title')}</h1>
          <p style={{ fontSize:12, color:'var(--text-secondary)', marginTop:2 }}>Глубокий анализ ваших финансов</p>
        </div>
        <div className="tab-group">
          {PERIODS.map(([v,l]) => (
            <button key={v} className={`tab-btn${period===v?' active':''}`} onClick={()=>setPeriod(v)}>{l}</button>
          ))}
        </div>
      </div>

      <div className="page-content" style={{ display:'flex', flexDirection:'column', gap:16 }}>

        {/* ── СТРОКА 1: Ключевые метрики ── */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }}>
          <InsightCard icon={TrendingUp}   color="var(--green)"  title="Доходы"           value={formatCurrency(metrics.income||0, user?.currency)}   sub={T('analytics_this_month')} />
          <InsightCard icon={TrendingDown} color="var(--red)"    title="Расходы"          value={formatCurrency(metrics.expenses||0, user?.currency)} sub={T('analytics_this_month')} />
          <InsightCard icon={Award}        color="var(--accent)" title="Сбережения"       value={formatCurrency(metrics.savings||0, user?.currency)}  sub="Разница доходов и расходов" />
          <InsightCard icon={Zap}          color={(metrics.savingsRate||0)>=20?'var(--green)':(metrics.savingsRate||0)>=10?'var(--amber)':'var(--red)'}
                       title="Норма сбережений" value={`${metrics.savingsRate||0}%`}
                       sub={(metrics.savingsRate||0)>=20?'🎉 Отлично!':(metrics.savingsRate||0)>=10?'👍 Неплохо':'⚠️ Стоит экономить'} />
        </div>

        {/* ── СТРОКА 2: Нарастающий баланс + Радиальный ── */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 280px', gap:14 }}>
          {/* Area chart нарастающего баланса */}
          <div className="card">
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
              <div>
                <h3 style={{ fontSize:14, fontWeight:700 }}>Динамика баланса</h3>
                <p style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>Нарастающий итог за период</p>
              </div>
            </div>
            {noData ? <div className="empty-state" style={{ height:160 }}><p>{T('analytics_no_data')}</p></div> : (
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={metrics.balanceData} margin={{ top:8, right:8, left:-20, bottom:0 }}>
                  <defs>
                    <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="var(--accent)" stopOpacity={0.35}/>
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false}/>
                  <XAxis dataKey="month" tick={{ fontSize:10, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} tickFormatter={fmtMonth}/>
                  <YAxis tick={{ fontSize:10, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} tickFormatter={fmtK}/>
                  <Tooltip content={<TT currency={user?.currency}/>}/>
                  <ReferenceLine y={0} stroke="var(--border-strong)" strokeDasharray="3 3"/>
                  <Area type="monotone" dataKey="balance" name="Баланс" stroke="var(--accent)" strokeWidth={2.5} fill="url(#balGrad)" dot={{ r:4, fill:'var(--accent)', stroke:'var(--bg-surface)', strokeWidth:2 }}/>
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Радиальный прогресс */}
          <div className="card" style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center' }}>
            <h3 style={{ fontSize:13, fontWeight:700, marginBottom:4 }}>Норма сбережений</h3>
            <p style={{ fontSize:11, color:'var(--text-muted)', marginBottom:12 }}>Цель: 20%+</p>
            <div style={{ position:'relative', width:160, height:160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart cx="50%" cy="50%" innerRadius="65%" outerRadius="90%" startAngle={90} endAngle={-270} data={metrics.radialData||[]}>
                  <RadialBar dataKey="value" cornerRadius={8} background={{ fill:'var(--bg-elevated)' }}
                    fill={(metrics.savingsRate||0)>=20?'var(--green)':(metrics.savingsRate||0)>=10?'var(--amber)':'var(--red)'}/>
                </RadialBarChart>
              </ResponsiveContainer>
              <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
                <div style={{ fontFamily:'Syne', fontSize:28, fontWeight:900, color:'var(--text-primary)' }}>{metrics.savingsRate||0}%</div>
                <div style={{ fontSize:10, color:'var(--text-muted)' }}>сбережений</div>
              </div>
            </div>
            <div style={{ marginTop:12, fontSize:11, color:'var(--text-secondary)' }}>
              {(metrics.savingsRate||0) >= 20 ? '🎉 Отличный результат!' : (metrics.savingsRate||0) >= 10 ? '👍 Хорошо, но есть куда расти' : '⚠️ Постарайтесь сократить расходы'}
            </div>
          </div>
        </div>

        {/* ── СТРОКА 3: Доходы vs Расходы по месяцам ── */}
        <div className="card">
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, flexWrap:'wrap', gap:8 }}>
            <div>
              <h3 style={{ fontSize:14, fontWeight:700 }}>{T('analytics_monthly_trend')}</h3>
              <p style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>
                Средний доход: <span style={{ color:'var(--green)', fontWeight:600 }}>{formatCurrency(metrics.avgIncome||0, user?.currency)}</span>
                {' · '}
                Средний расход: <span style={{ color:'var(--red)', fontWeight:600 }}>{formatCurrency(metrics.avgExpenses||0, user?.currency)}</span>
              </p>
            </div>
          </div>
          {noData ? <div className="empty-state"><p>{T('analytics_no_data')}</p></div> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={metrics.compareData} margin={{ left:-20, bottom:0 }} barGap={4}>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false}/>
                <XAxis dataKey="month" tick={{ fontSize:11, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} tickFormatter={fmtMonth}/>
                <YAxis tick={{ fontSize:11, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} tickFormatter={fmtK}/>
                <Tooltip content={<TT currency={user?.currency}/>}/>
                <Legend wrapperStyle={{ fontSize:12, paddingTop:8 }}/>
                <Bar dataKey="Доходы"  fill="var(--green)" radius={[4,4,0,0]}/>
                <Bar dataKey="Расходы" fill="var(--red)"   radius={[4,4,0,0]}/>
                <Bar dataKey="Экономия" fill="var(--accent)" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* ── СТРОКА 4: Пирог + Топ категорий ── */}
        <div style={{ display:'grid', gridTemplateColumns:'340px 1fr', gap:14 }}>
          {/* Пирог */}
          <div className="card">
            <h3 style={{ fontSize:14, fontWeight:700, marginBottom:4 }}>{T('analytics_breakdown')}</h3>
            <p style={{ fontSize:11, color:'var(--text-muted)', marginBottom:12 }}>Структура расходов</p>
            {(metrics.catData||[]).length === 0
              ? <div className="empty-state"><p>{T('analytics_no_expense')}</p></div>
              : (
                <>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={metrics.catData} cx="50%" cy="50%" outerRadius={85} innerRadius={45} paddingAngle={3} dataKey="total" nameKey="name">
                        {(metrics.catData||[]).map((_,i) => <Cell key={i} fill={metrics.catData[i].color||COLORS[i%COLORS.length]}/>)}
                      </Pie>
                      <Tooltip formatter={v=>formatCurrency(v,user?.currency)} contentStyle={{ background:'var(--bg-elevated)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }}/>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                    {(metrics.catData||[]).slice(0,5).map((d,i)=>(
                      <div key={i} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', fontSize:12 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <div style={{ width:8, height:8, borderRadius:'50%', background:d.color||COLORS[i%COLORS.length], flexShrink:0 }}/>
                          <span style={{ color:'var(--text-secondary)' }}>{d.name||'Прочее'}</span>
                        </div>
                        <span style={{ fontFamily:'DM Mono', fontWeight:600 }}>{formatCurrency(d.total, user?.currency)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )
            }
          </div>

          {/* Горизонтальные бары топ категорий */}
          <div className="card">
            <h3 style={{ fontSize:14, fontWeight:700, marginBottom:4 }}>{T('analytics_top')}</h3>
            <p style={{ fontSize:11, color:'var(--text-muted)', marginBottom:16 }}>Доля в общих расходах</p>
            {(metrics.catData||[]).length === 0
              ? <div className="empty-state"><p>{T('analytics_no_top')}</p></div>
              : (
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  {(metrics.catData||[]).slice(0,7).map((c,i)=>{
                    const pct = metrics.expenses ? Math.round(c.total/metrics.expenses*100) : 0;
                    const color = c.color || COLORS[i%COLORS.length];
                    return (
                      <div key={i}>
                        <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:6 }}>
                          <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                            <div style={{ width:28, height:28, borderRadius:7, background:color+'22', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12 }}>
                              {['🍔','🚗','🎬','🛍️','💊','⚡','📚','✈️'][i]||'💰'}
                            </div>
                            <span style={{ fontWeight:600 }}>{c.name||'Прочее'}</span>
                          </div>
                          <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                            <span style={{ color:'var(--text-muted)', fontSize:11 }}>{pct}%</span>
                            <span style={{ fontFamily:'DM Mono', fontWeight:700, color }}>{formatCurrency(c.total, user?.currency)}</span>
                          </div>
                        </div>
                        <div className="progress-bar" style={{ height:6 }}>
                          <div className="progress-fill" style={{ width:`${pct}%`, background:`linear-gradient(90deg, ${color}, ${color}99)`, boxShadow:`0 0 8px ${color}44` }}/>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            }
          </div>
        </div>

        {/* ── СТРОКА 5: Инсайты ── */}
        <div className="card">
          <h3 style={{ fontSize:14, fontWeight:700, marginBottom:14 }}>💡 Финансовые инсайты</h3>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10 }}>
            {/* Лучший месяц */}
            {metrics.bestMonth && (
              <div style={{ background:'var(--green-light)', border:'1px solid rgba(0,214,143,0.2)', borderRadius:12, padding:'14px 16px' }}>
                <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:8 }}>
                  <Award size={16} color="var(--green)"/>
                  <span style={{ fontSize:12, fontWeight:700, color:'var(--green)' }}>Лучший месяц</span>
                </div>
                <div style={{ fontFamily:'Syne', fontSize:16, fontWeight:800, marginBottom:3 }}>{fmtMonth(metrics.bestMonth.month)}</div>
                <div style={{ fontSize:12, color:'var(--text-secondary)' }}>Доход: <span style={{ color:'var(--green)', fontWeight:600 }}>{formatCurrency(metrics.bestMonth.income, user?.currency)}</span></div>
              </div>
            )}
            {/* Топ расход */}
            {metrics.topCat && (
              <div style={{ background:'var(--red-light)', border:'1px solid rgba(255,77,106,0.2)', borderRadius:12, padding:'14px 16px' }}>
                <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:8 }}>
                  <AlertTriangle size={16} color="var(--red)"/>
                  <span style={{ fontSize:12, fontWeight:700, color:'var(--red)' }}>Главный расход</span>
                </div>
                <div style={{ fontFamily:'Syne', fontSize:16, fontWeight:800, marginBottom:3 }}>{metrics.topCat.name}</div>
                <div style={{ fontSize:12, color:'var(--text-secondary)' }}>{metrics.topCatPct}% от всех расходов</div>
              </div>
            )}
            {/* Прогноз */}
            {metrics.avgExpenses > 0 && (
              <div style={{ background:'var(--accent-light)', border:'1px solid rgba(124,110,250,0.2)', borderRadius:12, padding:'14px 16px' }}>
                <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:8 }}>
                  <Target size={16} color="var(--accent)"/>
                  <span style={{ fontSize:12, fontWeight:700, color:'var(--accent)' }}>Прогноз на год</span>
                </div>
                <div style={{ fontFamily:'Syne', fontSize:16, fontWeight:800, marginBottom:3 }}>{formatCurrency(metrics.avgExpenses*12, user?.currency)}</div>
                <div style={{ fontSize:12, color:'var(--text-secondary)' }}>При текущих расходах</div>
              </div>
            )}
          </div>
        </div>

        {/* ── СТРОКА 6: Линейный тренд доходов ── */}
        {(metrics.monthly||[]).length > 1 && (
          <div className="card">
            <div style={{ marginBottom:14 }}>
              <h3 style={{ fontSize:14, fontWeight:700 }}>Тренд доходов и расходов</h3>
              <p style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>Динамика изменений по месяцам</p>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={metrics.monthly} margin={{ top:8, right:8, left:-20, bottom:0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false}/>
                <XAxis dataKey="month" tick={{ fontSize:10, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} tickFormatter={fmtMonth}/>
                <YAxis tick={{ fontSize:10, fill:'var(--text-muted)' }} tickLine={false} axisLine={false} tickFormatter={fmtK}/>
                <Tooltip content={<TT currency={user?.currency}/>}/>
                <Line type="monotone" dataKey="income"   name="Доходы"  stroke="var(--green)" strokeWidth={2.5} dot={{ r:4, fill:'var(--green)', stroke:'var(--bg-surface)', strokeWidth:2 }} activeDot={{ r:7 }}/>
                <Line type="monotone" dataKey="expenses" name="Расходы" stroke="var(--red)"   strokeWidth={2.5} dot={{ r:4, fill:'var(--red)',   stroke:'var(--bg-surface)', strokeWidth:2 }} activeDot={{ r:7 }}/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </>
  );
}