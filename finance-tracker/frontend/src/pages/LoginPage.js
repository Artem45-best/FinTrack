import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { PiggyBank, Mail, Lock, User, Globe } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { t } from '../utils/i18n';
import { detectLanguage, LANG_OPTIONS } from '../utils/detectLang';

function useGoogleScript() {
  const [ready, setReady] = useState(!!(window.google && window.google.accounts && window.google.accounts.id));

  useEffect(() => {
    if (window.google && window.google.accounts) { setReady(true); return; }
    const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;
    if (!GOOGLE_CLIENT_ID) return;

    const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
    if (existing) {
      if (window.google) { setReady(true); return; }
      existing.addEventListener('load', () => setReady(true));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => { setReady(true); };
    document.head.appendChild(script);
  }, []);

  return ready;
}

function GoogleButton({ onCredential, disabled }) {
  const divRef = useRef(null);
  const googleReady = useGoogleScript();
  const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;
  const initialized = useRef(false);

  useEffect(() => {
    if (!googleReady || !divRef.current || !window.google || initialized.current) return;
    initialized.current = true;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => { if (response.credential) onCredential(response.credential); },
      ux_mode: 'popup',
      auto_select: false,
    });

    divRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(divRef.current, {
      theme: 'filled_black',
      size: 'large',
      width: 368,
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'left',
    });
  }, [googleReady, GOOGLE_CLIENT_ID, onCredential]);

  // Re-render when onCredential changes (mode switch)
  useEffect(() => {
    initialized.current = false;
  }, [onCredential]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <div style={{ padding: '10px 14px', borderRadius: 10, background: 'var(--bg-overlay)', border: '1px dashed var(--border-strong)', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.6 }}>
        ⚙️ Добавьте <code style={{ background: 'var(--bg-base)', padding: '1px 4px', borderRadius: 3 }}>REACT_APP_GOOGLE_CLIENT_ID</code> в <code style={{ background: 'var(--bg-base)', padding: '1px 4px', borderRadius: 3 }}>frontend/.env</code> и перезапустите фронтенд
      </div>
    );
  }

  if (!googleReady) {
    return (
      <div style={{ height: 44, borderRadius: 4, background: 'var(--bg-overlay)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 13, color: 'var(--text-muted)' }}>
        <div className="spinner" style={{ width: 14, height: 14 }} />
        Загружаем Google…
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', opacity: disabled ? 0.6 : 1, transition: 'opacity 0.2s' }}>
      <div ref={divRef} style={{ width: '100%', minHeight: 44 }} />
      {disabled && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', borderRadius: 4 }}>
          <div className="spinner" style={{ width: 18, height: 18 }} />
        </div>
      )}
    </div>
  );
}

function Divider({ label = 'или' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '6px 0' }}>
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.5px', textTransform: 'uppercase' }}>{label}</span>
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
    </div>
  );
}

