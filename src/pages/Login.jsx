import { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { supabase, ADMIN_EMAIL, DEMO } from '../lib/supabase.js';
import { useData } from '../lib/store.jsx';
import { ThemeButton } from '../components/ui.jsx';

const COLORS = ['#C2185B', '#F7F7F5', '#E0B23A', '#2457D6', '#FF6B00', '#0A0A0A', '#7442E0', '#D32F2F'];

export default function Login() {
  const { isAdmin } = useData();
  const nav = useNavigate();
  const loc = useLocation();
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (isAdmin) return <Navigate to={loc.state?.from || '/admin'} replace />;

  async function submit(e) {
    e.preventDefault();
    if (!pw) { setErr('Enter the admin password.'); return; }
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password: pw });
    setBusy(false);
    if (error) setErr('That password did not work. Check with the organiser.');
    else nav(loc.state?.from || '/admin');
  }

  return (
    <div style={{ minHeight: '100vh', padding: 'clamp(12px, 3vw, 24px)', display: 'flex', flexWrap: 'wrap', gap: 24 }}>
      <section style={{ flex: '1 1 480px', minWidth: 0, minHeight: 420, padding: 'clamp(24px, 5vw, 48px)', borderRadius: 24, background: '#141414', color: '#FFFFFF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img src="/ivp-white.png" alt="IVP" style={{ height: 44 }} />
          <span className="mono" style={{ fontSize: 12, letterSpacing: 1.5, opacity: 0.8 }}>MUMBAI 2027 · PLAYER AUCTION</span>
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 'clamp(44px, 5vw, 72px)', letterSpacing: -2.4, lineHeight: 1 }}>Indus Premier League</h1>
          <p style={{ margin: '18px 0 0', fontSize: 18, opacity: 0.8 }}>8 teams. One auction. Sign in to run it.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, minmax(0, 1fr))', gap: 8 }}>
          {COLORS.map((c) => <span key={c} style={{ height: 10, borderRadius: 5, background: c, boxShadow: 'inset 0 0 0 1px rgba(128,128,128,.5)' }} />)}
        </div>
      </section>
      <section className="card" style={{ flex: '0 1 520px', minWidth: 0, maxWidth: '100%', padding: 'clamp(28px, 4vw, 56px)', borderRadius: 24, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="mono" style={{ padding: '4px 10px', borderRadius: 6, background: 'var(--ink)', color: 'var(--bg)', fontSize: 11, fontWeight: 700 }}>ADMIN</span>
          <ThemeButton />
        </div>
        <h2 style={{ margin: '16px 0 0', fontSize: 34, letterSpacing: -0.8 }}>Sign in to run the auction</h2>
        <p className="muted" style={{ margin: '10px 0 0', fontSize: 15 }}>Only the auction admin can bid, sell, undo and change settings.</p>
        <form onSubmit={submit} style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label htmlFor="pw" style={{ fontSize: 14, fontWeight: 600 }}>Admin password</label>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', height: 52, padding: '0 6px 0 16px', borderRadius: 12, border: '1px solid var(--border2)' }}>
            <input id="pw" type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} style={{ flex: 1, minWidth: 0, border: 0, outline: 0, background: 'transparent', fontSize: 16 }} aria-describedby="pw-msg" />
            <button type="button" className="btn" style={{ height: 40 }} onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
          </div>
          <p id="pw-msg" aria-live="polite" style={{ margin: 0, fontSize: 13, color: err ? 'var(--warn)' : 'var(--muted)' }}>{err || (DEMO ? 'Demo mode: the password is demo1234.' : <>Don’t try to sign in if you are not Sahil or Omkar.<br />I’m watching you 👀</>)}</p>
          <button type="submit" className="btn primary" style={{ marginTop: 14, height: 52, fontSize: 16 }} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <div className="muted" style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--line)', fontSize: 14 }}>
          Just watching? Anyone can follow along without signing in.
          <div style={{ marginTop: 10, display: 'flex', gap: 18, fontWeight: 600 }}><Link to="/">Live auction →</Link><Link to="/teams">Teams →</Link><Link to="/players">Players →</Link></div>
        </div>
      </section>
    </div>
  );
}
