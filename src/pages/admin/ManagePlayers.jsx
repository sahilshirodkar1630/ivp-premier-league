import { useEffect, useState } from 'react';
import Papa from 'papaparse';
import { useData } from '../../lib/store.jsx';
import { LEVELS, inr } from '../../lib/rules.js';
import { savePlayer, deletePlayer, getContacts, uploadPhoto, importPlayers } from '../../lib/actions.js';
import { Header, Initials, useToast } from '../../components/ui.jsx';

const EMPTY = { name: '', gender: 'Male', level: 'Regular', role: 'All Rounder', style: '', last_team: '', jersey: '', photo_url: '', cricheroes_url: '', stats: {} };
const STAT_FIELDS = [['matches', 'Matches'], ['runs', 'Runs'], ['sr', 'Strike rate'], ['wickets', 'Wickets'], ['economy', 'Economy'], ['best', 'Best performance']];

// Map a Google Form CSV row to a player. Headers are matched loosely so small wording changes still work.
export function mapRow(row) {
  const keys = Object.keys(row);
  // First header containing any of `want` and none of `avoid`.
  const pick = (want, avoid = []) => keys.find((k) => { const l = k.toLowerCase(); return want.some((x) => l.includes(x)) && !avoid.some((x) => l.includes(x)); });
  const get = (want, avoid) => { const h = pick(want, avoid); return h ? String(row[h] ?? '').trim() : ''; };
  const name = row['Name'] || get(['name'], ['jersey', 'email', 'team']);
  const lvl = get(['level']).toLowerCase();
  const level = lvl.startsWith('adv') ? 'Advanced' : lvl.startsWith('reg') ? 'Regular' : lvl.startsWith('occ') ? 'Occasional' : lvl ? 'Beginner' : '';
  const last = get(['last year', 'last season']);
  const link = get(['cricheroes'], ['mobile', 'phone', 'number']);
  const phone = get(['mobile', 'phone']).replace(/\.0$/, '').replace(/\D/g, '');
  return {
    name: String(name || '').trim(), gender: get(['gender']) || null, level: level || null, role: get(['registering']) || null,
    style: get(['batting', 'bowling style']) || null, last_team: /didn/i.test(last) ? 'Did not play' : last || null,
    jersey: get(['jersey name', 'name & number', 'name and number']) || null,
    cricheroes_url: /^https?:/i.test(link) ? link : null, email: get(['email']) || null, phone: phone || null,
    _mumbai: get(['mumbai']).toLowerCase(), _available: get(['available']).toLowerCase()
  };
}

