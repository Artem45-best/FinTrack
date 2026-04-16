import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Lock,
  ShoppingCart, Utensils, Coffee, Pizza, Store, Package,
  Car, Navigation, Fuel, Bus, Train, Plane, Bike,
  Key, Zap, Wifi, Phone, Hammer, Sofa,
  Shirt, ShoppingBag, Sparkles,
  HeartPulse, Pill, Dumbbell, Trophy, Scissors,
  Film, Music, BookOpen, Tv, Repeat, Ticket, Bed,
  GraduationCap, Laptop, Briefcase, Building, Wrench,
  TrendingUp, Percent, Banknote, CreditCard, Wallet,
  PiggyBank, Receipt, ShieldCheck, Tag, RefreshCw,
  Baby, PawPrint, Gift, Heart, Star, Package2,
  MoreHorizontal, PlusCircle, Home, Landmark,
  Gamepad2, Smartphone, Monitor, Headphones, Camera,
  Watch, Gem, Droplets, Thermometer, Code, Megaphone,
  BarChart3
} from 'lucide-react';
import toast from 'react-hot-toast';
import { finApi } from '../utils/api';
import { useT } from '../hooks/useT';
import * as LucideIcons from 'lucide-react';

// Безопасный маппинг иконок — только те что точно есть в lucide-react
const ICON_COMPONENTS = {
  'shopping-cart': ShoppingCart,
  'utensils': Utensils,
  'coffee': Coffee,
  'pizza': Pizza,
  'store': Store,
  'package': Package,
  'car': Car,
  'navigation': Navigation,
  'fuel': Fuel,
  'bus': Bus,
  'train': Train,
  'plane': Plane,
  'bike': Bike,
  'key': Key,
  'zap': Zap,
  'wifi': Wifi,
  'phone': Phone,
  'hammer': Hammer,
  'sofa': Sofa,
  'shirt': Shirt,
  'shopping-bag': ShoppingBag,
  'sparkles': Sparkles,
  'heart-pulse': HeartPulse,
  'pill': Pill,
  'dumbbell': Dumbbell,
  'trophy': Trophy,
  'scissors': Scissors,
  'film': Film,
  'music': Music,
  'book-open': BookOpen,
  'tv': Tv,
  'repeat': Repeat,
  'ticket': Ticket,
  'bed': Bed,
  'graduation-cap': GraduationCap,
  'laptop': Laptop,
  'briefcase': Briefcase,
  'building': Building,
  'building-2': Building,
  'wrench': Wrench,
  'trending-up': TrendingUp,
  'percent': Percent,
  'banknote': Banknote,
  'credit-card': CreditCard,
  'wallet': Wallet,
  'piggy-bank': PiggyBank,
  'receipt': Receipt,
  'shield-check': ShieldCheck,
  'tag': Tag,
  'refresh-cw': RefreshCw,
  'baby': Baby,
  'paw-print': PawPrint,
  'gift': Gift,
  'heart': Heart,
  'star': Star,
  'more-horizontal': MoreHorizontal,
  'plus-circle': PlusCircle,
  'home': Home,
  'landmark': Landmark,
  'gamepad-2': Gamepad2,
  'smartphone': Smartphone,
  'monitor': Monitor,
  'headphones': Headphones,
  'camera': Camera,
  'watch': Watch,
  'gem': Gem,
  'droplets': Droplets,
  'thermometer': Thermometer,
  'code': Code,
  'bar-chart': BarChart3,
};

// Маппинг системных категорий на иконки
const SYSTEM_ICON_MAP = {
  'Продукты': 'shopping-cart',
  'Рестораны': 'utensils',
  'Кофе': 'coffee',
  'Фастфуд': 'pizza',
  'Супермаркет': 'shopping-cart',
  'Онлайн-покупки': 'package',
  'Транспорт': 'car',
  'Такси': 'navigation',
  'Бензин': 'fuel',
  'Общественный транспорт': 'bus',
  'Аренда': 'key',
  'Коммунальные услуги': 'zap',
  'Интернет': 'wifi',
  'Телефон': 'phone',
  'Ремонт': 'hammer',
  'Мебель': 'sofa',
  'Одежда': 'shirt',
  'Обувь': 'shopping-bag',
  'Красота': 'sparkles',
  'Здоровье': 'heart-pulse',
  'Лекарства': 'pill',
  'Спорт': 'dumbbell',
  'Развлечения': 'film',
  'Кино': 'film',
  'Музыка': 'music',
  'Игры': 'gamepad-2',
  'Книги': 'book-open',
  'Образование': 'graduation-cap',
  'Страхование': 'shield-check',
  'Налоги': 'receipt',
  'Банковские комиссии': 'banknote',
  'Подписки': 'repeat',
  'Путешествия': 'plane',
  'Отели': 'bed',
  'Подарки': 'gift',
  'Благотворительность': 'heart',
  'Домашние животные': 'paw-print',
  'Электроника': 'smartphone',
  'Магазин': 'shopping-bag',
  'Другое': 'more-horizontal',
  // Доходы
  'Зарплата': 'briefcase',
  'Фриланс': 'laptop',
  'Бизнес': 'building',
  'Инвестиции': 'trending-up',
  'Дивиденды': 'percent',
  'Продажа': 'tag',
  'Подарок': 'gift',
  'Возврат': 'refresh-cw',
  'Кэшбэк': 'credit-card',
  'Премия': 'trophy',
  'Пенсия': 'piggy-bank',
  'Стипендия': 'graduation-cap',
};

