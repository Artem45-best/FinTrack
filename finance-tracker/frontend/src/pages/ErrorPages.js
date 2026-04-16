import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft, WifiOff, ServerCrash, ShieldAlert, RefreshCw } from 'lucide-react';

/* ─── Анимированный фон с частицами ───────────────────────────── */
function Particles() {
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
      {[...Array(18)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          width:  `${Math.random() * 3 + 1}px`,
          height: `${Math.random() * 3 + 1}px`,
          borderRadius: '50%',
          background: i % 3 === 0 ? 'var(--accent)' : i % 3 === 1 ? 'var(--green)' : 'var(--blue)',
          opacity: Math.random() * 0.35 + 0.1,
          left:  `${Math.random() * 100}%`,
          top:   `${Math.random() * 100}%`,
          animation: `float-particle ${Math.random() * 8 + 6}s ease-in-out infinite`,
          animationDelay: `${Math.random() * 5}s`,
        }} />
      ))}
      <style>{`
        @keyframes float-particle {
          0%, 100% { transform: translateY(0px) translateX(0px); }
          33%  { transform: translateY(-30px) translateX(15px); }
          66%  { transform: translateY(15px) translateX(-20px); }
        }
      `}</style>
    </div>
  );
}

/* ─── Орбитальный глоб ─────────────────────────────────────────── */
function GlowOrb({ color = 'var(--accent)', size = 300, opacity = 0.12, style = {} }) {
  return (
    <div style={{
      position: 'fixed',
      width: size, height: size,
      borderRadius: '50%',
      background: color,
      filter: `blur(${size * 0.35}px)`,
      opacity,
      pointerEvents: 'none',
      zIndex: 0,
      ...style,
    }} />
  );
}

