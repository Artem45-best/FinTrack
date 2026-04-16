import React, { useState } from 'react';
import { Save, Download, Sun, Moon, LogOut, X, Calendar, Filter, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { finApi } from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import { useT } from '../hooks/useT';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';

const CURRENCIES = ['USD','EUR','GBP','JPY','CAD','AUD','CHF','CNY','INR','BRL','MXN','UAH'];
const LANGUAGES = [['en','English'],['ru','Русский'],['uk','Українська'],['de','Deutsch'],['fr','Français'],['es','Español']];

// Column display names for the Excel header row
const COLUMN_LABELS = {
  date:     'Дата',
  type:     'Тип',
  amount:   'Сумма',
  category: 'Категория',
  note:     'Примечание',
  account:  'Счёт',
};

// Human-readable type labels
const TYPE_LABELS = {
  income:   'Доход',
  expense:  'Расход',
  transfer: 'Перевод',
};

/**
 * Parse a raw CSV string into an array of row objects.
 * Handles quoted fields that may contain commas.
 */
function parseCsv(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());

  return lines.slice(1).map(line => {
    // Proper CSV parsing that respects quoted fields
    const values = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    values.push(current.trim());

    const row = {};
    headers.forEach((h, i) => { row[h] = values[i] ?? ''; });
    return row;
  });
}

/**
 * Convert parsed rows to a formatted XLSX workbook and trigger download.
 */
function downloadAsXlsx(rows, filename) {
  if (rows.length === 0) {
    toast.error('Нет данных для экспорта');
    return;
  }

  // Build worksheet data
  const columns = ['date', 'type', 'amount', 'category', 'note', 'account'];
  const headerRow = columns.map(c => COLUMN_LABELS[c] || c);

  const dataRows = rows.map(row => columns.map(col => {
    const val = row[col] ?? '';
    if (col === 'type') return TYPE_LABELS[val] || val;
    if (col === 'amount') {
      const num = parseFloat(val);
      return isNaN(num) ? val : num;
    }
    return val;
  }));

  const wsData = [headerRow, ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Column widths
  const colWidths = [14, 12, 14, 18, 30, 18];
  ws['!cols'] = colWidths.map(w => ({ wch: w }));

  // Style the header row (bold + background) — note: SheetJS CE supports basic cell styles
  const headerStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '4F46E5' } },
    alignment: { horizontal: 'center' },
    border: {
      bottom: { style: 'thin', color: { rgb: 'CCCCCC' } },
    },
  };

  columns.forEach((_, ci) => {
    const cellAddr = XLSX.utils.encode_cell({ r: 0, c: ci });
    if (ws[cellAddr]) ws[cellAddr].s = headerStyle;
  });

  // Style data rows — alternate row colors + amount color
  dataRows.forEach((row, ri) => {
    columns.forEach((col, ci) => {
      const cellAddr = XLSX.utils.encode_cell({ r: ri + 1, c: ci });
      if (!ws[cellAddr]) return;

      const isEven = ri % 2 === 0;
      const cellStyle = {
        fill: { fgColor: { rgb: isEven ? 'F9FAFB' : 'FFFFFF' } },
        alignment: { horizontal: col === 'amount' ? 'right' : 'left' },
        border: {
          bottom: { style: 'thin', color: { rgb: 'E5E7EB' } },
        },
      };

      // Color amount by type
      if (col === 'amount') {
        const type = row[1]; // type column value (already translated)
        if (type === 'Доход')   cellStyle.font = { color: { rgb: '16A34A' }, bold: true };
        if (type === 'Расход')  cellStyle.font = { color: { rgb: 'DC2626' }, bold: true };
        if (type === 'Перевод') cellStyle.font = { color: { rgb: '2563EB' } };

        // Format as number with 2 decimal places
        if (ws[cellAddr].t === 'n') {
          ws[cellAddr].z = '#,##0.00';
        }
      }

      ws[cellAddr].s = cellStyle;
    });
  });

  // Auto-filter on header row
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ r: 0, c: 0 }, { r: dataRows.length, c: columns.length - 1 }) };

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Транзакции');

  // Summary sheet
  const incomeRows  = rows.filter(r => r.type === 'income');
  const expenseRows = rows.filter(r => r.type === 'expense');
  const sum = arr => arr.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);

  const summaryData = [
    ['Сводка'],
    [],
    ['Показатель', 'Значение'],
    ['Всего транзакций', rows.length],
    ['Доходы (кол-во)', incomeRows.length],
    ['Расходы (кол-во)', expenseRows.length],
    [],
    ['Сумма доходов',  sum(incomeRows)],
    ['Сумма расходов', sum(expenseRows)],
    ['Баланс',         sum(incomeRows) - sum(expenseRows)],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  wsSummary['!cols'] = [{ wch: 22 }, { wch: 16 }];

  // Bold header cells in summary
  ['A1', 'A3', 'B3'].forEach(addr => {
    if (wsSummary[addr]) wsSummary[addr].s = { font: { bold: true } };
  });
  // Format numbers in summary
  ['B8', 'B9', 'B10'].forEach(addr => {
    if (wsSummary[addr]) wsSummary[addr].z = '#,##0.00';
  });

  XLSX.utils.book_append_sheet(wb, wsSummary, 'Сводка');

  XLSX.writeFile(wb, filename);
}