const ICON_LIST = [
  { name: 'utensils',       label: 'Ресторан' },
  { name: 'shopping-cart',  label: 'Продукты' },
  { name: 'coffee',         label: 'Кофе' },
  { name: 'pizza',          label: 'Пицца' },
  { name: 'car',            label: 'Авто' },
  { name: 'bus',            label: 'Автобус' },
  { name: 'train',          label: 'Поезд' },
  { name: 'plane',          label: 'Самолёт' },
  { name: 'navigation',     label: 'Такси' },
  { name: 'bike',           label: 'Велосипед' },
  { name: 'fuel',           label: 'Бензин' },
  { name: 'shopping-bag',   label: 'Шоппинг' },
  { name: 'shirt',          label: 'Одежда' },
  { name: 'smartphone',     label: 'Электроника' },
  { name: 'headphones',     label: 'Аудио' },
  { name: 'camera',         label: 'Фото' },
  { name: 'watch',          label: 'Часы' },
  { name: 'gem',            label: 'Ювелирка' },
  { name: 'store',          label: 'Магазин' },
  { name: 'heart-pulse',    label: 'Медицина' },
  { name: 'pill',           label: 'Аптека' },
  { name: 'dumbbell',       label: 'Спортзал' },
  { name: 'trophy',         label: 'Спорт' },
  { name: 'scissors',       label: 'Салон' },
  { name: 'sparkles',       label: 'Спа' },
  { name: 'home',           label: 'Жильё' },
  { name: 'landmark',       label: 'Ипотека' },
  { name: 'zap',            label: 'Коммунальные' },
  { name: 'wifi',           label: 'Интернет' },
  { name: 'phone',          label: 'Связь' },
  { name: 'hammer',         label: 'Ремонт' },
  { name: 'sofa',           label: 'Мебель' },
  { name: 'key',            label: 'Аренда' },
  { name: 'droplets',       label: 'Вода' },
  { name: 'film',           label: 'Кино' },
  { name: 'music',          label: 'Музыка' },
  { name: 'gamepad-2',      label: 'Игры' },
  { name: 'book-open',      label: 'Книги' },
  { name: 'tv',             label: 'ТВ' },
  { name: 'repeat',         label: 'Подписки' },
  { name: 'ticket',         label: 'Концерт' },
  { name: 'bed',            label: 'Отель' },
  { name: 'graduation-cap', label: 'Учёба' },
  { name: 'laptop',         label: 'Работа' },
  { name: 'briefcase',      label: 'Офис' },
  { name: 'code',           label: 'IT' },
  { name: 'wrench',         label: 'Мастер' },
  { name: 'building',       label: 'Бизнес' },
  { name: 'trending-up',    label: 'Инвестиции' },
  { name: 'percent',        label: 'Дивиденды' },
  { name: 'banknote',       label: 'Банк' },
  { name: 'credit-card',    label: 'Карта' },
  { name: 'wallet',         label: 'Кошелёк' },
  { name: 'piggy-bank',     label: 'Копилка' },
  { name: 'receipt',        label: 'Квитанция' },
  { name: 'shield-check',   label: 'Страховка' },
  { name: 'tag',            label: 'Тег' },
  { name: 'refresh-cw',     label: 'Кэшбэк' },
  { name: 'baby',           label: 'Дети' },
  { name: 'paw-print',      label: 'Животные' },
  { name: 'gift',           label: 'Подарок' },
  { name: 'heart',          label: 'Благотворит.' },
  { name: 'star',           label: 'Премия' },
  { name: 'package',        label: 'Посылка' },
  { name: 'more-horizontal', label: 'Другое' },
  { name: 'plus-circle',    label: 'Добавить' },
];