/* ─── Базовая обёртка страницы ошибки ─────────────────────────── */
function ErrorLayout({ code, icon: Icon, iconColor, title, subtitle, hint, actions, children }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setTimeout(() => setMounted(true), 50); }, []);

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-base)', position: 'relative', overflow: 'hidden',
      fontFamily: 'DM Sans, sans-serif', padding: '20px',
    }}>
      <Particles />
      <GlowOrb color="var(--accent)" style={{ top: '-100px', right: '-100px' }} />
      <GlowOrb color="var(--blue)"   size={200} opacity={0.08} style={{ bottom: '-60px', left: '-60px' }} />

      <div style={{
        position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 500,
        opacity: mounted ? 1 : 0,
        transform: mounted ? 'translateY(0)' : 'translateY(24px)',
        transition: 'opacity 0.5s ease, transform 0.5s ease',
      }}>
        {/* Большая цифра кода */}
        <div style={{
          fontFamily: 'Syne, sans-serif', fontSize: 'clamp(80px, 20vw, 140px)',
          fontWeight: 800, lineHeight: 1, letterSpacing: '-4px',
          background: `linear-gradient(135deg, var(--text-primary) 0%, var(--text-muted) 100%)`,
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          userSelect: 'none', marginBottom: 8,
        }}>
          {code}
        </div>

        {/* Иконка */}
        <div style={{
          width: 72, height: 72, borderRadius: 20,
          background: iconColor + '18',
          border: `1px solid ${iconColor}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 24px',
          boxShadow: `0 0 40px ${iconColor}22`,
          animation: 'pulse-icon 3s ease-in-out infinite',
        }}>
          <Icon size={34} color={iconColor} strokeWidth={1.5} />
        </div>

        {/* Заголовок */}
        <h1 style={{
          fontFamily: 'Syne, sans-serif', fontSize: 'clamp(20px, 4vw, 26px)',
          fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12, letterSpacing: '-0.5px',
        }}>
          {title}
        </h1>

        {/* Подзаголовок */}
        <p style={{
          fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7,
          marginBottom: hint ? 8 : 32, maxWidth: 380, margin: '0 auto',
        }}>
          {subtitle}
        </p>

        {hint && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'var(--bg-elevated)', border: '1px solid var(--border)',
            borderRadius: 10, padding: '8px 14px', fontSize: 12,
            color: 'var(--text-muted)', marginBottom: 32, marginTop: 12,
          }}>
            <span style={{ fontSize: 14 }}>💡</span>
            {hint}
          </div>
        )}

        {children}

        {/* Кнопки */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: hint ? 0 : -16 }}>
          {actions}
        </div>
      </div>

      <style>{`
        @keyframes pulse-icon {
          0%, 100% { box-shadow: 0 0 40px ${iconColor}22; }
          50%       { box-shadow: 0 0 60px ${iconColor}44; }
        }
      `}</style>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   404 — Страница не найдена
══════════════════════════════════════════════════════════════════ */
export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <ErrorLayout
      code="404"
      icon={ShieldAlert}
      iconColor="var(--accent)"
      title="Страница не найдена"
      subtitle="Похоже, эта страница улетела в другую галактику. Проверьте адрес или вернитесь домой."
      hint="Возможно, ссылка устарела или была удалена"
      actions={[
        <button key="home" className="btn btn-primary" onClick={() => navigate('/')}
          style={{ gap: 8, padding: '10px 22px', fontSize: 14 }}>
          <Home size={16} /> На главную
        </button>,
        <button key="back" className="btn btn-secondary" onClick={() => navigate(-1)}
          style={{ gap: 8, padding: '10px 22px', fontSize: 14 }}>
          <ArrowLeft size={16} /> Назад
        </button>,
      ]}
    />
  );
}

/* ══════════════════════════════════════════════════════════════════
   Нет интернета
══════════════════════════════════════════════════════════════════ */
export function OfflinePage() {
  const [checking, setChecking] = useState(false);
  const [dots, setDots]         = useState('');
  const navigate = useNavigate();

  // Анимация точек
  useEffect(() => {
    const t = setInterval(() => setDots(d => d.length >= 3 ? '' : d + '.'), 500);
    return () => clearInterval(t);
  }, []);

  const handleRetry = async () => {
    setChecking(true);
    await new Promise(r => setTimeout(r, 1200));
    setChecking(false);
    if (navigator.onLine) navigate('/');
  };

  return (
    <ErrorLayout
      code="—"
      icon={WifiOff}
      iconColor="var(--amber)"
      title="Нет подключения"
      subtitle="Не удаётся подключиться к серверу. Проверьте интернет-соединение и попробуйте снова."
      hint="Приложение работает только с активным интернетом"
      actions={[
        <button key="retry" className="btn btn-primary" onClick={handleRetry} disabled={checking}
          style={{ gap: 8, padding: '10px 22px', fontSize: 14 }}>
          {checking
            ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Проверяем{dots}</>
            : <><RefreshCw size={16} /> Повторить</>}
        </button>,
      ]}
    >
      {/* Статус индикатор */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        marginBottom: 24, fontSize: 12, color: 'var(--text-muted)',
      }}>
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          background: 'var(--red)', animation: 'blink 1.2s ease-in-out infinite',
        }} />
        Офлайн
      </div>
      <style>{`
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
      `}</style>
    </ErrorLayout>
  );
}

/* ══════════════════════════════════════════════════════════════════
   500 — Ошибка сервера
══════════════════════════════════════════════════════════════════ */
export function ServerErrorPage({ message }) {
  const navigate = useNavigate();
  return (
    <ErrorLayout
      code="500"
      icon={ServerCrash}
      iconColor="var(--red)"
      title="Ошибка сервера"
      subtitle={message || 'Что-то пошло не так на нашей стороне. Мы уже работаем над исправлением.'}
      hint="Попробуйте обновить страницу через несколько минут"
      actions={[
        <button key="reload" className="btn btn-primary" onClick={() => window.location.reload()}
          style={{ gap: 8, padding: '10px 22px', fontSize: 14 }}>
          <RefreshCw size={16} /> Обновить страницу
        </button>,
        <button key="home" className="btn btn-secondary" onClick={() => navigate('/')}
          style={{ gap: 8, padding: '10px 22px', fontSize: 14 }}>
          <Home size={16} /> На главную
        </button>,
      ]}
    />
  );
}

/* ══════════════════════════════════════════════════════════════════
   Дефолтный экспорт — 404
══════════════════════════════════════════════════════════════════ */
export default NotFoundPage;