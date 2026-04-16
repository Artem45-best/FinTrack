import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ArrowLeftRight, BarChart3, Target, Wallet,
  PiggyBank, RefreshCw, Settings, LogOut, TrendingUp,
  LayoutList, Menu, X, Plus, ChevronRight
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useT } from '../../hooks/useT';

const NAV_KEYS = [
  { to: '/app',                 key: 'nav_dashboard',    icon: LayoutDashboard, end: true },
  { to: '/app/transactions',    key: 'nav_transactions',  icon: ArrowLeftRight },
  { to: '/app/analytics',       key: 'nav_analytics',     icon: BarChart3 },
  { to: '/app/budgets',         key: 'nav_budgets',       icon: Target },
  { to: '/app/goals',           key: 'nav_goals',         icon: TrendingUp },
  { to: '/app/accounts',        key: 'nav_accounts',      icon: Wallet },
  { to: '/app/subscriptions',   key: 'nav_subscriptions', icon: RefreshCw },
  { to: '/app/categories',      key: 'nav_categories',    icon: LayoutList },
];

// Нижняя навигация — только 4 главных + кнопка «Ещё»
const BOTTOM_NAV = [
  { to: '/app',              key: 'nav_dashboard',   icon: LayoutDashboard, end: true },
  { to: '/app/transactions', key: 'nav_transactions', icon: ArrowLeftRight },
  { to: '/app/analytics',    key: 'nav_analytics',    icon: BarChart3 },
  { to: '/app/budgets',      key: 'nav_budgets',      icon: Target },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const T = useT();

  const handleLogout = () => { logout(); navigate('/login'); };

  const isActive = (to, end) => end ? location.pathname === to : location.pathname.startsWith(to);

  return (
    <div className="app-layout">
      {/* ── ДЕСКТОП САЙДБАР ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <PiggyBank size={18} color="white" />
          </div>
          <span className="sidebar-logo-text">FinTrack</span>
        </div>

        <div className="sidebar-section-label">Menu</div>
        <nav className="sidebar-nav">
          {NAV_KEYS.map(({ to, key, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
              <Icon size={16} className="nav-icon" />
              {T(key)}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/app/settings"
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <Settings size={16} /> {T('nav_settings')}
          </NavLink>
          <div className="nav-item" onClick={handleLogout}>
            <LogOut size={16} /> {T('nav_signout')}
          </div>
          <div style={{ padding: '8px 10px', marginTop: 4 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{user?.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user?.email}</div>
          </div>
        </div>
      </aside>

      {/* ── ОСНОВНОЙ КОНТЕНТ ── */}
      <main className="main-content">
        {/* Мобильный топбар */}
        <div className="mobile-top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="sidebar-logo-icon" style={{ width: 30, height: 30 }}>
              <PiggyBank size={15} color="white" />
            </div>
            <span style={{ fontFamily: 'Syne', fontSize: 16, fontWeight: 800 }}>FinTrack</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{user?.name}</div>
            <button
              className="btn btn-ghost btn-icon"
              onClick={() => setDrawerOpen(true)}
              style={{ width: 34, height: 34 }}
            >
              <Menu size={18} />
            </button>
          </div>
        </div>

        <Outlet />
      </main>

      {/* ── МОБИЛЬНАЯ НИЖНЯЯ НАВИГАЦИЯ ── */}
      <nav className="mobile-bottom-nav">
        {BOTTOM_NAV.map(({ to, key, icon: Icon, end }) => {
          const active = isActive(to, end);
          return (
            <button key={to} onClick={() => navigate(to)}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '6px 12px', background: 'none', border: 'none', cursor: 'pointer', flex: 1, color: active ? 'var(--accent)' : 'var(--text-muted)', transition: 'color 0.15s' }}>
              <div style={{ position: 'relative' }}>
                <Icon size={20} />
                {active && (
                  <div style={{ position: 'absolute', bottom: -6, left: '50%', transform: 'translateX(-50%)', width: 4, height: 4, borderRadius: '50%', background: 'var(--accent)' }} />
                )}
              </div>
              <span style={{ fontSize: 9, fontWeight: active ? 700 : 500, letterSpacing: 0.2 }}>
                {T(key).slice(0, 8)}
              </span>
            </button>
          );
        })}
        {/* Кнопка «Ещё» */}
        <button
          onClick={() => setDrawerOpen(true)}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '6px 12px', background: 'none', border: 'none', cursor: 'pointer', flex: 1, color: 'var(--text-muted)', transition: 'color 0.15s' }}>
          <Menu size={20} />
          <span style={{ fontSize: 9, fontWeight: 500 }}>Ещё</span>
        </button>
      </nav>

      {/* ── МОБИЛЬНЫЙ DRAWER (боковое меню) ── */}
      {drawerOpen && (
        <>
          {/* Оверлей */}
          <div onClick={() => setDrawerOpen(false)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 300, backdropFilter: 'blur(4px)' }} />

          {/* Сам drawer */}
          <div style={{
            position: 'fixed', top: 0, right: 0, bottom: 0, width: 280,
            background: 'var(--bg-surface)', borderLeft: '1px solid var(--border)',
            zIndex: 301, display: 'flex', flexDirection: 'column',
            animation: 'slideInRight 0.25s ease',
            paddingBottom: 'env(safe-area-inset-bottom)',
          }}>
            {/* Шапка drawer */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{user?.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user?.email}</div>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setDrawerOpen(false)}>
                <X size={18} />
              </button>
            </div>

            {/* Навигация */}
            <nav style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
              {NAV_KEYS.map(({ to, key, icon: Icon, end }) => {
                const active = isActive(to, end);
                return (
                  <button key={to}
                    onClick={() => { navigate(to); setDrawerOpen(false); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12, width: '100%',
                      padding: '11px 12px', borderRadius: 10, border: 'none',
                      background: active ? 'var(--accent-light)' : 'transparent',
                      color: active ? 'var(--accent)' : 'var(--text-secondary)',
                      fontFamily: 'DM Sans', fontSize: 14, fontWeight: 500,
                      cursor: 'pointer', textAlign: 'left', marginBottom: 2,
                      transition: 'all 0.15s',
                    }}>
                    <Icon size={17} />
                    <span style={{ flex: 1 }}>{T(key)}</span>
                    <ChevronRight size={14} style={{ opacity: 0.4 }} />
                  </button>
                );
              })}
            </nav>

            {/* Футер drawer */}
            <div style={{ padding: '12px', borderTop: '1px solid var(--border)' }}>
              <button onClick={() => { navigate('/app/settings'); setDrawerOpen(false); }}
                style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '10px 12px', borderRadius: 10, border: 'none', background: 'transparent', color: 'var(--text-secondary)', fontFamily: 'DM Sans', fontSize: 14, cursor: 'pointer', marginBottom: 4 }}>
                <Settings size={17} /> {T('nav_settings')}
              </button>
              <button onClick={handleLogout}
                style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '10px 12px', borderRadius: 10, border: 'none', background: 'var(--red-light)', color: 'var(--red)', fontFamily: 'DM Sans', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                <LogOut size={17} /> {T('nav_signout')}
              </button>
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
      `}</style>
    </div>
  );
}