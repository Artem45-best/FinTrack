import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { txApi, finApi } from '../../utils/api';
import { useT } from '../../hooks/useT';
import CalcInput from '../common/CalcInput';

const INITIAL = {
  type: 'expense', account_id: '', category_id: '', amount: '',
  note: '', date: new Date().toISOString().substring(0, 10),
  is_recurring: false, recurring_interval: 'monthly'
};

export default function TransactionModal({ tx, onClose, onSaved }) {
  const T = useT();
  const [form, setForm] = useState(INITIAL);
  const [accounts, setAccounts]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    finApi.accounts().then(setAccounts);
    finApi.categories().then(setCategories);
  }, []);

  useEffect(() => {
    if (tx) {
      setForm({
        type: tx.type, account_id: tx.account_id,
        category_id: tx.category_id || '', amount: tx.amount,
        note: tx.note || '', date: tx.date,
        is_recurring: !!tx.is_recurring,
        recurring_interval: tx.recurring_interval || 'monthly'
      });
    } else if (accounts.length > 0) {
      const def = accounts.find(a => a.is_default) || accounts[0];
      setForm(f => ({ ...f, account_id: def.id }));
    }
  }, [tx, accounts]);

  const set = k => e => setForm(f => ({
    ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value
  }));

  const allForType = categories.filter(c =>
    c.type === (form.type === 'transfer' ? 'expense' : form.type)
  );
  const userCats   = allForType.filter(c => c.user_id !== null);
  const systemCats = allForType.filter(c => c.user_id === null);

  const handleSubmit = async e => {
    e.preventDefault();
    const numAmount = parseFloat(form.amount);
    if (!form.amount || isNaN(numAmount) || numAmount <= 0)
      return toast.error(T('modal_valid_amount'));
    setLoading(true);
    try {
      const payload = { ...form, amount: numAmount };
      if (tx) {
        await txApi.update(tx.id, payload);
        toast.success(T('modal_update_success'));
      } else {
        await txApi.create(payload);
        toast.success(T('modal_save_success'));
      }
      onSaved(); onClose();
    } catch { toast.error(T('modal_save_fail')); }
    finally { setLoading(false); }
  };

  const typeLabels = {
    income: T('tx_income'),
    expense: T('tx_expense'),
    transfer: T('tx_transfer')
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">{tx ? T('modal_edit_tx') : T('modal_add_tx')}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="tab-group">
            {['income', 'expense', 'transfer'].map(t => (
              <button key={t} type="button"
                className={`tab-btn${form.type === t ? ' active' : ''}`}
                onClick={() => setForm(f => ({ ...f, type: t, category_id: '' }))}>
                {typeLabels[t]}
              </button>
            ))}
          </div>

          <div className="grid-2">
            {/* ── Поле суммы с калькулятором ── */}
            <div className="form-group">
              <label className="form-label">{T('modal_amount')}</label>
              <CalcInput
                value={form.amount}
                onChange={val => setForm(f => ({ ...f, amount: val }))}
                placeholder="0.00 или 100*3+50"
                min={0.01}
              />
            </div>
            <div className="form-group">
              <label className="form-label">{T('modal_date')}</label>
              <input className="form-input" type="date" value={form.date} onChange={set('date')} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">{T('modal_account')}</label>
            <select className="form-select" value={form.account_id} onChange={set('account_id')} required>
              <option value="">{T('modal_select_account')}</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>

          {form.type !== 'transfer' && (
            <div className="form-group">
              <label className="form-label">{T('modal_category')}</label>
              <select className="form-select" value={form.category_id} onChange={set('category_id')}>
                <option value="">{T('modal_uncategorized')}</option>
                {userCats.length > 0 && (
                  <optgroup label="⭐ Мои категории">
                    {userCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                )}
                <optgroup label="Встроенные">
                  {systemCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </optgroup>
              </select>
            </div>
          )}

          {form.type === 'transfer' && (
            <div className="form-group">
              <label className="form-label">{T('modal_transfer_to')}</label>
              <select className="form-select"
                value={form.transfer_to_account_id || ''}
                onChange={set('transfer_to_account_id')} required>
                <option value="">{T('modal_select_dest')}</option>
                {accounts.filter(a => a.id !== form.account_id)
                  .map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">{T('modal_note')}</label>
            <input className="form-input" placeholder={T('modal_note_placeholder')}
              value={form.note} onChange={set('note')} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" id="recurring"
              checked={form.is_recurring} onChange={set('is_recurring')} />
            <label htmlFor="recurring"
              style={{ fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
              {T('modal_recurring')}
            </label>
            {form.is_recurring && (
              <select className="form-select" style={{ marginLeft: 'auto', width: 'auto' }}
                value={form.recurring_interval} onChange={set('recurring_interval')}>
                <option value="weekly">{T('modal_weekly')}</option>
                <option value="monthly">{T('modal_monthly')}</option>
                <option value="yearly">{T('modal_yearly')}</option>
              </select>
            )}
          </div>

          <div style={{
            paddingTop: 12, marginTop: 4, borderTop: '1px solid var(--border)',
            display: 'flex', gap: 10, justifyContent: 'flex-end'
          }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {T('modal_cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading
                ? <span className="spinner" style={{ width: 14, height: 14 }} />
                : tx ? T('modal_save_changes') : T('modal_add')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}