const COLORS = [
  '#EF4444','#F97316','#F59E0B','#EAB308','#84CC16',
  '#10B981','#14B8A6','#06B6D4','#0EA5E9','#3B82F6',
  '#6366F1','#8B5CF6','#A855F7','#EC4899','#F43F5E',
  '#64748B','#78716C','#6B7280','#D97706','#059669',
];

function DynIcon({ name, size = 18, color }) {
  const IconComponent = ICON_COMPONENTS[name];
  if (IconComponent) return <IconComponent size={size} color={color} />;
  // Запасной вариант через lucide
  const key = (name || 'tag').split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
  const FallbackIcon = LucideIcons[key] || Tag;
  return <FallbackIcon size={size} color={color} />;
}

function getSystemIcon(cat) {
  return SYSTEM_ICON_MAP[cat.name] || 'tag';
}

function CategoryModal({ cat, type, onClose, onSaved }) {
  const [form, setForm] = useState({
    name:  cat?.name  || '',
    icon:  cat?.icon  || 'tag',
    color: cat?.color || '#6366F1',
    type:  cat?.type  || type || 'expense',
  });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const filtered = ICON_LIST.filter(i =>
    i.label.toLowerCase().includes(search.toLowerCase()) ||
    i.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Введите название');
    setLoading(true);
    try {
      if (cat) { await finApi.updateCategory(cat.id, form); toast.success('Категория обновлена'); }
      else { await finApi.createCategory(form); toast.success('Категория создана'); }
      onSaved(); onClose();
    } catch (err) {
      toast.error(err?.error || 'Ошибка сохранения');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 560, maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <h3 className="modal-title">{cat ? 'Редактировать категорию' : 'Новая категория'}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16, overflow: 'hidden', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: form.color + '25', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <DynIcon name={form.icon} size={24} color={form.color} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: form.name ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {form.name || 'Название категории'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                {form.type === 'expense' ? 'Расход' : 'Доход'}
              </div>
            </div>
          </div>

          {!cat && (
            <div className="tab-group">
              <button type="button" className={`tab-btn${form.type === 'expense' ? ' active' : ''}`} onClick={() => setForm(f => ({ ...f, type: 'expense' }))}>Расход</button>
              <button type="button" className={`tab-btn${form.type === 'income' ? ' active' : ''}`} onClick={() => setForm(f => ({ ...f, type: 'income' }))}>Доход</button>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Название</label>
            <input className="form-input" placeholder="напр. Спортзал" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required autoFocus />
          </div>

          <div className="form-group">
            <label className="form-label">Цвет</label>
            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
              {COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                  style={{ width: 28, height: 28, borderRadius: '50%', background: c, cursor: 'pointer', border: form.color === c ? '3px solid var(--text-primary)' : '2px solid transparent', boxShadow: form.color === c ? `0 0 0 2px var(--bg-surface), 0 0 0 4px ${c}` : 'none', transition: 'all 0.15s' }} />
              ))}
            </div>
          </div>

          <div className="form-group" style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <label className="form-label">Иконка</label>
            <input className="form-input" placeholder="Поиск иконки..." value={search} onChange={e => setSearch(e.target.value)} style={{ marginBottom: 8 }} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 4, overflowY: 'auto', maxHeight: 220, padding: '4px 2px' }}>
              {filtered.map(ic => (
                <button key={ic.name} type="button" title={ic.label}
                  onClick={() => setForm(f => ({ ...f, icon: ic.name }))}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, padding: '7px 4px', borderRadius: 8, border: 'none', cursor: 'pointer', background: form.icon === ic.name ? form.color + '30' : 'var(--bg-elevated)', outline: form.icon === ic.name ? `2px solid ${form.color}` : '2px solid transparent', transition: 'all 0.12s' }}>
                  <DynIcon name={ic.name} size={16} color={form.icon === ic.name ? form.color : 'var(--text-secondary)'} />
                  <span style={{ fontSize: 9, color: form.icon === ic.name ? form.color : 'var(--text-muted)', textAlign: 'center', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>{ic.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Отмена</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : cat ? 'Сохранить' : 'Создать категорию'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CategoryCard({ cat, isSystem, onEdit, onDelete }) {
  const iconName = isSystem ? getSystemIcon(cat) : (cat.icon || 'tag');
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, position: 'relative', transition: 'all 0.15s', overflow: 'hidden' }}
      onMouseEnter={e => { if (!isSystem) e.currentTarget.style.borderColor = cat.color + '80'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: cat.color, borderRadius: '3px 0 0 3px' }} />
      <div style={{ width: 38, height: 38, borderRadius: 10, background: cat.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <DynIcon name={iconName} size={18} color={cat.color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cat.name}</div>
        {isSystem && <div style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3, marginTop: 1 }}><Lock size={8} /> Системная</div>}
      </div>
      {!isSystem && (
        <div style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onEdit}><Pencil size={12} /></button>
          <button className="btn btn-danger btn-icon btn-sm" onClick={onDelete}><Trash2 size={12} /></button>
        </div>
      )}
    </div>
  );
}

export default function CategoriesPage() {
  const T = useT();
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editCat, setEditCat] = useState(null);
  const [defaultType, setDefaultType] = useState('expense');
  const [activeTab, setActiveTab] = useState('expense');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { const cats = await finApi.categories(); setCategories(cats); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить категорию? Транзакции останутся без категории.')) return;
    try { await finApi.deleteCategory(id); toast.success('Категория удалена'); load(); }
    catch (err) { toast.error(err?.error || 'Нельзя удалить системную категорию'); }
  };

  const handleAdd = (type) => { setDefaultType(type); setEditCat(null); setShowModal(true); };
  const userCats   = categories.filter(c => c.user_id !== null && c.type === activeTab);
  const systemCats = categories.filter(c => c.user_id === null  && c.type === activeTab);
  const userAll    = categories.filter(c => c.user_id !== null);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Категории</h1>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>Управление категориями доходов и расходов</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleAdd(activeTab)}><Plus size={15} /> Новая категория</button>
      </div>

      <div className="page-content">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
          <div className="stat-card"><div className="stat-label">Всего категорий</div><div className="stat-value" style={{ fontSize: 26 }}>{categories.length}</div></div>
          <div className="stat-card"><div className="stat-label">Мои расходы</div><div className="stat-value" style={{ fontSize: 26, color: 'var(--red)' }}>{userAll.filter(c=>c.type==='expense').length}</div></div>
          <div className="stat-card"><div className="stat-label">Мои доходы</div><div className="stat-value" style={{ fontSize: 26, color: 'var(--green)' }}>{userAll.filter(c=>c.type==='income').length}</div></div>
        </div>

        <div className="tab-group" style={{ marginBottom: 20, width: 'fit-content' }}>
          <button className={`tab-btn${activeTab === 'expense' ? ' active' : ''}`} onClick={() => setActiveTab('expense')}>Расходы ({categories.filter(c=>c.type==='expense').length})</button>
          <button className={`tab-btn${activeTab === 'income' ? ' active' : ''}`} onClick={() => setActiveTab('income')}>Доходы ({categories.filter(c=>c.type==='income').length})</button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" style={{ width: 28, height: 28 }} /></div>
        ) : (
          <>
            {userCats.length > 0 && (
              <div style={{ marginBottom: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div className="section-title" style={{ margin: 0 }}>⭐ Мои категории</div>
                  <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent)', fontSize: 12 }} onClick={() => handleAdd(activeTab)}><Plus size={12} /> Добавить</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                  {userCats.map(cat => (
                    <CategoryCard key={cat.id} cat={cat} isSystem={false}
                      onEdit={() => { setEditCat(cat); setShowModal(true); }}
                      onDelete={() => handleDelete(cat.id)} />
                  ))}
                  <div onClick={() => handleAdd(activeTab)}
                    style={{ border: '2px dashed var(--border)', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px 16px', cursor: 'pointer', gap: 6, minHeight: 90 }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                    <Plus size={20} color="var(--text-muted)" />
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Добавить</span>
                  </div>
                </div>
              </div>
            )}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div className="section-title" style={{ margin: 0 }}>
                  <Lock size={11} style={{ display: 'inline', marginRight: 5, verticalAlign: 'middle' }} />Встроенные категории
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', padding: '2px 7px', borderRadius: 'var(--radius-full)' }}>Только чтение</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                {systemCats.map(cat => <CategoryCard key={cat.id} cat={cat} isSystem={true} onEdit={null} onDelete={null} />)}
              </div>
              {userCats.length === 0 && (
                <div className="info-box" style={{ marginTop: 20 }}>
                  <Plus size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>Нажмите <strong>«Новая категория»</strong> — ваши категории будут первыми при добавлении транзакций.</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {showModal && (
        <CategoryModal cat={editCat} type={defaultType}
          onClose={() => { setShowModal(false); setEditCat(null); }}
          onSaved={load} />
      )}
    </>
  );
}