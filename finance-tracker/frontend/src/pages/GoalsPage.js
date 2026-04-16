import React, { useEffect, useState } from 'react';
import {
  Plus, Trash2, Pencil, Target, Calendar,
  ArrowDownCircle, ArrowUpCircle, TrendingUp, Award, Zap, Clock
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  CartesianGrid, Cell, RadialBarChart, RadialBar, PieChart, Pie,
} from 'recharts';
import { finApi } from '../utils/api';
import { useT } from '../hooks/useT';
import { formatCurrency, formatDate, daysUntil } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';
import CalcInput from '../components/common/CalcInput';

const COLORS = ['#7C6EFA','#10B981','#EF4444','#F59E0B','#06B6D4','#EC4899','#A855F7','#84CC16'];

function ChartTip({ active, payload, label, currency, suffix }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-strong)', borderRadius:10, padding:'8px 12px', fontSize:12, boxShadow:'var(--shadow-lg)' }}>
      {label && <p style={{ color:'var(--text-muted)', marginBottom:5, fontWeight:600 }}>{label}</p>}
      {payload.map((p,i) => (
        <div key={i} style={{ display:'flex', gap:12, alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:5 }}>
            <div style={{ width:8, height:8, borderRadius:'50%', background:p.fill||p.color }} />
            <span style={{ color:'var(--text-secondary)' }}>{p.name}</span>
          </div>
          <span style={{ fontFamily:'DM Mono', fontWeight:700, color:p.fill||p.color }}>
            {currency ? formatCurrency(p.value, currency) : `${p.value}${suffix||''}`}
          </span>
        </div>
      ))}
    </div>
  );
}