export default function ManagePlayers() {
  const d = useData();
  const [toast, say] = useToast();
  const [contacts, setContacts] = useState({});
  const [edit, setEdit] = useState(null);
  const [contact, setContact] = useState({ email: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [onlyEligible, setOnlyEligible] = useState(true);
  const [q, setQ] = useState('');

  useEffect(() => { getContacts().then((rows) => setContacts(Object.fromEntries(rows.map((r) => [r.player_id, r])))).catch(() => {}); }, [d.players.length]);

  function open(p) { setEdit(p ? { ...EMPTY, ...p, stats: { ...(p.stats || {}) } } : { ...EMPTY }); setContact(p ? { email: contacts[p.id]?.email || '', phone: contacts[p.id]?.phone || '' } : { email: '', phone: '' }); }
  const set = (k, v) => setEdit((e) => ({ ...e, [k]: v }));
  const setStat = (k, v) => setEdit((e) => ({ ...e, stats: { ...e.stats, [k]: v } }));

  async function save(e) {
    e.preventDefault();
    if (!edit.name.trim()) { say('Enter a name.', true); return; }
    setBusy(true);
    try {
      const { id, name, gender, level, role, style, last_team, jersey, photo_url, cricheroes_url, stats } = edit;
      await savePlayer({ id, name: name.trim(), gender, level, role, style, last_team, jersey, photo_url: photo_url || null, cricheroes_url: cricheroes_url || null, stats }, contact);
      await d.reload(['players']); setEdit(null); say('Player saved');
    } catch (err) { say(err.message, true); } finally { setBusy(false); }
  }

  async function onPhoto(file) {
    if (!file) return;
    setBusy(true);
    try { set('photo_url', await uploadPhoto(file)); say('Photo uploaded, remember to save'); } catch (err) { say(err.message, true); } finally { setBusy(false); }
  }

  function onCsv(file) {
    if (!file) return;
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: (res) => {
      const rows = res.data.map(mapRow).filter((r) => r.name);
      setPreview(rows); if (!rows.length) say('No players found in that file.', true);
    }, error: (err) => say(err.message, true) });
  }

  const eligible = (r) => (!r._mumbai || r._mumbai.startsWith('y')) && (!r._available || r._available.startsWith('y'));
  async function doImport() {
    const rows = preview.filter((r) => !onlyEligible || eligible(r)).map(({ _mumbai, _available, ...r }) => r);
    setBusy(true);
    try { await importPlayers(rows); await d.reload(['players', 'events']); setPreview(null); say(`Imported ${rows.length} players`); }
    catch (err) { say(err.message, true); } finally { setBusy(false); }
  }

  const list = d.players.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <Header admin />
      <main className="wrap">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div><h1 className="page-title">Manage players</h1><p className="muted" style={{ margin: '6px 0 0' }}>{d.players.length} players. Phone and email are visible to the admin only.</p></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <label className="btn" style={{ cursor: 'pointer' }}>Import CSV<input type="file" accept=".csv,text/csv" hidden onChange={(e) => { onCsv(e.target.files[0]); e.target.value = ''; }} /></label>
            <button type="button" className="btn primary" onClick={() => open(null)}>Add player</button>
          </div>
        </div>

        {preview && (
          <section className="card" style={{ marginTop: 20, padding: 20 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Import {preview.filter((r) => !onlyEligible || eligible(r)).length} players?</h2>
            <p className="muted" style={{ fontSize: 14 }}>Read from the Google Form export. Players are added to the pool with the next lot numbers.</p>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}><input type="checkbox" checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)} />Only players from the Mumbai office who are available ({preview.filter(eligible).length} of {preview.length})</label>
            <div style={{ marginTop: 14, display: 'flex', gap: 10 }}><button type="button" className="btn primary" disabled={busy} onClick={doImport}>Import</button><button type="button" className="btn" onClick={() => setPreview(null)}>Cancel</button></div>
          </section>
        )}

        <div style={{ marginTop: 20 }}><label htmlFor="mq" style={{ position: 'absolute', left: -9999 }}>Search</label><input id="mq" className="input" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 280 }} /></div>
        <div className="card scroll-x" style={{ marginTop: 14 }}>
          <table className="list">
            <thead><tr><th>LOT</th><th>PLAYER</th><th>LEVEL</th><th>PHONE</th><th>CRICHEROES</th><th>STATUS</th><th /></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td className="mono muted">{p.lot ?? '—'}</td>
                  <td><span style={{ display: 'flex', gap: 12, alignItems: 'center' }}>{p.photo_url ? <img src={p.photo_url} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} /> : <Initials name={p.name} />}<span><b>{p.name}</b><br /><span className="muted" style={{ fontSize: 12 }}>{p.gender} · {p.role}</span></span></span></td>
                  <td>{p.level}</td>
                  <td className="mono" style={{ fontSize: 13 }}>{contacts[p.id]?.phone || '—'}</td>
                  <td>{p.cricheroes_url ? <a href={p.cricheroes_url} target="_blank" rel="noopener noreferrer">Profile ↗</a> : <span className="muted">Not added</span>}{Object.values(p.stats || {}).some(Boolean) ? ' · stats ✓' : ''}</td>
                  <td>{p.status === 'sold' ? `Sold · ${inr(p.price)}` : p.status === 'captain' ? 'Captain' : p.status === 'unsold' ? 'Second round' : p.status === 'live' ? 'On the block' : 'In pool'}</td>
                  <td style={{ textAlign: 'right' }}><button type="button" className="btn" style={{ height: 36 }} onClick={() => open(p)}>Edit</button></td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={7} className="muted">No players yet. Import the registration CSV or add players one by one.</td></tr>}
            </tbody>
          </table>
        </div>
      </main>

      {edit && (
        <div role="dialog" aria-modal="true" aria-label={edit.id ? 'Edit player' : 'Add player'} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'flex', justifyContent: 'flex-end', zIndex: 40 }} onClick={(e) => { if (e.target === e.currentTarget) setEdit(null); }}>
          <form onSubmit={save} style={{ width: 'min(560px, 100%)', height: '100%', overflowY: 'auto', background: 'var(--card)', padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0 }}>{edit.id ? 'Edit player' : 'Add player'}</h2><button type="button" className="btn" onClick={() => setEdit(null)}>Close</button></div>
            <label className="field">Name<input className="input" value={edit.name} onChange={(e) => set('name', e.target.value)} required /></label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label className="field">Gender<select className="input" value={edit.gender || ''} onChange={(e) => set('gender', e.target.value)}><option>Male</option><option>Female</option></select></label>
              <label className="field">Level<select className="input" value={edit.level || ''} onChange={(e) => set('level', e.target.value)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
              <label className="field">Role<select className="input" value={edit.role || ''} onChange={(e) => set('role', e.target.value)}><option>All Rounder</option><option>Batter</option><option>Bowler</option></select></label>
              <label className="field">Jersey<input className="input" value={edit.jersey || ''} onChange={(e) => set('jersey', e.target.value)} /></label>
            </div>
            <label className="field">Batting and bowling style<input className="input" value={edit.style || ''} onChange={(e) => set('style', e.target.value)} placeholder="RH bat · RA bowl" /></label>
            <label className="field">Last season's team<input className="input" value={edit.last_team || ''} onChange={(e) => set('last_team', e.target.value)} /></label>
            <div className="field">Photo
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                {edit.photo_url ? <img src={edit.photo_url} alt="" style={{ width: 64, height: 80, objectFit: 'cover', borderRadius: 10 }} /> : <span className="muted" style={{ fontWeight: 400 }}>No photo</span>}
                <label className="btn" style={{ cursor: 'pointer' }}>Upload photo<input type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files[0])} /></label>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label className="field">Phone (admin only)<input className="input" value={contact.phone} onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))} /></label>
              <label className="field">Email (admin only)<input className="input" type="email" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} /></label>
            </div>
            <h3 style={{ margin: '10px 0 0', fontSize: 16 }}>CricHeroes</h3>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>Find the player in the CricHeroes app by their phone number, then paste the profile link and last season's numbers.</p>
            <label className="field">Profile link<input className="input" type="url" value={edit.cricheroes_url || ''} onChange={(e) => set('cricheroes_url', e.target.value)} placeholder="https://cricheroes.com/player-profile/…" /></label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              {STAT_FIELDS.map(([k, l]) => <label key={k} className="field">{l}<input className="input" value={edit.stats?.[k] ?? ''} onChange={(e) => setStat(k, e.target.value)} /></label>)}
            </div>
            <div style={{ marginTop: 'auto', display: 'flex', gap: 10, justifyContent: 'space-between', paddingTop: 12 }}>
              {edit.id && ['pool', 'unsold'].includes(edit.status) ? <button type="button" className="btn danger" disabled={busy} onClick={async () => { if (!window.confirm(`Delete ${edit.name}? This cannot be undone.`)) return; try { await deletePlayer(edit.id); await d.reload(['players']); setEdit(null); say('Player deleted'); } catch (err) { say(err.message, true); } }}>Delete</button> : <span />}
              <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save player'}</button>
            </div>
          </form>
        </div>
      )}
      {toast}
    </>
  );
}
