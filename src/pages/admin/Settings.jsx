import { useEffect, useState } from 'react';
import { useData } from '../../lib/store.jsx';
import { inr } from '../../lib/rules.js';
import { saveTeam, setCaptain, saveSettings, exportAll, restoreAll, resetAuction, clearAll, listBackups, getBackup, saveBackup } from '../../lib/actions.js';
import { Header, useToast } from '../../components/ui.jsx';
import { supabase, ADMIN_EMAIL } from '../../lib/supabase.js';

function download(data, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');

export default function Settings() {
  const d = useData();
  const [toast, say] = useToast();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ purse: d.settings.purse, squad_size: d.settings.squad_size, base_price: d.settings.base_price });
  const [backups, setBackups] = useState([]);
  const refreshBackups = () => listBackups().then(setBackups).catch(() => {});
  useEffect(() => { refreshBackups(); }, []);

  async function run(fn, ok) { setBusy(true); try { await fn(); await d.reload(); say(ok); refreshBackups(); } catch (e) { say(e.message, true); } finally { setBusy(false); } }
  const inPool = d.players.filter((p) => p.status === 'pool' || p.status === 'captain');

  return (
    <>
      <Header admin />
      <main className="wrap" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <h1 className="page-title">Teams & settings</h1>

        <section className="card" style={{ padding: 24 }}>
          <h2 style={{ marginTop: 0, fontSize: 20 }}>Auction rules</h2>
          <form onSubmit={(e) => { e.preventDefault(); run(() => saveSettings({ purse: Number(form.purse), squad_size: Number(form.squad_size), base_price: Number(form.base_price) }), 'Rules saved'); }} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end' }}>
            <label className="field">Purse per team (₹)<input className="input" type="number" min="1" value={form.purse} onChange={(e) => setForm({ ...form, purse: e.target.value })} /></label>
            <label className="field">Squad size (with captain)<input className="input" type="number" min="2" max="20" value={form.squad_size} onChange={(e) => setForm({ ...form, squad_size: e.target.value })} /></label>
            <label className="field">Base price (₹)<input className="input" type="number" min="1" value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} /></label>
            <button type="submit" className="btn primary" disabled={busy}>Save rules</button>
          </form>
          <p className="muted" style={{ marginBottom: 0, fontSize: 13 }}>Bid steps: +₹10 up to ₹100, +₹20 up to ₹200, +₹25 above. A team's maximum bid keeps {inr(d.settings.base_price)} back for each empty slot.</p>
        </section>

        <section className="card" style={{ padding: 24 }}>
          <h2 style={{ marginTop: 0, fontSize: 20 }}>Teams and captains</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
            {d.teams.map((t) => <TeamEditor key={t.id} team={t} players={inPool} busy={busy} onSave={(patch) => run(() => saveTeam({ id: t.id, ...patch }), 'Team saved')} onCaptain={(pid) => run(() => setCaptain(t, pid, d), 'Captain set')} />)}
          </div>
        </section>

        <section className="card" style={{ padding: 24 }}>
          <h2 style={{ marginTop: 0, fontSize: 20 }}>Backups</h2>
          <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>A backup is saved automatically after every sale and before any reset or restore. Download a copy to your computer before and after auction night.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn primary" disabled={busy} onClick={() => run(async () => download(await exportAll(), `ivp-auction-backup-${stamp()}.json`), 'Backup downloaded')}>Download backup</button>
            <button type="button" className="btn" disabled={busy} onClick={() => run(() => saveBackup('Manual backup'), 'Backup saved online')}>Save backup online now</button>
            <label className="btn" style={{ cursor: 'pointer' }}>Restore from file<input type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; f.text().then((txt) => { let data; try { data = JSON.parse(txt); } catch { say('That file is not a valid backup.', true); return; } if (window.confirm('Replace ALL current data with this backup? A backup of the current data is saved first.')) run(() => restoreAll(data), 'Backup restored'); }); }} /></label>
          </div>
          <table className="list" style={{ marginTop: 16 }}>
            <thead><tr><th>SAVED</th><th>REASON</th><th /></tr></thead>
            <tbody>
              {backups.map((b) => <tr key={b.id}><td className="mono" style={{ fontSize: 13 }}>{new Date(b.created_at).toLocaleString('en-IN')}</td><td>{b.reason}</td><td style={{ textAlign: 'right' }}><button type="button" className="btn" style={{ height: 36 }} onClick={() => run(async () => download(await getBackup(b.id), `ivp-auction-backup-${b.id}.json`), 'Downloaded')}>Download</button></td></tr>)}
              {!backups.length && <tr><td colSpan={3} className="muted">No online backups yet.</td></tr>}
            </tbody>
          </table>
        </section>

        <PasswordForm say={say} />

        <section className="card" style={{ padding: 24, borderColor: 'var(--warn)' }}>
          <h2 style={{ marginTop: 0, fontSize: 20 }}>Danger zone</h2>
          <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>Both actions save a backup first, so they can be restored from the list above.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn danger" disabled={busy} onClick={() => { if (window.confirm('Reset the auction? All sales and bids are cleared; players and captains stay.')) run(() => resetAuction(d), 'Auction reset'); }}>Reset auction</button>
            <button type="button" className="btn danger" disabled={busy} onClick={() => { const v = window.prompt('This deletes every player and all auction data. Type CLEAR to confirm.'); if (v === 'CLEAR') run(() => clearAll(), 'All data cleared'); }}>Clear all data</button>
            <button type="button" className="btn" onClick={async () => { await supabase.auth.signOut(); window.location.href = '/'; }}>Sign out</button>
          </div>
        </section>
      </main>
      {toast}
    </>
  );
}