function GoalsAnalytics({ goals, currency }) {
  if (!goals.length) return null;

  const progressData = goals.map((g,i) => ({
    name: g.name.length>14 ? g.name.slice(0,14)+'…' : g.name,
    fullName: g.name,
    progress: g.target_amount>0 ? Math.round(g.current_amount/g.target_amount*100) : 0,
    saved: g.current_amount,
    target: g.target_amount,
    color: COLORS[i%COLORS.length],
  }));

  const radialData = goals
    .map((g,i) => ({
      name: g.name.length>12 ? g.name.slice(0,12)+'…' : g.name,
      value: g.target_amount>0 ? Math.round(g.current_amount/g.target_amount*100) : 0,
      fill: COLORS[i%COLORS.length],
    }))
    .sort((a,b) => b.value-a.value).slice(0,4);

  const deadlineData = goals
    .filter(g => g.deadline && g.current_amount < g.target_amount)
    .map((g,i) => {
      const days = daysUntil(g.deadline);
      return {
        name: g.name.length>12 ? g.name.slice(0,12)+'…' : g.name,
        daysLeft: days!==null ? Math.max(0,days) : 0,
        color: days!==null && days<30 ? 'var(--red)' : days<90 ? 'var(--amber)' : COLORS[i%COLORS.length],
      };
    })
    .sort((a,b)=>a.daysLeft-b.daysLeft).slice(0,5);

  const savingsData = goals.map((g,i) => ({
    name: g.name.length>10 ? g.name.slice(0,10)+'…' : g.name,
    накоплено: g.current_amount,
    цель: g.target_amount,
    color: COLORS[i%COLORS.length],
  }));

  const totalSaved  = goals.reduce((s,g)=>s+g.current_amount,0);
  const totalTarget = goals.reduce((s,g)=>s+g.target_amount,0);
  const overallPct  = totalTarget>0 ? Math.round(totalSaved/totalTarget*100) : 0;
  const completed   = goals.filter(g=>g.current_amount>=g.target_amount).length;
  const mostProgress = [...goals].sort((a,b)=>(b.current_amount/b.target_amount)-(a.current_amount/a.target_amount))[0];
  const soonest = goals.filter(g=>g.deadline).sort((a,b)=>new Date(a.deadline)-new Date(b.deadline))[0];

  return (
    <div style={{ marginTop:24 }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
        <div style={{ width:4, height:20, background:'var(--accent)', borderRadius:2 }} />
        <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:16, fontWeight:800, letterSpacing:'-0.3px' }}>Аналитика целей</h2>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }}>
        {[
          { icon:<TrendingUp size={18} color="var(--accent)"/>, bg:'var(--accent-light)', label:'Общий прогресс', value:`${overallPct}%`, sub:`${formatCurrency(totalSaved,currency)} из ${formatCurrency(totalTarget,currency)}`, color:'var(--accent)' },
          { icon:<Award size={18} color="var(--green)"/>, bg:'var(--green-light)', label:'Выполнено', value:`${completed} / ${goals.length}`, sub:completed>0?'🎉 Молодец!':'Продолжай!', color:'var(--green)' },
          { icon:<Zap size={18} color="var(--amber)"/>, bg:'var(--amber-light)', label:'Лидер прогресса', value:mostProgress?`${Math.round(mostProgress.current_amount/mostProgress.target_amount*100)}%`:'—', sub:mostProgress?.name||'—', color:'var(--amber)' },
          { icon:<Clock size={18} color="var(--blue)"/>, bg:'var(--blue-light)', label:'Ближайший дедлайн', value:soonest?`${Math.max(0,daysUntil(soonest.deadline)??0)} дн.`:'Нет', sub:soonest?.name||'Без срока', color:'var(--blue)' },
        ].map((m,i)=>(
          <div key={i} className="card" style={{ padding:'14px 16px' }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
              <div style={{ width:34, height:34, borderRadius:9, background:m.bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>{m.icon}</div>
              <span style={{ fontSize:11, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.5px', fontWeight:600 }}>{m.label}</span>
            </div>
            <div style={{ fontSize:22, fontFamily:'Syne,sans-serif', fontWeight:800, color:m.color, letterSpacing:'-0.5px', marginBottom:3 }}>{m.value}</div>
            <div style={{ fontSize:11, color:'var(--text-muted)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{m.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        <div className="card">
          <div style={{ fontSize:13, fontWeight:700, marginBottom:16 }}>📊 Прогресс по целям</div>
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {progressData.map((d,i)=>(
              <div key={i}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5, fontSize:12 }}>
                  <span style={{ color:'var(--text-secondary)', fontWeight:500 }} title={d.fullName}>{d.name}</span>
                  <span style={{ fontFamily:'DM Mono', fontWeight:700, color:d.color }}>{d.progress}%</span>
                </div>
                <div style={{ height:8, background:'var(--bg-overlay)', borderRadius:'var(--radius-full)', overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${d.progress}%`, background:`linear-gradient(90deg,${d.color},${d.color}AA)`, borderRadius:'var(--radius-full)', transition:'width 0.8s cubic-bezier(0.4,0,0.2,1)', boxShadow:`0 0 8px ${d.color}55` }} />
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', marginTop:3, fontSize:10, color:'var(--text-muted)' }}>
                  <span>{formatCurrency(d.saved,currency)}</span>
                  <span>{formatCurrency(d.target,currency)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize:13, fontWeight:700, marginBottom:8 }}>🎯 Выполнение (радар)</div>
          {radialData.length>0 ? (
            <>
              <ResponsiveContainer width="100%" height={170}>
                <RadialBarChart cx="50%" cy="55%" innerRadius="25%" outerRadius="90%" barSize={14} data={radialData} startAngle={90} endAngle={-270}>
                  <RadialBar minAngle={5} background={{ fill:'var(--bg-overlay)' }} dataKey="value" label={false}>
                    {radialData.map((e,i)=><Cell key={i} fill={e.fill}/>)}
                  </RadialBar>
                  <Tooltip content={<ChartTip suffix="%"/>}/>
                </RadialBarChart>
              </ResponsiveContainer>
              <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                {radialData.map((d,i)=>(
                  <div key={i} style={{ display:'flex', alignItems:'center', gap:7, fontSize:11 }}>
                    <div style={{ width:8, height:8, borderRadius:'50%', background:d.fill, flexShrink:0 }}/>
                    <span style={{ color:'var(--text-secondary)', flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{d.name}</span>
                    <span style={{ fontFamily:'DM Mono', fontWeight:700, color:d.fill }}>{d.value}%</span>
                  </div>
                ))}
              </div>
            </>
          ) : <div style={{ color:'var(--text-muted)', fontSize:12, textAlign:'center', padding:20 }}>Нет данных</div>}
        </div>

        <div className="card">
          <div style={{ fontSize:13, fontWeight:700, marginBottom:14 }}>💰 Накоплено vs Цель</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={savingsData} margin={{ top:0, right:4, left:0, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false}/>
              <XAxis dataKey="name" tick={{ fontSize:10, fill:'var(--text-muted)' }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fontSize:10, fill:'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={v=>v>=1000?`${(v/1000).toFixed(0)}k`:v}/>
              <Tooltip content={<ChartTip currency={currency}/>}/>
              <Bar dataKey="накоплено" name="Накоплено" radius={[4,4,0,0]} maxBarSize={36}>
                {savingsData.map((d,i)=><Cell key={i} fill={d.color} fillOpacity={0.9}/>)}
              </Bar>
              <Bar dataKey="цель" name="Цель" radius={[4,4,0,0]} maxBarSize={36} fill="var(--bg-overlay)"/>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {deadlineData.length>0 ? (
          <div className="card">
            <div style={{ fontSize:13, fontWeight:700, marginBottom:14 }}>⏳ Дней до дедлайна</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={deadlineData} layout="vertical" margin={{ top:0, right:40, left:0, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false}/>
                <XAxis type="number" tick={{ fontSize:10, fill:'var(--text-muted)' }} axisLine={false} tickLine={false}/>
                <YAxis type="category" dataKey="name" tick={{ fontSize:10, fill:'var(--text-muted)' }} axisLine={false} tickLine={false} width={70}/>
                <Tooltip content={<ChartTip suffix=" дн."/>}/>
                <Bar dataKey="daysLeft" name="Дней осталось" radius={[0,4,4,0]} maxBarSize={20}>
                  {deadlineData.map((d,i)=><Cell key={i} fill={d.color}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div style={{ fontSize:10, color:'var(--text-muted)', textAlign:'center', marginTop:4 }}>
              🔴 — срочно (&lt;30 дн.) · 🟡 — скоро (&lt;90 дн.)
            </div>
          </div>
        ) : (
          <div className="card">
            <div style={{ fontSize:13, fontWeight:700, marginBottom:8 }}>🥧 Доля каждой цели</div>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={progressData} cx="50%" cy="50%" outerRadius={70} dataKey="target" nameKey="name" paddingAngle={3}>
                  {progressData.map((d,i)=><Cell key={i} fill={d.color}/>)}
                </Pie>
                <Tooltip content={<ChartTip currency={currency}/>}/>
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display:'flex', flexWrap:'wrap', gap:'4px 12px', justifyContent:'center' }}>
              {progressData.map((d,i)=>(
                <div key={i} style={{ display:'flex', alignItems:'center', gap:5, fontSize:10 }}>
                  <div style={{ width:7, height:7, borderRadius:'50%', background:d.color }}/>
                  <span style={{ color:'var(--text-muted)' }}>{d.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function GoalModal({ goal, onClose, onSaved }) {
  const T = useT();
  const [form, setForm] = useState({
    name:goal?.name||'', target_amount:goal?.target_amount||'',
    current_amount:goal?.current_amount||0, deadline:goal?.deadline||'',
    icon:goal?.icon||'target', color:goal?.color||'#7C6EFA', notes:goal?.notes||''
  });
  const [loading,setLoading]=useState(false);
  const set=k=>e=>setForm(f=>({...f,[k]:e.target.value}));

  const handleSubmit=async e=>{
    e.preventDefault(); setLoading(true);
    try {
      const payload={...form,target_amount:parseFloat(form.target_amount),current_amount:parseFloat(form.current_amount)};
      if(goal) await finApi.updateGoal(goal.id,payload); else await finApi.createGoal(payload);
      toast.success(goal?T('goals_updated'):T('goals_created')); onSaved(); onClose();
    } catch { toast.error(T('goals_fail')); } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal" style={{ maxWidth:520 }}>
        <div className="modal-header">
          <h3 className="modal-title">{goal?T('goals_edit'):T('goals_create')}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div className="form-group">
            <label className="form-label">{T('goals_name')}</label>
            <input className="form-input" placeholder={T('goals_name_placeholder')} value={form.name} onChange={set('name')} required/>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">{T('goals_target')}</label>
              <CalcInput value={form.target_amount} onChange={val=>setForm(f=>({...f,target_amount:val}))} placeholder="150000 или 100*1500"/>
            </div>
            <div className="form-group">
              <label className="form-label">{T('goals_current')}</label>
              <CalcInput value={form.current_amount} onChange={val=>setForm(f=>({...f,current_amount:val}))} placeholder="0"/>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">{T('goals_deadline')}</label>
            <input className="form-input" type="date" value={form.deadline} onChange={set('deadline')}/>
          </div>
          <div className="form-group">
            <label className="form-label">{T('goals_color')}</label>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              {COLORS.map(c=>(
                <button key={c} type="button" onClick={()=>setForm(f=>({...f,color:c}))}
                  style={{ width:26, height:26, borderRadius:'50%', background:c, border:form.color===c?'3px solid var(--text-primary)':'2px solid transparent', cursor:'pointer', boxShadow:form.color===c?`0 0 0 2px var(--bg-surface),0 0 0 4px ${c}`:'none' }}/>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">{T('goals_notes')}</label>
            <input className="form-input" placeholder={T('goals_notes_placeholder')} value={form.notes} onChange={set('notes')}/>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>{T('modal_cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading?<span className="spinner" style={{ width:14,height:14 }}/>:goal?T('goals_save'):T('goals_create_btn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DepositModal({ goal, accounts, mode, onClose, onSaved }) {
  const T=useT(); const {user}=useAuth(); const isDeposit=mode==='deposit';
  const [amount,setAmount]=useState('');
  const [accountId,setAccountId]=useState(accounts[0]?.id||'');
  const [loading,setLoading]=useState(false);
  const selectedAccount=accounts.find(a=>a.id===accountId);
  const remaining=goal.target_amount-goal.current_amount;

  const handleSubmit=async e=>{
    e.preventDefault();
    const sum=parseFloat(amount);
    if(!sum||sum<=0) return toast.error('Введите сумму');
    if(isDeposit&&sum>(selectedAccount?.balance||0)) return toast.error('Недостаточно средств');
    if(!isDeposit&&sum>goal.current_amount) return toast.error('Нельзя снять больше накопленного');
    setLoading(true);
    try {
      if(isDeposit) await finApi.depositGoal(goal.id,{amount:sum,account_id:accountId});
      else await finApi.withdrawGoal(goal.id,{amount:sum,account_id:accountId});
      toast.success(isDeposit?'Пополнено!':'Снято');
      onSaved(); onClose();
    } catch(e){toast.error(e?.response?.data?.error||'Ошибка');} finally{setLoading(false);}
  };

  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal" style={{ maxWidth:420 }}>
        <div className="modal-header">
          <h3 className="modal-title">{isDeposit?'💰 Пополнить цель':'↩️ Снять средства'}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div style={{ background:'var(--bg-elevated)', borderRadius:10, padding:'10px 14px', fontSize:12 }}>
            <div style={{ color:'var(--text-muted)', marginBottom:2 }}>Цель: {goal.name}</div>
            {isDeposit?<div>Осталось: <strong>{formatCurrency(Math.max(0,remaining),user?.currency)}</strong></div>
                      :<div>Накоплено: <strong>{formatCurrency(goal.current_amount,user?.currency)}</strong></div>}
          </div>
          <div className="form-group">
            <label className="form-label">Сумма</label>
            <CalcInput value={amount} onChange={val=>setAmount(val)} placeholder="0.00 или 500*2"/>
          </div>
          <div className="form-group">
            <label className="form-label">Счёт</label>
            <select className="form-select" value={accountId} onChange={e=>setAccountId(e.target.value)}>
              {accounts.map(a=><option key={a.id} value={a.id}>{a.name} — {formatCurrency(a.balance,user?.currency)}</option>)}
            </select>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Отмена</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading?<span className="spinner" style={{ width:14,height:14 }}/>:isDeposit?'💰 Пополнить':'↩️ Вернуть'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function GoalsPage() {
  const T=useT(); const {user}=useAuth();
  const [goals,setGoals]=useState([]);
  const [accounts,setAccounts]=useState([]);
  const [showModal,setShowModal]=useState(false);
  const [editGoal,setEditGoal]=useState(null);
  const [depositModal,setDepositModal]=useState(null);

  const load=async()=>{
    const [g,a]=await Promise.all([finApi.goals(),finApi.accounts()]);
    setGoals(g); setAccounts(a);
  };
  useEffect(()=>{load();},[]);

  const handleDelete=async id=>{
    if(!window.confirm(T('goals_delete_confirm'))) return;
    await finApi.deleteGoal(id); toast.success(T('goals_deleted')); load();
  };

  const totalTarget=goals.reduce((s,g)=>s+g.target_amount,0);
  const totalSaved=goals.reduce((s,g)=>s+g.current_amount,0);
  const completed=goals.filter(g=>g.current_amount>=g.target_amount).length;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{T('goals_title')}</h1>
        <button className="btn btn-primary" onClick={()=>{setEditGoal(null);setShowModal(true);}}>
          <Plus size={15}/> {T('goals_new')}
        </button>
      </div>
      <div className="page-content">
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }}>
          <div className="stat-card"><div className="stat-label">{T('goals_active')}</div><div className="stat-value" style={{ fontSize:26 }}>{goals.length}</div></div>
          <div className="stat-card"><div className="stat-label">{T('goals_total_saved')}</div><div className="stat-value" style={{ fontSize:22,color:'var(--green)' }}>{formatCurrency(totalSaved,user?.currency)}</div></div>
          <div className="stat-card"><div className="stat-label">{T('goals_total_target')}</div><div className="stat-value" style={{ fontSize:22,color:'var(--accent)' }}>{formatCurrency(totalTarget,user?.currency)}</div></div>
          <div className="stat-card"><div className="stat-label">Выполнено</div><div className="stat-value" style={{ fontSize:26,color:'var(--green)' }}>{completed}</div></div>
        </div>

        {goals.length===0 ? (
          <div className="card"><div className="empty-state">
            <div className="empty-state-icon"><Target size={36}/></div>
            <p className="empty-state-title">{T('goals_no_goals')}</p>
            <p className="empty-state-text">{T('goals_no_goals_desc')}</p>
            <button className="btn btn-primary" style={{ marginTop:12 }} onClick={()=>setShowModal(true)}>{T('goals_create_first')}</button>
          </div></div>
        ) : (
          <>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:14 }}>
              {goals.map(g=>{
                const pct=g.target_amount>0?Math.min(100,Math.round(g.current_amount/g.target_amount*100)):0;
                const days=daysUntil(g.deadline);
                const remaining=g.target_amount-g.current_amount;
                const monthsLeft=days?Math.max(1,Math.ceil(days/30)):null;
                const monthlyNeeded=monthsLeft&&remaining>0?remaining/monthsLeft:null;
                const isDone=g.current_amount>=g.target_amount;
                return (
                  <div key={g.id} className="goal-card" style={{ position:'relative', overflow:'hidden' }}>
                    {isDone&&<div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:'var(--green)' }}/>}
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        <div style={{ width:44,height:44,borderRadius:12,background:g.color+'22',display:'flex',alignItems:'center',justifyContent:'center' }}>
                          <Target size={22} color={g.color}/>
                        </div>
                        <div>
                          <div style={{ fontWeight:700,fontSize:15,display:'flex',alignItems:'center',gap:6 }}>
                            {g.name}
                            {isDone&&<span style={{ fontSize:12,background:'var(--green-light)',color:'var(--green)',padding:'1px 7px',borderRadius:'var(--radius-full)',fontWeight:600 }}>✓ Готово</span>}
                          </div>
                          {g.deadline&&(
                            <div style={{ fontSize:11,color:days<30?'var(--red)':'var(--text-muted)',display:'flex',alignItems:'center',gap:3,marginTop:2 }}>
                              <Calendar size={10}/>
                              {days!==null?(days>0?`${days} ${T('goals_days_left')}`:T('goals_overdue')):formatDate(g.deadline)}
                            </div>
                          )}
                        </div>
                      </div>
                      <div style={{ display:'flex', gap:4 }}>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>{setEditGoal(g);setShowModal(true);}}><Pencil size={12}/></button>
                        <button className="btn btn-danger btn-icon btn-sm" onClick={()=>handleDelete(g.id)}><Trash2 size={12}/></button>
                      </div>
                    </div>
                    <div style={{ marginBottom:14 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:8, fontWeight:600 }}>
                        <span style={{ color:g.color }}>{formatCurrency(g.current_amount,user?.currency)}</span>
                        <span style={{ color:'var(--text-muted)' }}>{formatCurrency(g.target_amount,user?.currency)}</span>
                      </div>
                      <div className="progress-bar" style={{ height:10 }}>
                        <div className="progress-fill" style={{ width:`${pct}%`,background:isDone?'var(--green)':`linear-gradient(90deg,${g.color},${g.color}BB)`,boxShadow:`0 0 10px ${g.color}44`,transition:'width 0.6s ease' }}/>
                      </div>
                      <div style={{ textAlign:'right',fontSize:11,color:'var(--text-muted)',marginTop:4 }}>{pct}% {T('goals_complete')}</div>
                    </div>
                    <div style={{ display:'flex', gap:8, marginBottom:14 }}>
                      <div style={{ flex:1, background:'var(--bg-elevated)', borderRadius:8, padding:'8px 10px' }}>
                        <div style={{ fontSize:10,color:'var(--text-muted)',marginBottom:2 }}>{T('goals_remaining')}</div>
                        <div style={{ fontFamily:'DM Mono',fontSize:13,fontWeight:600 }}>{formatCurrency(Math.max(0,remaining),user?.currency)}</div>
                      </div>
                      {monthlyNeeded&&!isDone&&(
                        <div style={{ flex:1,background:'var(--bg-elevated)',borderRadius:8,padding:'8px 10px' }}>
                          <div style={{ fontSize:10,color:'var(--text-muted)',marginBottom:2 }}>{T('goals_monthly_needed')}</div>
                          <div style={{ fontFamily:'DM Mono',fontSize:13,fontWeight:600 }}>{formatCurrency(monthlyNeeded,user?.currency)}</div>
                        </div>
                      )}
                    </div>
                    {!isDone?(
                      <div style={{ display:'flex',gap:8 }}>
                        <button className="btn btn-primary" style={{ flex:1,fontSize:13,padding:'8px 12px',background:`linear-gradient(135deg,${g.color},${g.color}CC)`,boxShadow:`0 4px 12px ${g.color}44` }} onClick={()=>setDepositModal({goal:g,mode:'deposit'})}>
                          <ArrowDownCircle size={14}/> Пополнить
                        </button>
                        {g.current_amount>0&&(
                          <button className="btn btn-secondary" style={{ fontSize:13,padding:'8px 12px' }} onClick={()=>setDepositModal({goal:g,mode:'withdraw'})}>
                            <ArrowUpCircle size={14}/> Снять
                          </button>
                        )}
                      </div>
                    ):(
                      <div style={{ textAlign:'center',padding:'10px',background:'var(--green-light)',borderRadius:10,fontSize:13,color:'var(--green)',fontWeight:600 }}>🎉 Цель достигнута! Поздравляем!</div>
                    )}
                    {g.notes&&<p style={{ fontSize:12,color:'var(--text-muted)',marginTop:10 }}>{g.notes}</p>}
                  </div>
                );
              })}
            </div>
            <GoalsAnalytics goals={goals} currency={user?.currency}/>
          </>
        )}
      </div>
      {showModal&&<GoalModal goal={editGoal} onClose={()=>{setShowModal(false);setEditGoal(null);}} onSaved={load}/>}
      {depositModal&&<DepositModal goal={depositModal.goal} accounts={accounts} mode={depositModal.mode} onClose={()=>setDepositModal(null)} onSaved={load}/>}
    </>
  );
}