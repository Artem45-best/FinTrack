/**
 * SubscriptionToast.js
 * Красивое уведомление о ближайших платежах по подпискам.
 * Показывается один раз в день при первом входе.
 * Размещение: верхний правый угол, зелёная полоска-таймер снизу.
 *
 * Использование в Dashboard:
 *   import SubscriptionToast from '../components/common/SubscriptionToast';
 *   <SubscriptionToast />
 */

import React, { useEffect, useState, useRef } from 'react';
import { Bell, X, ChevronRight } from 'lucide-react';
import { finApi } from '../../utils/api';
import { formatCurrency, daysUntil } from '../../utils/format';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const DISPLAY_DURATION = 7000; // мс — сколько показывать
const DAYS_AHEAD = 7;          // предупреждаем за N дней

export default function SubscriptionToast() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [visible, setVisible]   = useState(false);
  const [leaving, setLeaving]   = useState(false);
  const [subs, setSubs]         = useState([]);
  const [progress, setProgress] = useState(100);
  const timerRef  = useRef(null);
  const animRef   = useRef(null);
  const startRef  = useRef(null);

  useEffect(() => {
    const today = new Date().toISOString().substring(0, 10);
    const key   = `ft_sub_toast_${user?.id}_${today}`;

    // Показываем только раз в день
    if (localStorage.getItem(key)) return;

    const check = async () => {
      try {
        const all = await finApi.subscriptions();
        const upcoming = all.filter(s => {
          if (!s.is_active) return false;
          const d = daysUntil(s.next_billing_date);
          return d !== null && d >= 0 && d <= DAYS_AHEAD;
        }).sort((a, b) => new Date(a.next_billing_date) - new Date(b.next_billing_date));

        if (upcoming.length === 0) return;

        setSubs(upcoming);

        // Небольшая задержка перед показом
        setTimeout(() => {
          setVisible(true);
          localStorage.setItem(key, '1');
          startRef.current = performance.now();
          runProgress();
        }, 1500);
      } catch (e) {
        // Тихо игнорируем
      }
    };

    check();
  }, [user?.id]);

  const runProgress = () => {
    const tick = (now) => {
      if (!startRef.current) return;
      const elapsed = now - startRef.current;
      const pct = Math.max(0, 100 - (elapsed / DISPLAY_DURATION) * 100);
      setProgress(pct);
      if (pct > 0) {
        animRef.current = requestAnimationFrame(tick);
      } else {
        dismiss();
      }
    };
    animRef.current = requestAnimationFrame(tick);
  };

  const dismiss = () => {
    setLeaving(true);
    cancelAnimationFrame(animRef.current);
    clearTimeout(timerRef.current);
    setTimeout(() => setVisible(false), 400);
  };

  if (!visible) return null;

  const totalAmount = subs.reduce((s, sub) => s + sub.amount, 0);
  const urgent = subs.filter(s => daysUntil(s.next_billing_date) <= 2);

  return (
    <div
      style={{
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 9999,
        width: 320,
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
        borderRadius: 16,
        boxShadow: '0 8px 40px rgba(0,0,0,0.4), 0 0 0 1px var(--border)',
        overflow: 'hidden',
        transform: leaving ? 'translateX(calc(100% + 24px))' : 'translateX(0)',
        opacity: leaving ? 0 : 1,
        transition: 'transform 0.4s cubic-bezier(0.4,0,0.2,1), opacity 0.4s ease',
        animation: !leaving ? 'toast-slide-in 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards' : undefined,
      }}
    >
      {/* Тело */}
      <div style={{ padding: '14px 16px 12px' }}>
        {/* Шапка */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: urgent.length > 0 ? 'var(--red-light)' : 'var(--amber-light)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 0 16px ${urgent.length > 0 ? 'rgba(255,77,106,0.3)' : 'rgba(255,178,55,0.3)'}`,
          }}>
            <Bell size={17} color={urgent.length > 0 ? 'var(--red)' : 'var(--amber)'} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)', marginBottom: 1 }}>
              {urgent.length > 0 ? '⚡ Срочно: скоро списание' : '📅 Ближайшие платежи'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {subs.length} {subs.length === 1 ? 'подписка' : subs.length < 5 ? 'подписки' : 'подписок'} · {formatCurrency(totalAmount, user?.currency)}
            </div>
          </div>
          <button
            onClick={dismiss}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, display: 'flex', flexShrink: 0 }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Список подписок */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {subs.slice(0, 3).map(sub => {
            const days = daysUntil(sub.next_billing_date);
            const isToday = days === 0;
            const isTomorrow = days === 1;
            return (
              <div key={sub.id} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'var(--bg-elevated)', borderRadius: 8, padding: '7px 10px',
                border: isToday ? '1px solid var(--red)30' : '1px solid transparent',
              }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 7, flexShrink: 0,
                  background: (sub.color || '#7C6EFA') + '22',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13,
                }}>
                  🔄
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {sub.name}
                  </div>
                  <div style={{ fontSize: 10, color: isToday ? 'var(--red)' : isTomorrow ? 'var(--amber)' : 'var(--text-muted)' }}>
                    {isToday ? '⚡ Сегодня' : isTomorrow ? '⏰ Завтра' : `Через ${days} дн.`}
                  </div>
                </div>
                <span style={{ fontFamily: 'DM Mono', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', flexShrink: 0 }}>
                  {formatCurrency(sub.amount, user?.currency)}
                </span>
              </div>
            );
          })}

          {subs.length > 3 && (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', padding: '2px 0' }}>
              + ещё {subs.length - 3}
            </div>
          )}
        </div>

        {/* Кнопка */}
        <button
          onClick={() => { dismiss(); navigate('/app/subscriptions'); }}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
            width: '100%', marginTop: 10, padding: '7px 12px',
            background: 'var(--accent-light)', border: '1px solid var(--accent)30',
            borderRadius: 8, color: 'var(--accent)', fontSize: 12, fontWeight: 600,
            cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--accent)22'}
          onMouseLeave={e => e.currentTarget.style.background = 'var(--accent-light)'}
        >
          Перейти к подпискам <ChevronRight size={13} />
        </button>
      </div>

      {/* Зелёная полоска-таймер */}
      <div style={{
        height: 3,
        background: 'var(--bg-elevated)',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: `${progress}%`,
          background: `linear-gradient(90deg, var(--green), #00F5A0)`,
          transition: 'width 0.1s linear',
          boxShadow: '0 0 8px var(--green)',
        }} />
      </div>

      <style>{`
        @keyframes toast-slide-in {
          from { transform: translateX(calc(100% + 24px)); opacity: 0; }
          to   { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}