// Rules for a strong admin password; also used by the tests.
export function passwordProblem(pw) {
  if (pw.length < 12) return 'Use at least 12 characters.';
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw)) return 'Use both lower-case and capital letters.';
  if (!/[0-9]/.test(pw)) return 'Add at least one number.';
  if (!/[^A-Za-z0-9]/.test(pw)) return 'Add at least one symbol, like ! @ # or -.';
  if (/^(.)\1+$/.test(pw) || /(0123|1234|2345|3456|4567|5678|6789|abcd|qwerty|password)/i.test(pw)) return 'Avoid easy patterns like 1234, abcd or "password".';
  return null;
}

function PasswordForm({ say }) {
  const [f, setF] = useState({ current: '', next: '', again: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr('');
    const problem = passwordProblem(f.next);
    if (problem) return setErr(problem);
    if (f.next !== f.again) return setErr('The two new passwords do not match.');
    if (f.next === f.current) return setErr('The new password must be different from the current one.');
    setBusy(true);
    try {
      // Check the current password first, so an unattended open session cannot change it.
      const chk = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password: f.current });
      if (chk.error) throw new Error('Your current password is not correct.');
      const { error } = await supabase.auth.updateUser({ password: f.next });
      if (error) throw new Error(error.message);
      setF({ current: '', next: '', again: '' });
      say('Admin password changed. Use the new one next time you sign in.');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <section className="card" style={{ padding: 24 }}>
      <h2 style={{ marginTop: 0, fontSize: 20 }}>Change admin password</h2>
      <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>At least 12 characters with capital and small letters, a number and a symbol. Anyone with this password can run the auction.</p>
      <form onSubmit={submit} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end' }}>
        <label className="field">Current password<input id="pw-current" className="input" type="password" autoComplete="current-password" value={f.current} onChange={set('current')} required /></label>
        <label className="field">New password<input id="pw-new" className="input" type="password" autoComplete="new-password" value={f.next} onChange={set('next')} required /></label>
        <label className="field">New password again<input id="pw-again" className="input" type="password" autoComplete="new-password" value={f.again} onChange={set('again')} required /></label>
        <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Changing…' : 'Change password'}</button>
      </form>
      {err && <p role="alert" style={{ color: 'var(--warn)', fontWeight: 600, marginBottom: 0 }}>{err}</p>}
    </section>
  );
}

function TeamEditor({ team, players, onSave, onCaptain, busy }) {
  const [name, setName] = useState(team.name);
  const [color, setColor] = useState(team.color);
  const [tone, setTone] = useState(team.tone);
  return (
    <div style={{ padding: 16, borderRadius: 14, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ height: 10, borderRadius: 5, background: color, boxShadow: 'inset 0 0 0 1px var(--border2)' }} />
      <label className="field">Team name<input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div style={{ display: 'flex', gap: 10 }}>
        <label className="field" style={{ flex: 1 }}>Colour<input className="input" type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ padding: 4 }} /></label>
        <label className="field" style={{ flex: 1 }}>Text on colour<select className="input" value={tone} onChange={(e) => setTone(e.target.value)}><option value="w">White</option><option value="d">Dark</option></select></label>
      </div>
      <button type="button" className="btn" disabled={busy} onClick={() => onSave({ name, color, tone })}>Save team</button>
      <label className="field">Captain<select aria-label={`Captain for ${team.name}`} className="input" value={team.captain_id || ''} onChange={(e) => onCaptain(e.target.value || null)} disabled={busy}><option value="">Not set</option>{players.filter((p) => p.status === 'pool' || p.team_id === team.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    </div>
  );
}
