import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Trash2, Pencil, Filter, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { txApi } from '../utils/api';
import { formatCurrency, formatDate } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';
import { useT } from '../hooks/useT';
import TransactionModal from '../components/transactions/TransactionModal';

export default function TransactionsPage() {
  const { user } = useAuth();
  const T = useT();
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTx, setEditTx] = useState(null);
  const [filters, setFilters] = useState({ type: '', search: '', start_date: '', end_date: '' });
  const [offset, setOffset] = useState(0);
  const LIMIT = 20;

  // ── Умный поиск: если введены цифры — фильтруем по сумме на клиенте,
  //    иначе отправляем серверный текстовый поиск ──────────────────────
  const [allTxCache, setAllTxCache] = useState(null); // кэш для числового поиска
  const isNumericSearch = filters.search && /^[\d.,\s]+$/.test(filters.search.trim());

  const load = useCallback(async (reset = false) => {
    setLoading(true);
    try {
      const off = reset ? 0 : offset;

      // Числовой поиск — загружаем больше транзакций и фильтруем на клиенте
      if (isNumericSearch) {
        const params = { limit: 500, offset: 0 };
        if (filters.type)       params.type       = filters.type;
        if (filters.start_date) params.start_date = filters.start_date;
        if (filters.end_date)   params.end_date   = filters.end_date;
        const { transactions: txs } = await txApi.list(params);
        setAllTxCache(txs);
        if (reset) setOffset(0);
      } else {
        const params = { limit: LIMIT, offset: off };
        if (filters.type)       params.type       = filters.type;
        if (filters.search)     params.search     = filters.search;
        if (filters.start_date) params.start_date = filters.start_date;
        if (filters.end_date)   params.end_date   = filters.end_date;
        const { transactions: txs, total: t } = await txApi.list(params);
        setTransactions(txs);
        setTotal(t);
        setAllTxCache(null);
        if (reset) setOffset(0);
      }
    } finally { setLoading(false); }
  }, [filters, offset, isNumericSearch]);

  useEffect(() => { load(true); }, [filters]);

  // Числовая фильтрация на клиенте
  const displayedTxs = React.useMemo(() => {
    if (isNumericSearch && allTxCache) {
      const searchNum = parseFloat(filters.search.replace(',', '.'));
      if (isNaN(searchNum)) return allTxCache;
      return allTxCache.filter(tx => {
        // Точное совпадение или вхождение числа как строки
        const amtStr = String(tx.amount);
        const searchStr = filters.search.trim().replace(',', '.');
        return amtStr.includes(searchStr) || Math.abs(tx.amount - searchNum) < 0.001;
      });
    }
    return transactions;
  }, [isNumericSearch, allTxCache, transactions, filters.search]);

  const displayedTotal = isNumericSearch ? displayedTxs.length : total;

  const handleDelete = async (id) => {
    if (!window.confirm(T('tx_delete_confirm'))) return;
    try { await txApi.delete(id); toast.success(T('tx_deleted')); load(true); }
    catch { toast.error(T('common_error')); }
  };

  const setFilter = k => e => setFilters(f => ({ ...f, [k]: e.target.value }));
  const clearSearch = () => setFilters(f => ({ ...f, search: '' }));

  // Цвет и знак суммы
  const typeColor = type => type === 'income' ? 'var(--green)' : type === 'expense' ? 'var(--red)' : 'var(--blue)';
  const typeSign  = type => type === 'income' ? '+' : type === 'expense' ? '−' : '';

  const TypeBadge = ({ type }) => {
    const labels    = { income: T('tx_income'), expense: T('tx_expense'), transfer: T('tx_transfer') };
    const colors    = { income: 'var(--green-light)', expense: 'var(--red-light)', transfer: 'var(--blue-light)' };
    const textColors = { income: 'var(--green)', expense: 'var(--red)', transfer: 'var(--blue)' };
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', padding: '2px 7px',
        borderRadius: 'var(--radius-full)', fontSize: 10, fontWeight: 700,
        letterSpacing: 0.3, textTransform: 'uppercase',
        background: colors[type] || 'var(--bg-overlay)',
        color: textColors[type] || 'var(--text-secondary)',
      }}>
        {labels[type] || type}
      </span>
    );
  };

  // Подсветка числового совпадения в сумме
  const HighlightAmount = ({ amount, type }) => {
    const formatted = `${typeSign(type)}${formatCurrency(amount, user?.currency)}`;
    if (!isNumericSearch || !filters.search) {
      return <span style={{ fontFamily: 'DM Mono', fontSize: 12, fontWeight: 600, color: typeColor(type), whiteSpace: 'nowrap' }}>{formatted}</span>;
    }
    return (
      <span style={{ fontFamily: 'DM Mono', fontSize: 12, fontWeight: 600, color: typeColor(type), whiteSpace: 'nowrap',
        background: typeColor(type) + '22', borderRadius: 4, padding: '1px 4px' }}>
        {formatted}
      </span>
    );
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{T('tx_title')}</h1>
        <button className="btn btn-primary" onClick={() => { setEditTx(null); setShowModal(true); }}>
          <Plus size={15} /> {T('tx_add')}
        </button>
      </div>

      <div className="page-content">
        {/* Фильтры */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }} className="tx-filters">
          {/* Поиск с подсказкой о числовом режиме */}
          <div style={{ flex: 1, minWidth: 180, position: 'relative' }}>
            <div className="search-wrap">
              <Search size={14} className="search-icon" style={{ color: isNumericSearch ? 'var(--accent)' : undefined }} />
              <input
                className="form-input"
                style={{ paddingLeft: 34, paddingRight: filters.search ? 34 : 14,
                         borderColor: isNumericSearch ? 'var(--accent)' : undefined,
                         boxShadow: isNumericSearch ? '0 0 0 2px var(--accent-light)' : undefined }}
                placeholder="Поиск по тексту или сумме (123.45)…"
                value={filters.search}
                onChange={setFilter('search')}
              />
              {filters.search && (
                <button onClick={clearSearch} style={{
                  position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
                  display: 'flex', padding: 2,
                }}>
                  <X size={12} />
                </button>
              )}
            </div>
            {/* Бейдж режима числового поиска */}
            {isNumericSearch && (
              <div style={{
                position: 'absolute', top: -8, right: 8,
                background: 'var(--accent)', color: 'white',
                fontSize: 9, fontWeight: 700, padding: '1px 6px',
                borderRadius: 'var(--radius-full)', letterSpacing: 0.5,
                textTransform: 'uppercase',
              }}>
                по сумме
              </div>
            )}
          </div>

          <div className="tab-group" style={{ flexShrink: 0 }}>
            {[['', T('tx_all')], ['income', T('tx_income')], ['expense', T('tx_expense')], ['transfer', T('tx_transfer')]].map(([v, l]) => (
              <button key={v} className={`tab-btn${filters.type === v ? ' active' : ''}`}
                onClick={() => setFilters(f => ({ ...f, type: v }))}>{l}</button>
            ))}
          </div>
          <input className="form-input" type="date" style={{ width: 148 }}
            value={filters.start_date} onChange={setFilter('start_date')} />
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{T('tx_to')}</span>
          <input className="form-input" type="date" style={{ width: 148 }}
            value={filters.end_date} onChange={setFilter('end_date')} />
        </div>

        {/* Подсказка о числовом поиске */}
        {isNumericSearch && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'var(--accent-light)', border: '1px solid var(--accent)30',
            borderRadius: 10, padding: '8px 14px', marginBottom: 12, fontSize: 12,
            color: 'var(--accent)',
          }}>
            🔢 Ищем транзакции с суммой содержащей <strong>{filters.search}</strong>
            {loading ? ' …' : ` — найдено ${displayedTotal}`}
          </div>
        )}

        <div className="card" style={{ padding: 0 }}>
          {/* Заголовок таблицы */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 150px 150px 120px 140px', gap: 8, padding: '10px 20px', borderBottom: '1px solid var(--border)', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
            <span>{T('tx_transaction')}</span>
            <span>{T('tx_category')}</span>
            <span>{T('tx_account')}</span>
            <span>{T('tx_date')}</span>
            <span style={{ textAlign: 'right' }}>{T('tx_amount')}</span>
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
              <div className="spinner" style={{ width: 28, height: 28 }} />
            </div>
          ) : displayedTxs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Filter size={32} /></div>
              <p className="empty-state-title">{T('tx_not_found')}</p>
              <p className="empty-state-text">
                {isNumericSearch
                  ? `Нет транзакций с суммой "${filters.search}"`
                  : T('tx_adjust_filters')}
              </p>
            </div>
          ) : displayedTxs.map(tx => (
            <div key={tx.id}
              style={{ display: 'grid', gridTemplateColumns: '1fr 150px 150px 120px 140px', gap: 8, padding: '10px 20px', borderBottom: '1px solid var(--border)', alignItems: 'center', transition: 'background 0.15s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

              {/* Транзакция */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: (tx.category_color || '#6C63FF') + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 14, color: tx.category_color || 'var(--text-muted)' }}>
                  {tx.type === 'income' ? '↑' : tx.type === 'transfer' ? '⇄' : '↓'}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {tx.note || tx.category_name || T('tx_transaction')}
                  </div>
                  <TypeBadge type={tx.type} />
                </div>
              </div>

              {/* Категория */}
              <span style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {tx.category_name || '—'}
              </span>

              {/* Счёт */}
              <span style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {tx.account_name || '—'}
              </span>

              {/* Дата */}
              <span style={{ fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                {formatDate(tx.date)}
              </span>

              {/* Сумма + кнопки */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                <HighlightAmount amount={tx.amount} type={tx.type} />
                <div style={{ display: 'flex', gap: 2, opacity: 0, transition: 'opacity 0.15s' }}
                  className="tx-row-actions">
                  <button className="btn btn-ghost btn-icon btn-sm"
                    onClick={() => { setEditTx(tx); setShowModal(true); }}>
                    <Pencil size={12} />
                  </button>
                  <button className="btn btn-danger btn-icon btn-sm"
                    onClick={() => handleDelete(tx.id)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Пагинация — только при текстовом поиске */}
          {!isNumericSearch && displayedTotal > LIMIT && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text-secondary)' }}>
              <span>{T('tx_showing')} {Math.min(offset + LIMIT, displayedTotal)} {T('tx_of')} {displayedTotal}</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" disabled={offset === 0}
                  onClick={() => { setOffset(Math.max(0, offset - LIMIT)); load(); }}>
                  {T('tx_previous')}
                </button>
                <button className="btn btn-secondary btn-sm" disabled={offset + LIMIT >= displayedTotal}
                  onClick={() => { setOffset(offset + LIMIT); load(); }}>
                  {T('tx_next')}
                </button>
              </div>
            </div>
          )}
          {isNumericSearch && displayedTxs.length > 0 && (
            <div style={{ padding: '10px 20px', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
              Показаны все {displayedTxs.length} совпадений по сумме
            </div>
          )}
        </div>
      </div>

      <style>{`
        div:hover .tx-row-actions { opacity: 1 !important; }
      `}</style>

      {showModal && (
        <TransactionModal
          tx={editTx}
          onClose={() => { setShowModal(false); setEditTx(null); }}
          onSaved={() => load(true)}
        />
      )}
    </>
  );
}