function ExportModal({ onClose }) {
  const T = useT();
  const [opts, setOpts] = useState({ type: 'all', dateFrom: '', dateTo: '' });
  const [loading, setLoading] = useState(false);
  const set = k => e => setOpts(o => ({ ...o, [k]: e.target.value }));

  const handleExport = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('ft_token');
      const host = window.location.hostname;
      const base = process.env.REACT_APP_API_URL || `http://${host}:3001/api`;

      const params = new URLSearchParams();
      if (opts.type !== 'all') params.set('type', opts.type);
      if (opts.dateFrom) params.set('date_from', opts.dateFrom);
      if (opts.dateTo)   params.set('date_to',   opts.dateTo);
      const query = params.toString();
      const url = `${base}/export/csv${query ? '?' + query : ''}`;

      const resp = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!resp.ok) throw new Error('Ошибка экспорта');

      const rawCsv = await resp.text();
      const rows = parseCsv(rawCsv);

      const from = opts.dateFrom || 'all';
      const to   = opts.dateTo   || 'all';
      const filename = `fintrack_${opts.type}_${from}_${to}.xlsx`;

      downloadAsXlsx(rows, filename);

      toast.success('✅ Файл скачан!');
      onClose();
    } catch (e) {
      toast.error('Ошибка экспорта: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const from = opts.dateFrom || 'all';
  const to   = opts.dateTo   || 'all';

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={18} color="var(--accent)" />
            </div>
            <div>
              <h3 className="modal-title" style={{ marginBottom: 0 }}>{T('settings_export_btn')}</h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Настройте параметры экспорта</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><X size={14} /></button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Filter size={12} /> Тип транзакций
            </label>
            <select className="form-select" value={opts.type} onChange={set('type')}>
              <option value="all">Все транзакции</option>
              <option value="income">Только доходы</option>
              <option value="expense">Только расходы</option>
              <option value="transfer">Только переводы</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Calendar size={12} /> Период
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>С даты</div>
                <input className="form-input" type="date" value={opts.dateFrom} onChange={set('dateFrom')} />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>По дату</div>
                <input className="form-input" type="date" value={opts.dateTo} onChange={set('dateTo')} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              {[
                ['Этот месяц', () => { const n=new Date(); setOpts(o=>({...o,dateFrom:new Date(n.getFullYear(),n.getMonth(),1).toISOString().slice(0,10),dateTo:new Date(n.getFullYear(),n.getMonth()+1,0).toISOString().slice(0,10)})); }],
                ['3 месяца',   () => { const n=new Date(),f=new Date(n); f.setMonth(f.getMonth()-3); setOpts(o=>({...o,dateFrom:f.toISOString().slice(0,10),dateTo:n.toISOString().slice(0,10)})); }],
                ['Этот год',   () => { const y=new Date().getFullYear(); setOpts(o=>({...o,dateFrom:`${y}-01-01`,dateTo:`${y}-12-31`})); }],
                ['Всё время',  () => setOpts(o=>({...o,dateFrom:'',dateTo:''}))],
              ].map(([label, fn]) => (
                <button key={label} type="button" className="btn btn-secondary" style={{ fontSize: 11, padding: '4px 10px' }} onClick={fn}>{label}</button>
              ))}
            </div>
          </div>

          <div style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: 'var(--text-secondary)' }}>
            📊 <strong>fintrack_{opts.type}_{from}_{to}.xlsx</strong>
            <br /><span style={{ color: 'var(--text-muted)' }}>Excel-таблица с цветовым форматированием и сводкой</span>
          </div>

          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onClose}>Отмена</button>
            <button className="btn btn-primary" onClick={handleExport} disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <><Download size={14} /> Скачать Excel</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const T = useT();
  const [form, setForm] = useState({
    name:     user?.name     || '',
    currency: user?.currency || 'USD',
    language: user?.language || 'en',
    theme:    user?.theme    || 'dark'
  });
  const [saving, setSaving] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await finApi.updateSettings(form);
      updateUser(updated);
      localStorage.setItem('ft_lang', updated.language || 'en');
      document.documentElement.setAttribute('data-theme', updated.theme);
      toast.success(T('settings_saved'));
    } catch { toast.error(T('settings_fail')); }
    finally { setSaving(false); }
  };

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">{T('settings_title')}</h1>
      </div>
      <div className="page-content" style={{ maxWidth: 560 }}>
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>{T('settings_profile')}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">{T('settings_display_name')}</label>
              <input className="form-input" value={form.name} onChange={set('name')} />
            </div>
            <div className="form-group">
              <label className="form-label">{T('settings_email')}</label>
              <input className="form-input" value={user?.email || ''} disabled style={{ opacity: 0.5 }} />
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>{T('settings_preferences')}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">{T('settings_currency')}</label>
              <select className="form-select" value={form.currency} onChange={set('currency')}>
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">{T('settings_language')}</label>
              <select className="form-select" value={form.language} onChange={set('language')}>
                {LANGUAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">{T('settings_theme')}</label>
              <div style={{ display: 'flex', gap: 10 }}>
                {[['dark', T('settings_dark'), Moon], ['light', T('settings_light'), Sun]].map(([v, l, Icon]) => (
                  <button key={v} type="button"
                    className={`btn ${form.theme === v ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setForm(f => ({ ...f, theme: v }))}>
                    <Icon size={14} /> {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>{T('settings_data')}</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>{T('settings_export_desc')}</p>
          <button className="btn btn-secondary" onClick={() => setShowExport(true)}>
            <Download size={14} /> {T('settings_export_btn')}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between' }}>
          <button className="btn btn-danger" onClick={handleLogout}>
            <LogOut size={14} /> {T('settings_signout')}
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <><Save size={14} /> {T('settings_save')}</>}
          </button>
        </div>
      </div>
      {showExport && <ExportModal onClose={() => setShowExport(false)} />}
    </>
  );
}