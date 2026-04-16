import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AppLayout from './components/common/AppLayout';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import TransactionsPage from './pages/TransactionsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import BudgetsPage from './pages/BudgetsPage';
import GoalsPage from './pages/GoalsPage';
import AccountsPage from './pages/AccountsPage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import SettingsPage from './pages/SettingsPage';
import CategoriesPage from './pages/CategoriesPage';
import { NotFoundPage, OfflinePage } from './pages/ErrorPages';
import './index.css';
import { detectLanguage } from './utils/detectLang';

const initialLang = detectLanguage();
localStorage.setItem('ft_lang', initialLang);

// Отслеживание интернета
function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on  = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online',  on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}

// Спиннер на весь экран
function FullSpinner({ bg = 'var(--bg-base)' }) {
  return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: bg }}>
      <div className="spinner" style={{ width: 32, height: 32 }} />
    </div>
  );
}

// Только для авторизованных → иначе на /login
function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullSpinner />;
  return user ? children : <Navigate to="/login" replace />;
}

// Только для НЕавторизованных (/login) → если вошёл, то в /app
function AuthOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullSpinner bg="#0A0A0F" />;
  return user ? <Navigate to="/app" replace /> : children;
}

// Синхронизация темы
function ThemeSync() {
  const { user } = useAuth();
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', user?.theme || 'dark');
  }, [user?.theme]);
  return null;
}

export default function App() {
  const online = useOnlineStatus();
  if (!online) return <OfflinePage />;

  return (
    <AuthProvider>
      <BrowserRouter>
        <ThemeSync />
        <Toaster position="top-right" toastOptions={{
          style: {
            background: 'var(--bg-elevated)', color: 'var(--text-primary)',
            border: '1px solid var(--border)', fontFamily: 'DM Sans, sans-serif', fontSize: 13,
          },
          success: { iconTheme: { primary: 'var(--green)', secondary: 'white' } },
          error:   { iconTheme: { primary: 'var(--red)',   secondary: 'white' } },
        }} />
        <Routes>
          {/* Лендинг — виден всем, авторизованный тоже может его открыть */}
          <Route path="/" element={<LandingPage />} />

          {/* Страница входа/регистрации — только для НЕавторизованных */}
          <Route path="/login" element={<AuthOnly><LoginPage /></AuthOnly>} />

          {/* Приложение — только для авторизованных */}
          <Route path="/app" element={<Protected><AppLayout /></Protected>}>
            <Route index                  element={<Dashboard />} />
            <Route path="transactions"    element={<TransactionsPage />} />
            <Route path="analytics"       element={<AnalyticsPage />} />
            <Route path="budgets"         element={<BudgetsPage />} />
            <Route path="goals"           element={<GoalsPage />} />
            <Route path="accounts"        element={<AccountsPage />} />
            <Route path="subscriptions"   element={<SubscriptionsPage />} />
            <Route path="settings"        element={<SettingsPage />} />
            <Route path="categories"      element={<CategoriesPage />} />
          </Route>

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}