export default function LoginPage() {
  const urlMode = new URLSearchParams(window.location.search).get('mode');
  const [mode, setMode] = useState(urlMode === 'register' ? 'register' : 'login');
  const detectedLang = detectLanguage();
  const [lang, setLang] = useState(detectedLang);
  const T = (key) => t(lang, key);
  const [form, setForm] = useState({ email: '', password: '', name: '', language: detectedLang });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const { login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleLangChange = (code) => {
    setLang(code); setForm(f => ({ ...f, language: code }));
    localStorage.setItem('ft_lang', code); setShowLangPicker(false);
  };

  const handleSubmit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      if (mode === 'login') {
        const user = await login(form.email, form.password);
        localStorage.setItem('ft_lang', user.language || lang);
      } else {
        await register(form.email, form.password, form.name, form.language);
        localStorage.setItem('ft_lang', form.language);
      }
      navigate('/app');
    } catch (err) { toast.error(err.error || T('common_error')); }
    finally { setLoading(false); }
  };

  const handleGoogleCredential = useCallback(async (credential) => {
    setGoogleLoading(true);
    try {
      await loginWithGoogle(credential);
      toast.success('Добро пожаловать! 👋');
      navigate('/app');
    } catch (err) { toast.error(err.error || 'Ошибка Google авторизации'); }
    finally { setGoogleLoading(false); }
  }, [loginWithGoogle, navigate]);

  const fillDemo = () => setForm(f => ({ ...f, email: 'demo@fintrack.app', password: 'demo123' }));
  const currentLang = LANG_OPTIONS.find(l => l.code === lang) || LANG_OPTIONS[0];

  return (
    <div className="auth-page" style={{ background: 'var(--bg-base)' }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)', textDecoration: 'none' }}>
            ← {T('auth_back')}
          </Link>
          <div style={{ position: 'relative' }}>
            <button onClick={() => setShowLangPicker(v => !v)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontFamily: 'DM Sans', fontSize: 13, cursor: 'pointer' }}>
              <Globe size={13} />{currentLang.flag} {currentLang.label}
            </button>
            {showLangPicker && (
              <div style={{ position: 'absolute', right: 0, top: '110%', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 6, zIndex: 100, minWidth: 160, boxShadow: 'var(--shadow-lg)' }}>
                {LANG_OPTIONS.map(l => (
                  <button key={l.code} onClick={() => handleLangChange(l.code)}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 12px', borderRadius: 8, border: 'none', background: lang === l.code ? 'var(--accent-light)' : 'transparent', color: lang === l.code ? 'var(--accent)' : 'var(--text-primary)', fontFamily: 'DM Sans', fontSize: 13, cursor: 'pointer', textAlign: 'left' }}>
                    <span style={{ fontSize: 16 }}>{l.flag}</span>{l.label}
                    {lang === l.code && <span style={{ marginLeft: 'auto', fontSize: 11 }}>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 28 }}>
          <div className="sidebar-logo-icon" style={{ width: 48, height: 48 }}><PiggyBank size={24} color="white" /></div>
          <span style={{ fontFamily: 'Syne', fontSize: 26, fontWeight: 800, letterSpacing: -1, color: 'var(--text-primary)' }}>FinTrack</span>
        </div>

        <div className="auth-card">
          <div className="tab-group" style={{ marginBottom: 22 }}>
            <button className={`tab-btn${mode === 'login' ? ' active' : ''}`} onClick={() => setMode('login')}>{T('auth_signin')}</button>
            <button className={`tab-btn${mode === 'register' ? ' active' : ''}`} onClick={() => setMode('register')}>{T('auth_create')}</button>
          </div>

          <div style={{ marginBottom: 14 }}>
            <GoogleButton onCredential={handleGoogleCredential} disabled={googleLoading} />
          </div>

          <Divider label={T('auth_or') || 'или'} />

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 6 }}>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label">{T('auth_name')}</label>
                <div className="search-wrap">
                  <User size={14} className="search-icon" />
                  <input className="form-input" style={{ paddingLeft: 34 }} placeholder={T('auth_name_placeholder')} value={form.name} onChange={set('name')} required />
                </div>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">{T('auth_email')}</label>
              <div className="search-wrap">
                <Mail size={14} className="search-icon" />
                <input className="form-input" style={{ paddingLeft: 34 }} type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} required />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">{T('auth_password')}</label>
              <div className="search-wrap">
                <Lock size={14} className="search-icon" />
                <input className="form-input" style={{ paddingLeft: 34 }} type="password" placeholder="••••••••" value={form.password} onChange={set('password')} required />
              </div>
            </div>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Globe size={12} /> {T('settings_language')}
                </label>
                <select className="form-select" value={form.language} onChange={e => handleLangChange(e.target.value)}>
                  {LANG_OPTIONS.map(l => <option key={l.code} value={l.code}>{l.flag} {l.label}</option>)}
                </select>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{T('auth_lang_hint')}</p>
              </div>
            )}
            <button className="btn btn-primary btn-lg" type="submit" disabled={loading || googleLoading} style={{ marginTop: 4 }}>
              {loading ? <span className="spinner" /> : mode === 'login' ? T('auth_signin') : T('auth_create')}
            </button>
          </form>

          {mode === 'login' && (
            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <button className="btn btn-ghost btn-sm" onClick={fillDemo} style={{ fontSize: 12, color: 'var(--accent)' }}>{T('auth_demo')}</button>
            </div>
          )}
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'var(--text-muted)' }}>{T('auth_privacy')}</p>
      </div>
      {showLangPicker && <div onClick={() => setShowLangPicker(false)} style={{ position: 'fixed', inset: 0, zIndex: 99 }} />}
    </div>
  );
}