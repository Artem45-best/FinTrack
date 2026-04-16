import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, RefreshCw, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { finApi } from '../utils/api';
import { useT } from '../hooks/useT';
import { formatCurrency, formatDate, daysUntil } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';

const COLORS = ['#7C6EFA','#10B981','#EF4444','#F59E0B','#06B6D4','#EC4899','#A855F7','#F97316'];

function SubModal({ sub, categories, accounts, onClose, onSaved }) {
  const T = useT();
  const [form, setForm] = useState({
    name: sub?.name || '', amount: sub?.amount || '', billing_cycle: sub?.billing_cycle || 'monthly',
    next_billing_date: sub?.next_billing_date || '', category_id: sub?.category_id || '',
    account_id: sub?.account_id || '',
    color: sub?.color || '#7C6EFA', icon: sub?.icon || 'repeat', is_active: sub?.is_active !== 0
  });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, amount: parseFloat(form.amount) };
      if (sub) await finApi.updateSub(sub.id, payload);
      else await finApi.createSub(payload);
      toast.success(sub ? T('subs_updated') : T('subs_added'));
      onSaved(); onClose();
    } catch { toast.error(T('subs_fail')); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">{sub ? T('subs_edit') : T('subs_create')}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">{T('subs_name')}</label>
            <input className="form-input" placeholder={T('subs_name_placeholder')} value={form.name} onChange={set('name')} required />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">{T('subs_amount')}</label>
              <input className="form-input" type="number" step="0.01" min="0.01" placeholder="9.99" value={form.amount} onChange={set('amount')} required />
            </div>
            <div className="form-group">
              <label className="form-label">{T('subs_cycle')}</label>
              <select className="form-select" value={form.billing_cycle} onChange={set('billing_cycle')}>
                <option value="weekly">{T('subs_weekly')}</option>
                <option value="monthly">{T('subs_monthly')}</option>
                <option value="yearly">{T('subs_yearly')}</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">{T('subs_next_date')}</label>
            <input className="form-input" type="date" value={form.next_billing_date} onChange={set('next_billing_date')} required />
          </div>
          <div className="form-group">
            <label className="form-label">{T('subs_category')}</label>
            <select className="form-select" value={form.category_id} onChange={set('category_id')}>
              <option value="">{T('modal_uncategorized')}</option>
              {categories.filter(c => c.type === 'expense').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              💳 Счёт для списания
            </label>
            <select className="form-select" value={form.account_id} onChange={set('account_id')}>
              <option value="">Дефолтный счёт</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              Деньги будут сниматься автоматически в день списания
            </p>
          </div>
          <div className="form-group">
            <label className="form-label">{T('subs_color')}</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                  style={{ width: 24, height: 24, borderRadius: '50%', background: c, border: form.color === c ? '3px solid white' : '2px solid transparent', cursor: 'pointer' }} />
              ))}
            </div>
          </div>
          {sub && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" id="active" checked={form.is_active} onChange={set('is_active')} />
              <label htmlFor="active" style={{ fontSize: 13, cursor: 'pointer' }}>{T('subs_active_label')}</label>
            </div>
          )}
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>{T('modal_cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : T('subs_save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SubscriptionsPage() {
  const T = useT();
  const { user } = useAuth();
  const [subs, setSubs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editSub, setEditSub] = useState(null);

  const load = async () => {
    const [s, c, a] = await Promise.all([finApi.subscriptions(), finApi.categories(), finApi.accounts()]);
    setSubs(s); setCategories(c); setAccounts(a);
  };
  useEffect(() => { load(); }, []);

  const handleDelete = async id => {
    if (!window.confirm(T('subs_delete_confirm'))) return;
    await finApi.deleteSub(id);
    toast.success(T('subs_deleted'));
    load();
  };

  const activeSubs    = subs.filter(s => s.is_active);
  const monthlyTotal  = activeSubs.reduce((sum, s) => {
    if (s.billing_cycle === 'monthly') return sum + s.amount;
    if (s.billing_cycle === 'yearly')  return sum + s.amount / 12;
    if (s.billing_cycle === 'weekly')  return sum + s.amount * 4.33;
    return sum;
  }, 0);
  const yearlyTotal   = monthlyTotal * 12;
  const upcoming      = [...subs].sort((a, b) => new Date(a.next_billing_date) - new Date(b.next_billing_date)).slice(0, 5);

  const cycleLabel = cycle => ({ weekly: T('subs_weekly'), monthly: T('subs_monthly'), yearly: T('subs_yearly') })[cycle] || cycle;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{T('subs_title')}</h1>
        <button className="btn btn-primary" onClick={() => { setEditSub(null); setShowModal(true); }}>
          <Plus size={15} /> {T('subs_add')}
        </button>
      </div>

      <div className="page-content">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
          <div className="stat-card">
            <div className="stat-label">{T('subs_active')}</div>
            <div className="stat-value" style={{ fontSize: 26 }}>{activeSubs.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">{T('subs_monthly_cost')}</div>
            <div className="stat-value" style={{ fontSize: 22, color: 'var(--red)' }}>{formatCurrency(monthlyTotal, user?.currency)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">{T('subs_yearly_cost')}</div>
            <div className="stat-value" style={{ fontSize: 22 }}>{formatCurrency(yearlyTotal, user?.currency)}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16 }}>
          <div>
            <div className="section-title">{T('subs_all')}</div>
            {subs.length === 0 ? (
              <div className="card">
                <div className="empty-state">
                  <div className="empty-state-icon"><RefreshCw size={32} /></div>
                  <p className="empty-state-title">{T('subs_no_subs')}</p>
                  <p className="empty-state-text">{T('subs_no_subs_desc')}</p>
                  <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setShowModal(true)}>{T('subs_add_btn')}</button>
                </div>
              </div>
            ) : subs.map(s => {
              const days = daysUntil(s.next_billing_date);
              return (
                <div key={s.id} className="sub-item" style={{ opacity: s.is_active ? 1 : 0.5 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: s.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <RefreshCw size={18} color={s.color} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{s.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', gap: 8 }}>
                      <span>{cycleLabel(s.billing_cycle)}</span>
                      <span>·</span>
                      <span style={{ color: days !== null && days <= 7 ? 'var(--amber)' : 'var(--text-muted)' }}>
                        {formatDate(s.next_billing_date)} {days !== null && days <= 7 && `(${days}${T('subs_days')})`}
                      </span>
                    </div>
                  </div>
                  <div style={{ fontFamily: 'DM Mono', fontSize: 14, fontWeight: 600, color: 'var(--red)', flexShrink: 0 }}>
                    -{formatCurrency(s.amount, user?.currency)}
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setEditSub(s); setShowModal(true); }}><Pencil size={12} /></button>
                    <button className="btn btn-danger btn-icon btn-sm" onClick={() => handleDelete(s.id)}><Trash2 size={12} /></button>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <div className="section-title">{T('subs_upcoming')}</div>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {upcoming.map((s, i) => {
                const days = daysUntil(s.next_billing_date);
                const urgent = days !== null && days <= 7;
                return (
                  <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderBottom: i < upcoming.length - 1 ? '1px solid var(--border)' : 'none' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{s.name}</div>
                      <div style={{ fontSize: 11, color: urgent ? 'var(--amber)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
                        <Calendar size={9} /> {urgent ? `${days} ${T('subs_days')}` : formatDate(s.next_billing_date)}
                      </div>
                    </div>
                    <div style={{ fontFamily: 'DM Mono', fontSize: 12.5, fontWeight: 500, color: 'var(--red)' }}>
                      -{formatCurrency(s.amount, user?.currency)}
                    </div>
                  </div>
                );
              })}
              {upcoming.length === 0 && <div className="empty-state" style={{ padding: 24 }}><p>{T('subs_no_upcoming')}</p></div>}
            </div>
          </div>
        </div>
      </div>

      {showModal && <SubModal sub={editSub} categories={categories} accounts={accounts} onClose={() => { setShowModal(false); setEditSub(null); }} onSaved={load} />}
    </>
  );
}