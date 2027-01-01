import { useEffect, useState, createContext, useContext, useCallback } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useViewers } from '../lib/presence.jsx';
import { useData } from '../lib/store.jsx';
import { LEVELS } from '../lib/rules.js';

// ---------- Theme ----------
const ThemeCtx = createContext({ theme: 'light', toggle: () => {} });
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('ivp-theme') || 'light'; } catch { return 'light'; } });
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('ivp-theme', theme); } catch { /* storage unavailable */ } }, [theme]);
  // Follow theme changes made in another tab or the monitor view's toolbar
  useEffect(() => {
    const on = (e) => { if (e.key === 'ivp-theme' && (e.newValue === 'light' || e.newValue === 'dark')) setTheme(e.newValue); };
    window.addEventListener('storage', on); return () => window.removeEventListener('storage', on);
  }, []);
  const toggle = useCallback(() => setTheme((t) => (t === 'light' ? 'dark' : 'light')), []);
  return <ThemeCtx.Provider value={{ theme, toggle }}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);

export function Logo({ height = 36 }) {
  const { theme } = useTheme();
  return <img src={theme === 'dark' ? '/ivp-white.png' : '/ivp-dark.png'} alt="IVP" style={{ height, width: 'auto', display: 'block' }} />;
}

export function ThemeButton() {
  const { theme, toggle } = useTheme();
  return <button type="button" className="btn" style={{ height: 36 }} onClick={toggle} aria-label="Switch light or dark theme">{theme === 'dark' ? 'Light' : 'Dark'}</button>;
}

// ---------- Header ----------
export function Header({ admin = false }) {
  const { isAdmin } = useData();
  const viewers = useViewers();
  const links = admin
    ? [['/admin', 'Auction control'], ['/admin/players', 'Players'], ['/admin/settings', 'Teams & settings']]
    : [['/', 'Live'], ['/schedule', 'Schedule'], ['/teams', 'Teams'], ['/players', 'Players'], ['/rules', 'Rules']];
  return (
    <header style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
      <div style={{ maxWidth: 1376, margin: '0 auto', padding: '12px 32px', display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 14, color: 'inherit', textDecoration: 'none' }}>
          <Logo />
          <div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>Indus Premier League {admin && <span className="mono" style={{ marginLeft: 6, padding: '3px 8px', borderRadius: 6, background: 'var(--ink)', color: 'var(--bg)', fontSize: 11, verticalAlign: 'middle' }}>ADMIN</span>}</div>
            <div className="lbl">Mumbai 2027 · Player auction</div>
          </div>
        </Link>
        <nav className="seg" aria-label="Main">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? 'on' : '')}>
              {to === '/' && <span className="dot" style={{ background: 'var(--live)', width: 7, height: 7 }} />}{label}
              {to === '/' && viewers != null && <ViewerCount n={viewers} />}
            </NavLink>
          ))}
        </nav>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {admin && viewers != null && <span className="viewers-pill" title="People with the site open right now"><ViewerCount n={viewers} /> watching</span>}
          <ThemeButton />
          {admin ? <Link className="btn" style={{ height: 36 }} to="/">View site</Link>
            : <Link className="btn" style={{ height: 36 }} to={isAdmin ? '/admin' : '/admin/login'}>{isAdmin ? 'Admin' : 'Admin sign in'}</Link>}
        </div>
      </div>
    </header>
  );
}

export function ViewerCount({ n }) {
  return (
    <span className="viewers" aria-label={`${n} ${n === 1 ? 'person' : 'people'} watching now`} title="People with the site open right now">
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
      <span className="num">{n}</span>
    </span>
  );
}

// ---------- Bits ----------
export function LevelBars({ level }) {
  const n = LEVELS.indexOf(level) + 1;
  return <span className="bars" aria-hidden="true">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</span>;
}

export function Photo({ url, label = 'Player photo', style }) {
  return <div className="photo" style={style}>{url ? <img src={url} alt="" /> : <span style={{ fontSize: 13 }}>{label}</span>}</div>;
}

export function Initials({ name }) {
  const ini = (name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return <span aria-hidden="true" style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--slot)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: 'var(--muted)', flex: 'none' }}>{ini}</span>;
}

export function teamText(team) { return team?.tone === 'd' ? '#16130C' : '#FFFFFF'; }
export function teamSoft(team) { return team?.tone === 'd' ? 'rgba(22,19,12,0.72)' : 'rgba(255,255,255,0.8)'; }
export function teamFaint(team) { return team?.tone === 'd' ? 'rgba(22,19,12,0.2)' : 'rgba(255,255,255,0.28)'; }
export function teamBorder(team, theme) {
  if (team?.color?.toUpperCase() === '#F7F7F5') return '1px solid #D6D4CE';
  if (team?.color?.toUpperCase() === '#0A0A0A' && theme === 'dark') return '1px solid #3A3A3A';
  return '1px solid transparent';
}
export function stripes(team) {
  const s = team?.tone === 'd' ? 'rgba(22,19,12,0.12)' : 'rgba(255,255,255,0.16)';
  return `repeating-linear-gradient(135deg, ${s} 0 8px, transparent 8px 16px), ${team.color}`;
}

export function useToast() {
  const [t, setT] = useState(null);
  useEffect(() => { if (!t) return undefined; const id = setTimeout(() => setT(null), 3500); return () => clearTimeout(id); }, [t]);
  const el = t ? <div role="status" className={'toast' + (t.err ? ' err' : '')}>{t.msg}</div> : null;
  return [el, (msg, err = false) => setT({ msg, err })];
}

export function SetupNotice() {
  return (
    <div className="wrap"><div className="card" style={{ padding: 28, maxWidth: 680 }}>
      <h1 style={{ marginTop: 0 }}>Almost there</h1>
      <p className="muted">The site is running but not connected to its database yet. In Vercel, add the environment variables <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code> and <code>VITE_ADMIN_EMAIL</code>, then redeploy. The README has step-by-step instructions.</p>
    </div></div>
  );
}

export function Loading({ error }) {
  return <div className="wrap"><p className="muted">{error ? 'Could not load data: ' + error : 'Loading…'}</p></div>;
}

export function Disclaimer2026() {
  const msg = (
    <>
      <span className="tick-item">
        <span>The schedule and teams shown here are from <b>IVP Premier League 2026</b>. This year’s schedule and teams will be updated after the auction on <b className="note-date">23rd January 2027</b>.</span>
        <span className="tick-sep" aria-hidden="true">◆</span>
      </span>
      <span className="tick-item">
        <span>Please reach out to <b>Sahil Shirodkar</b> or <b>Omkar Naik</b> for any suggestions or questions.</span>
        <span className="tick-sep" aria-hidden="true">◆</span>
      </span>
    </>
  );
  const run = <>{msg}{msg}</>;
  return (
    <aside className="tick note-tick" role="note" aria-label="Disclaimer">
      <span className="tick-label note-label mono">PLEASE NOTE</span>
      <div className="tick-window">
        <div className="tick-track" style={{ animationDuration: '90s' }}>
          <div className="tick-run">{run}</div>
          <div className="tick-run" aria-hidden="true">{run}</div>
        </div>
      </div>
    </aside>
  );
}
