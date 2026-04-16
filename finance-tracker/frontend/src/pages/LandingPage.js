import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { lt, getLandingLang } from '../utils/landingTranslations';
import { PiggyBank, TrendingUp, Target, Wallet, BarChart3, RefreshCw, ArrowRight, Check, ChevronDown } from 'lucide-react';

function useInView(threshold = 0.12) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

function Reveal({ children, delay = 0, direction = 'up' }) {
  const [ref, visible] = useInView();
  const transforms = { up: 'translateY(30px)', left: 'translateX(-40px)', right: 'translateX(40px)', scale: 'scale(0.94)' };
  return (
    <div ref={ref} style={{ opacity: visible ? 1 : 0, transform: visible ? 'none' : transforms[direction], transition: `opacity 0.6s ease ${delay}s, transform 0.6s ease ${delay}s` }}>
      {children}
    </div>
  );
}

function MockDashboard({ T }) {
  const c = T('currency');
  return (
    <div style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, padding: 20, boxShadow: '0 32px 80px rgba(0,0,0,0.5)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
        {['#FF5F57','#FFBD2E','#28CA41'].map(col => <div key={col} style={{ width: 10, height: 10, borderRadius: '50%', background: col }} />)}
      </div>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>{T('mock_balance')}</div>
        <div style={{ fontFamily: 'Syne', fontSize: 28, fontWeight: 800, color: '#fff', letterSpacing: -1 }}>{c} {T('mock_total')}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
        {[[T('mock_income'), `${c} ${T('mock_inc')}`, '#00D68F'],[T('mock_expense'), `${c} ${T('mock_exp')}`, '#FF4D6A']].map(([l,v,col]) => (
          <div key={l} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginBottom: 3 }}>{l}</div>
            <div style={{ fontFamily: 'DM Mono', fontSize: 14, fontWeight: 700, color: col }}>{v}</div>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 300 70" style={{ width: '100%', height: 70, marginBottom: 14 }}>
        <defs>
          <linearGradient id="lg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00D68F" stopOpacity="0.35"/><stop offset="100%" stopColor="#00D68F" stopOpacity="0"/></linearGradient>
          <linearGradient id="lg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF4D6A" stopOpacity="0.25"/><stop offset="100%" stopColor="#FF4D6A" stopOpacity="0"/></linearGradient>
        </defs>
        <path d="M0,55 C40,45 60,18 100,13 C140,8 160,28 200,22 C240,16 270,8 300,4" fill="url(#lg1)" stroke="#00D68F" strokeWidth="2"/>
        <path d="M0,65 C40,60 70,47 100,52 C140,57 160,42 200,47 C240,52 270,36 300,40" fill="url(#lg2)" stroke="#FF4D6A" strokeWidth="2"/>
        {[[100,13],[200,22],[300,4]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4" fill="#00D68F" stroke="#0A0A0F" strokeWidth="2"/>)}
        {[[100,52],[200,47],[300,40]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4" fill="#FF4D6A" stroke="#0A0A0F" strokeWidth="2"/>)}
      </svg>
      {[[T('m_salary'),T('mock_s1'),'#00D68F','↑'],[T('m_rent'),T('mock_s2'),'#FF4D6A','↓'],[T('m_invest'),T('mock_s3'),'#7C6EFA','↑']].map(([n,a,col,ic])=>(
        <div key={n} style={{ display:'flex', alignItems:'center', gap:10, padding:'7px 0', borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ width:28, height:28, borderRadius:7, background:col+'22', display:'flex', alignItems:'center', justifyContent:'center', color:col, fontSize:13 }}>{ic}</div>
          <div style={{ flex:1, fontSize:12, color:'rgba(255,255,255,0.8)' }}>{n}</div>
          <div style={{ fontFamily:'DM Mono', fontSize:12, fontWeight:600, color:col }}>{a}</div>
        </div>
      ))}
    </div>
  );
}

const LANGS = [
  { code: 'en', label: 'EN', flag: 'gb' },
  { code: 'ru', label: 'RU', flag: 'ru' },
  { code: 'uk', label: 'UA', flag: 'ua' },
  { code: 'de', label: 'DE', flag: 'de' },
  { code: 'fr', label: 'FR', flag: 'fr' },
  { code: 'es', label: 'ES', flag: 'es' },
];

function LangPicker({ lang, onChange }) {
  const [open, setOpen] = React.useState(false);
  const cur = LANGS.find(l => l.code === lang) || LANGS[0];
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#F2F2F8', padding: '6px 10px', fontSize: 13, cursor: 'pointer', outline: 'none' }}>
        <img src={`https://flagcdn.com/w20/${cur.flag}.png`} width="16" height="12" alt={cur.code} style={{ borderRadius: 2, objectFit: 'cover' }} onError={e => e.target.style.display='none'} />
        {cur.label} <span style={{ fontSize: 10, opacity: 0.5 }}>▾</span>
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 98 }} />
          <div style={{ position: 'absolute', right: 0, top: '110%', background: '#111118', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, overflow: 'hidden', zIndex: 99, minWidth: 100, boxShadow: '0 8px 24px rgba(0,0,0,0.6)' }}>
            {LANGS.map(l => (
              <button key={l.code} onClick={() => { onChange(l.code); setOpen(false); }} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 12px', background: l.code === lang ? 'rgba(124,110,250,0.2)' : 'transparent', border: 'none', color: l.code === lang ? '#A78BFA' : '#F2F2F8', fontSize: 13, cursor: 'pointer', textAlign: 'left' }}>
                <img src={`https://flagcdn.com/w20/${l.flag}.png`} width="16" height="12" alt={l.code} style={{ borderRadius: 2, objectFit: 'cover' }} onError={e => e.target.style.display='none'} />
                {l.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [lang, setLang] = React.useState(getLandingLang);
  const T = key => lt[lang]?.[key] || lt.en[key] || key;

  React.useEffect(() => {
    if (!user) { const l = getLandingLang(); setLang(l); localStorage.setItem('ft_lang', l); }
  }, [user]);

  const changeLang = (code) => { setLang(code); localStorage.setItem('ft_lang', code); };
  const goLogin    = () => navigate(user ? '/app' : '/login');
  const goRegister = () => navigate('/login?mode=register');

  const features = [
    { icon: BarChart3,  color: '#7C6EFA', title: T('f1_title'), desc: T('f1_desc') },
    { icon: Target,     color: '#10B981', title: T('f2_title'), desc: T('f2_desc') },
    { icon: TrendingUp, color: '#F59E0B', title: T('f3_title'), desc: T('f3_desc') },
    { icon: Wallet,     color: '#06B6D4', title: T('f4_title'), desc: T('f4_desc') },
    { icon: RefreshCw,  color: '#EC4899', title: T('f5_title'), desc: T('f5_desc') },
    { icon: BarChart3,  color: '#EF4444', title: T('f6_title'), desc: T('f6_desc') },
  ];

  return (
    <div style={{ background: '#0A0A0F', minHeight: '100vh', color: '#F2F2F8', overflowX: 'hidden', fontFamily: 'DM Sans, sans-serif' }}>
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, background: 'rgba(10,10,15,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '0 20px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: 'linear-gradient(135deg, #7C6EFA, #A78BFA)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><PiggyBank size={16} color="white" /></div>
          <span style={{ fontFamily: 'Syne', fontSize: 18, fontWeight: 800 }}>FinTrack</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <LangPicker lang={lang} onChange={changeLang} />
          <button onClick={goLogin} style={{ padding: '7px 16px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.15)', background: 'transparent', color: '#F2F2F8', fontFamily: 'DM Sans', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>{T('nav_login')}</button>
          <button onClick={goRegister} style={{ padding: '7px 16px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #7C6EFA, #6B5EE8)', color: 'white', fontFamily: 'DM Sans', fontSize: 13, fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 12px rgba(124,110,250,0.4)' }}>{T('nav_signup')}</button>
        </div>
      </nav>

      <section style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '90px 20px 60px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '15%', left: '0%', width: 350, height: 350, background: 'radial-gradient(circle, rgba(124,110,250,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '15%', right: '0%', width: 300, height: 300, background: 'radial-gradient(circle, rgba(0,214,143,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1100, margin: '0 auto', width: '100%' }}>
          <div style={{ maxWidth: 600, marginBottom: 48 }}>
            <Reveal delay={0}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(124,110,250,0.15)', border: '1px solid rgba(124,110,250,0.3)', borderRadius: 100, padding: '5px 12px', fontSize: 12, color: '#A78BFA', fontWeight: 600, marginBottom: 20, letterSpacing: 0.5 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#7C6EFA', display: 'inline-block' }} />{T('badge')}
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <h1 style={{ fontFamily: 'Syne', fontSize: 'clamp(36px, 8vw, 62px)', fontWeight: 800, lineHeight: 1.1, letterSpacing: -2, marginBottom: 20 }}>
                {T('hero_title_1')}<br />
                <span style={{ background: 'linear-gradient(135deg, #7C6EFA, #A78BFA, #06B6D4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{T('hero_title_2')}</span><br />
                {T('hero_title_3')}
              </h1>
            </Reveal>
            <Reveal delay={0.2}><p style={{ fontSize: 'clamp(14px, 3.5vw, 17px)', lineHeight: 1.7, color: 'rgba(242,242,248,0.6)', marginBottom: 30 }}>{T('hero_desc')}</p></Reveal>
            <Reveal delay={0.3}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button onClick={goRegister} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '13px 24px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #7C6EFA, #6B5EE8)', color: 'white', fontFamily: 'DM Sans', fontSize: 15, fontWeight: 700, cursor: 'pointer', boxShadow: '0 8px 24px rgba(124,110,250,0.4)' }}>{T('btn_start')} <ArrowRight size={16} /></button>
                <button onClick={goLogin} style={{ padding: '13px 24px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: '#F2F2F8', fontFamily: 'DM Sans', fontSize: 15, fontWeight: 500, cursor: 'pointer' }}>{T('btn_login')}</button>
              </div>
            </Reveal>
            <Reveal delay={0.4}>
              <div style={{ display: 'flex', gap: 28, marginTop: 36, flexWrap: 'wrap' }}>
                {[['10 000+',T('stat_users')],['500M+',T('stat_managed')],['4.9 ★',T('stat_rating')]].map(([v,l])=>(
                  <div key={l}><div style={{ fontFamily:'Syne', fontSize:20, fontWeight:800, color:'#fff' }}>{v}</div><div style={{ fontSize:11, color:'rgba(255,255,255,0.4)', marginTop:2 }}>{l}</div></div>
                ))}
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.2} direction="up"><div style={{ display: 'none' }} className="hero-mock-desktop"><MockDashboard T={T} /></div></Reveal>
          <Reveal delay={0.3}><div className="hero-mock-mobile"><MockDashboard T={T} /></div></Reveal>
        </div>
        <div style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', animation: 'bounce 2s ease-in-out infinite', opacity: 0.3 }}><ChevronDown size={24} /></div>
      </section>

      <section style={{ padding: '0 16px', marginBottom: 0 }}>
        <Reveal direction="scale">
          <div style={{ background: 'linear-gradient(135deg, #7C6EFA 0%, #06B6D4 50%, #00D68F 100%)', borderRadius: 20, padding: '40px 24px', textAlign: 'center', overflow: 'hidden', position: 'relative' }}>
            <div style={{ position: 'absolute', inset: 0, opacity: 0.4, background: "url(\"data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23fff' fill-opacity='0.05'%3E%3Cpath d='M20 20h20v20H20zM0 0h20v20H0z'/%3E%3C/g%3E%3C/svg%3E\")" }} />
            <div style={{ position: 'relative' }}>
              <div style={{ fontFamily: 'Syne', fontSize: 'clamp(36px, 12vw, 72px)', fontWeight: 900, color: 'white', letterSpacing: -2, lineHeight: 1, marginBottom: 14 }}>{T('free_title')}</div>
              <p style={{ fontSize: 'clamp(13px, 3.5vw, 18px)', color: 'rgba(255,255,255,0.85)', fontWeight: 500, maxWidth: 440, margin: '0 auto 24px' }}>{T('free_desc')}</p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                {[T('free_1'),T('free_2'),T('free_3'),T('free_4')].map(t=>(<div key={t} style={{ display:'flex', alignItems:'center', gap:5, background:'rgba(255,255,255,0.2)', borderRadius:100, padding:'5px 12px', fontSize:12, color:'white', fontWeight:600, whiteSpace:'nowrap' }}><Check size={12} /> {t}</div>))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section style={{ padding: '70px 16px' }}>
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', color: '#7C6EFA', marginBottom: 12 }}>{T('features_label')}</div>
            <h2 style={{ fontFamily: 'Syne', fontSize: 'clamp(26px, 6vw, 40px)', fontWeight: 800, letterSpacing: -1, marginBottom: 12 }}>{T('features_title')}</h2>
            <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', maxWidth: 400, margin: '0 auto' }}>{T('features_desc')}</p>
          </div>
        </Reveal>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14, maxWidth: 1000, margin: '0 auto' }}>
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.07}>
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '22px 22px', height: '100%' }}>
                <div style={{ width: 46, height: 46, borderRadius: 12, background: f.color + '20', border: `1px solid ${f.color}35`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}><f.icon size={22} color={f.color} /></div>
                <h3 style={{ fontFamily: 'Syne', fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{f.title}</h3>
                <p style={{ fontSize: 13, lineHeight: 1.6, color: 'rgba(255,255,255,0.5)' }}>{f.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {[
        {
          title: T('s1_title'), desc: T('s1_desc'), tag: T('s1_tag'), color: '#7C6EFA', icon: Wallet,
          points: [T('s1_p1'),T('s1_p2'),T('s1_p3'),T('s1_p4')],
          visual: (
            <div style={{ background:'rgba(124,110,250,0.08)', border:'1px solid rgba(124,110,250,0.2)', borderRadius:16, padding:18 }}>
              {[['^',T('m_salary'),T('mock_s1'),'#00D68F'],['↓',T('m_food'),`-${T('currency')} 3,200`,'#FF4D6A'],['↓','Netflix',`-${T('currency')} 299`,'#FF4D6A'],['↑',T('m_freelance'),T('mock_s3'),'#7C6EFA'],['↓',T('m_fuel'),`-${T('currency')} 1,800`,'#F59E0B']].map(([ic,n,a,c])=>(
                <div key={n} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 0', borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ width:32, height:32, borderRadius:8, background:c+'22', display:'flex', alignItems:'center', justifyContent:'center', color:c, fontWeight:700 }}>{ic}</div>
                  <div style={{ flex:1, fontSize:13, fontWeight:500 }}>{n}</div>
                  <div style={{ fontFamily:'DM Mono', fontSize:13, fontWeight:700, color:c }}>{a}</div>
                </div>
              ))}
            </div>
          )
        },
        {
          title: T('s2_title'), desc: T('s2_desc'), tag: T('s2_tag'), color: '#10B981', icon: Target,
          points: [T('s2_p1'),T('s2_p2'),T('s2_p3'),T('s2_p4')],
          visual: (
            <div style={{ background:'rgba(16,185,129,0.08)', border:'1px solid rgba(16,185,129,0.2)', borderRadius:16, padding:18 }}>
              {[[T('m_goal1_em'),T('m_goal1'),45,'#10B981',T('mock_g1cur'),T('mock_g1tot')],[T('m_goal2_em'),T('m_goal2'),72,'#7C6EFA',T('mock_g2cur'),T('mock_g2tot')],[T('m_goal3_em'),T('m_goal3'),18,'#F59E0B',T('mock_g3cur'),T('mock_g3tot')]].map(([em,n,pct,c,cur,tot])=>(
                <div key={n} style={{ marginBottom:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5, alignItems:'center' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:7 }}><span style={{ fontSize:16 }}>{em}</span><span style={{ fontSize:13, fontWeight:600 }}>{n}</span></div>
                    <span style={{ fontFamily:'DM Mono', fontSize:12, color:c, fontWeight:700 }}>{pct}%</span>
                  </div>
                  <div style={{ height:7, background:'rgba(255,255,255,0.08)', borderRadius:100, overflow:'hidden' }}><div style={{ height:'100%', width:`${pct}%`, background:c, borderRadius:100 }} /></div>
                  <div style={{ display:'flex', justifyContent:'space-between', marginTop:3, fontSize:10, color:'rgba(255,255,255,0.3)' }}><span>{cur}</span><span>{tot}</span></div>
                </div>
              ))}
            </div>
          )
        },
        {
          title: T('s3_title'), desc: T('s3_desc'), tag: T('s3_tag'), color: '#F59E0B', icon: BarChart3,
          points: [T('s3_p1'),T('s3_p2'),T('s3_p3'),T('s3_p4')],
          visual: (
            <div style={{ background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.2)', borderRadius:16, padding:18 }}>
              {[[T('m_food'),78,'#F59E0B',T('mock_b1s'),T('mock_b1t')],[T('m_transport'),45,'#10B981',T('mock_b2s'),T('mock_b2t')],[T('m_entertain'),95,'#FF4D6A',T('mock_b3s'),T('mock_b3t')],[T('m_clothes'),30,'#7C6EFA',T('mock_b4s'),T('mock_b4t')]].map(([n,pct,c,s,t])=>(
                <div key={n} style={{ marginBottom:14 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5, fontSize:13 }}><span style={{ fontWeight:500 }}>{n}</span><span style={{ fontFamily:'DM Mono', color:c, fontWeight:700, fontSize:12 }}>{s}/{t}</span></div>
                  <div style={{ height:8, background:'rgba(255,255,255,0.08)', borderRadius:100, overflow:'hidden' }}><div style={{ height:'100%', width:`${pct}%`, background:c, borderRadius:100 }} /></div>
                  <div style={{ textAlign:'right', marginTop:2, fontSize:10, color: pct>=90 ? '#FF4D6A':'rgba(255,255,255,0.3)' }}>{pct>=90 ? T('m_limit_warn') : `${100-pct}% ${T('m_left')}`}</div>
                </div>
              ))}
            </div>
          )
        },
      ].map(({ title, desc, tag, color, icon: Icon, points, visual }, idx) => (
        <section key={idx} style={{ padding: '0 16px 70px', maxWidth: 1100, margin: '0 auto' }}>
          <Reveal delay={0}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: color+'18', border: `1px solid ${color}30`, borderRadius: 100, padding: '5px 12px', fontSize: 11, color, fontWeight: 700, marginBottom: 18, letterSpacing: 0.5, textTransform: 'uppercase' }}><Icon size={12} /> {tag}</div>
            <h2 style={{ fontFamily: 'Syne', fontSize: 'clamp(24px, 6vw, 36px)', fontWeight: 800, letterSpacing: -0.8, lineHeight: 1.2, marginBottom: 14 }}>{title}</h2>
            <p style={{ fontSize: 'clamp(13px, 3vw, 15px)', lineHeight: 1.8, color: 'rgba(255,255,255,0.55)', marginBottom: 20 }}>{desc}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 28 }}>
              {points.map(p => (<div key={p} style={{ display:'flex', alignItems:'center', gap:9, fontSize:13, color:'rgba(255,255,255,0.7)' }}><div style={{ width:18, height:18, borderRadius:'50%', background:color+'25', border:`1px solid ${color}50`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}><Check size={10} color={color} /></div>{p}</div>))}
            </div>
          </Reveal>
          <Reveal delay={0.1}>{visual}</Reveal>
        </section>
      ))}

      <section style={{ padding: '60px 16px 100px', textAlign: 'center' }}>
        <Reveal direction="scale">
          <div style={{ maxWidth: 560, margin: '0 auto' }}>
            <h2 style={{ fontFamily: 'Syne', fontSize: 'clamp(28px, 8vw, 48px)', fontWeight: 900, letterSpacing: -1.5, lineHeight: 1.1, marginBottom: 18 }}>
              {T('cta_title_1')}<br />
              <span style={{ background: 'linear-gradient(135deg, #7C6EFA, #06B6D4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{T('cta_title_2')}</span>
            </h2>
            <p style={{ fontSize: 'clamp(13px, 3.5vw, 16px)', color: 'rgba(255,255,255,0.5)', marginBottom: 30, lineHeight: 1.7 }}>{T('cta_desc')}</p>
            <button onClick={goRegister} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '15px 32px', borderRadius: 14, border: 'none', background: 'linear-gradient(135deg, #7C6EFA, #6B5EE8)', color: 'white', fontFamily: 'DM Sans', fontSize: 15, fontWeight: 700, cursor: 'pointer', boxShadow: '0 10px 32px rgba(124,110,250,0.4)', width: '100%', maxWidth: 340, justifyContent: 'center' }}>{T('cta_btn')} <ArrowRight size={18} /></button>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginTop: 14 }}>{T('cta_note')}</p>
          </div>
        </Reveal>
      </section>

      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '20px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{ width: 26, height: 26, borderRadius: 7, background: 'linear-gradient(135deg, #7C6EFA, #A78BFA)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><PiggyBank size={13} color="white" /></div>
          <span style={{ fontFamily: 'Syne', fontSize: 14, fontWeight: 700 }}>FinTrack</span>
        </div>
        <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>{T('footer')}</p>
      </footer>

      <style>{`
        @keyframes bounce { 0%,100%{transform:translateX(-50%) translateY(0)} 50%{transform:translateX(-50%) translateY(8px)} }
        .hero-mock-mobile { display: block; }
        @media (min-width: 769px) { .hero-mock-mobile { display: none; } .hero-mock-desktop { display: block !important; } }
      `}</style>
    </div>
  );
}