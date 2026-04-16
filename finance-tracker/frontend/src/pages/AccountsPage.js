import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, Wallet, CreditCard, Building, PiggyBank, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { finApi } from '../utils/api';
import { useT } from '../hooks/useT';
import { formatCurrency } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';

const COLORS = ['#7C6EFA','#10B981','#EF4444','#F59E0B','#06B6D4','#EC4899','#A855F7','#84CC16','#F97316'];

function AccountModal({ account, onClose, onSaved }) {
  const T = useT();
  const [form, setForm] = useState({
    name: account?.name || '', type: account?.type || 'bank',
    balance: account?.balance ?? '', color: account?.color || '#7C6EFA', icon: account?.icon || 'wallet'
  });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, balance: parseFloat(form.balance) };
      console.log('Отправляем payload:', payload);
      if (account) await finApi.updateAccount(account.id, payload);
      else await finApi.createAccount(payload);
      toast.success(account ? T('accounts_updated') : T('accounts_created'));
      onSaved(); onClose();
    } catch (err) { 
      console.error('Ошибка:', err);
      toast.error(T('accounts_fail')); 
    }
    finally { setLoading(false); }
  };

  const typeOptions = [
    { value: 'bank',       label: T('accounts_type_bank') },
    { value: 'cash',       label: T('accounts_type_cash') },
    { value: 'card',       label: T('accounts_type_card') },
    { value: 'investment', label: T('accounts_type_investment') },
    { value: 'other',      label: T('accounts_type_other') },
  ];

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">{account ? T('accounts_edit') : T('accounts_create')}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">{T('accounts_name')}</label>
            <input className="form-input" placeholder={T('accounts_name_placeholder')} value={form.name} onChange={set('name')} required />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">{T('accounts_type')}</label>
              <select className="form-select" value={form.type} onChange={set('type')}>
                {typeOptions.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">{T('accounts_balance')}</label>
              <input className="form-input" type="number" step="0.01" placeholder="0.00" value={form.balance} onChange={set('balance')} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">{T('accounts_color')}</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                  style={{ width: 26, height: 26, borderRadius: '50%', background: c, border: form.color === c ? '3px solid white' : '2px solid transparent', cursor: 'pointer', boxShadow: form.color === c ? `0 0 8px ${c}` : 'none' }} />
              ))}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>{T('modal_cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : T('accounts_save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AccountsPage() {
  const T = useT();
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editAcc, setEditAcc] = useState(null);

  const load = () => finApi.accounts().then(setAccounts);
  useEffect(() => { load(); }, []);

  const handleDelete = async id => {
    const acc = accounts.find(a => a.id === id);
    if (!window.confirm(`Удалить счёт «${acc?.name}»? Транзакции останутся.`)) return;
    try { await finApi.deleteAccount(id); toast.success(T('accounts_deleted')); load(); }
    catch(e) { toast.error(e?.error || T('common_error')); }
  };

  const total    = accounts.reduce((s, a) => s + a.balance, 0);
  const positive = accounts.filter(a => a.balance >= 0).reduce((s, a) => s + a.balance, 0);
  const debt     = accounts.filter(a => a.balance < 0).reduce((s, a) => s + a.balance, 0);

  const typeLabel = type => ({
    bank: T('accounts_type_bank'), cash: T('accounts_type_cash'),
    card: T('accounts_type_card'), investment: T('accounts_type_investment'), other: T('accounts_type_other')
  })[type] || type;

  const TypeIcon = ({ type }) => {
    const icons = { bank: Building, card: CreditCard, investment: TrendingUp, cash: Wallet, other: PiggyBank };
    const Icon = icons[type] || Wallet;
    return <Icon size={20} />;
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{T('accounts_title')}</h1>
        <button className="btn btn-primary" onClick={() => { setEditAcc(null); setShowModal(true); }}>
          <Plus size={15} /> {T('accounts_new')}
        </button>
      </div>

      <div className="page-content">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
          <div className="stat-card" style={{ borderTop: '2px solid var(--accent)' }}>
            <div className="stat-label">{T('accounts_net_worth')}</div>
            <div className="stat-value" style={{ fontSize: 22, color: total >= 0 ? 'var(--accent)' : 'var(--red)' }}>{formatCurrency(total, user?.currency)}</div>
          </div>
          <div className="stat-card" style={{ borderTop: '2px solid var(--green)' }}>
            <div className="stat-label">{T('accounts_assets')}</div>
            <div className="stat-value" style={{ fontSize: 22, color: 'var(--green)' }}>{formatCurrency(positive, user?.currency)}</div>
          </div>
          <div className="stat-card" style={{ borderTop: '2px solid var(--red)' }}>
            <div className="stat-label">{T('accounts_debt')}</div>
            <div className="stat-value" style={{ fontSize: 22, color: 'var(--red)' }}>{formatCurrency(Math.abs(debt), user?.currency)}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
          {accounts.map(acc => (
            <div key={acc.id} className="account-card" style={{ '--card-from': acc.color, '--card-to': acc.color + 'CC', position: 'relative' }}>
              {/* Шапка: тип + кнопки справа */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                <div style={{ fontSize: 11, opacity: 0.75, textTransform: 'uppercase', letterSpacing: 1 }}>
                  {typeLabel(acc.type)}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="btn btn-icon btn-sm" style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }} onClick={() => { setEditAcc(acc); setShowModal(true); }}><Pencil size={12} /></button>
                  <button className="btn btn-icon btn-sm" style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }} onClick={() => handleDelete(acc.id)}><Trash2 size={12} /></button>
                </div>
              </div>
              {/* Название + иконка */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div style={{ fontSize: 17, fontWeight: 700 }}>{acc.name}</div>
                <div style={{ opacity: 0.8 }}><TypeIcon type={acc.type} /></div>
              </div>
              {/* Баланс */}
              <div>
                <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'Syne', letterSpacing: -1 }}>
                  {formatCurrency(acc.balance, user?.currency)}
                </div>
                <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
                  {acc.is_default ? T('accounts_default') : T('accounts_balance_label')}
                </div>
              </div>
            </div>
          ))}
          <div onClick={() => { setEditAcc(null); setShowModal(true); }}
            style={{ border: '2px dashed var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, cursor: 'pointer', gap: 8, minHeight: 140, transition: 'border-color var(--transition)' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
            <Plus size={24} color="var(--text-muted)" />
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{T('accounts_add')}</span>
          </div>
        </div>
      </div>

      {showModal && <AccountModal account={editAcc} onClose={() => setShowModal(false)} onSaved={load} />}
    </>
  );
}