import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, AlertTriangle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { finApi } from '../utils/api';
import { useT } from '../hooks/useT';
import { formatCurrency, getProgressColor } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';

function BudgetModal({ budget, categories, onClose, onSaved }) {
  const T = useT();
  const [form, setForm] = useState({
    category_id: budget?.category_id || '',
    amount: budget?.amount || '',
    period: budget?.period || 'monthly'
  });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const expCats = categories.filter(c => c.type === 'expense');

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      if (budget) await finApi.updateBudget(budget.id, form);
      else await finApi.createBudget(form);
      toast.success(budget ? T('budgets_updated') : T('budgets_created'));
      onSaved(); onClose();
    } catch { toast.error(T('budgets_fail')); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">{budget ? T('budgets_edit') : T('budgets_create')}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">{T('budgets_category')}</label>
            <select className="form-select" value={form.category_id} onChange={set('category_id')} required>
              <option value="">{T('budgets_select_category')}</option>
              {expCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">{T('budgets_limit')}</label>
              <input className="form-input" type="number" step="0.01" min="1" placeholder="500.00" value={form.amount} onChange={set('amount')} required />
            </div>
            <div className="form-group">
              <label className="form-label">{T('budgets_period')}</label>
              <select className="form-select" value={form.period} onChange={set('period')}>
                <option value="weekly">{T('budgets_weekly')}</option>
                <option value="monthly">{T('budgets_monthly')}</option>
                <option value="yearly">{T('budgets_yearly')}</option>
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>{T('modal_cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : T('budgets_save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function BudgetsPage() {
  const T = useT();
  const { user } = useAuth();
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editBudget, setEditBudget] = useState(null);

  const load = async () => {
    const [b, c] = await Promise.all([finApi.budgets(), finApi.categories()]);
    setBudgets(b); setCategories(c);
  };
  useEffect(() => { load(); }, []);

  const handleDelete = async id => {
    if (!window.confirm(T('budgets_delete_confirm'))) return;
    await finApi.deleteBudget(id);
    toast.success(T('budgets_deleted'));
    load();
  };

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0);
  const totalSpent  = budgets.reduce((s, b) => s + (b.spent || 0), 0);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{T('budgets_title')}</h1>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{T('budgets_monthly_limits')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditBudget(null); setShowModal(true); }}>
          <Plus size={15} /> {T('budgets_new')}
        </button>
      </div>

      <div className="page-content">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
          <div className="stat-card">
            <div className="stat-label">{T('budgets_total')}</div>
            <div className="stat-value" style={{ fontSize: 22 }}>{formatCurrency(totalBudget, user?.currency)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">{T('budgets_spent')}</div>
            <div className="stat-value" style={{ fontSize: 22, color: 'var(--red)' }}>{formatCurrency(totalSpent, user?.currency)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">{T('budgets_remaining')}</div>
            <div className="stat-value" style={{ fontSize: 22, color: totalBudget - totalSpent >= 0 ? 'var(--green)' : 'var(--red)' }}>
              {formatCurrency(Math.max(0, totalBudget - totalSpent), user?.currency)}
            </div>
          </div>
        </div>

        {budgets.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-state-icon"><AlertTriangle size={36} /></div>
              <p className="empty-state-title">{T('budgets_no_budgets')}</p>
              <p className="empty-state-text">{T('budgets_no_budgets_desc')}</p>
              <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setShowModal(true)}>
                {T('budgets_create_first')}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            {budgets.map(b => {
              const pct  = b.amount > 0 ? Math.min(100, Math.round((b.spent / b.amount) * 100)) : 0;
              const over  = b.spent > b.amount;
              const color = getProgressColor(pct);
              const periodLabel = { weekly: T('budgets_weekly'), monthly: T('budgets_monthly'), yearly: T('budgets_yearly') }[b.period] || b.period;
              return (
                <div key={b.id} className="card" style={{ borderLeft: `3px solid ${b.category_color || 'var(--accent)'}` }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 8, background: (b.category_color || '#7C6EFA') + '22', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {over ? <AlertTriangle size={16} color="var(--red)" /> : <CheckCircle size={16} color="var(--green)" />}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{b.category_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{periodLabel}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setEditBudget(b); setShowModal(true); }}><Pencil size={13} /></button>
                      <button className="btn btn-danger btn-icon btn-sm" onClick={() => handleDelete(b.id)}><Trash2 size={13} /></button>
                    </div>
                  </div>
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        <span style={{ fontFamily: 'DM Mono', fontWeight: 600, color }}>{formatCurrency(b.spent, user?.currency)}</span>
                        {' '}{T('budgets_spent_label')}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>{T('budgets_of')} {formatCurrency(b.amount, user?.currency)}</span>
                    </div>
                    <div className="progress-bar" style={{ height: 8 }}>
                      <div className="progress-fill" style={{ width: `${pct}%`, background: color, boxShadow: `0 0 6px ${color}55` }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: over ? 'var(--red)' : 'var(--text-secondary)' }}>
                      {over
                        ? `${formatCurrency(b.spent - b.amount, user?.currency)} ${T('budgets_over')}`
                        : `${formatCurrency(b.amount - b.spent, user?.currency)} ${T('budgets_left')}`}
                    </span>
                    <span style={{ fontWeight: 600, color }}>{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && <BudgetModal budget={editBudget} categories={categories} onClose={() => setShowModal(false)} onSaved={load} />}
    </>
  );
}