import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../lib/store.jsx';
import { inr, LEVELS } from '../lib/rules.js';
import { Header, Loading, LevelBars, Initials, useTheme, teamText } from '../components/ui.jsx';

function mix(hex, base, q) {
  const a = parseInt(hex.slice(1), 16), c = parseInt(base.slice(1), 16);
  return '#' + [16, 8, 0].map((k) => Math.round(((a >> k) & 255) * q + ((c >> k) & 255) * (1 - q)).toString(16).padStart(2, '0')).join('');
}

export default function Players() {
  const d = useData();
  const { theme } = useTheme();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [level, setLevel] = useState('');
  const [gender, setGender] = useState('');
  const [role, setRole] = useState('');
  const players = d.players || [];
  const roles = useMemo(() => [...new Set(players.map((p) => p.role).filter(Boolean))], [players]);
  if (d.loading || !d.settings) return <><Header /><Loading error={d.error} /></>;
  const teams = d.teams;
  const groups = {
    all: () => true, sold: (p) => p.status === 'sold', come: (p) => p.status === 'pool' || p.status === 'live',
    second: (p) => p.status === 'unsold', captain: (p) => p.status === 'captain'
  };
  const count = (k) => players.filter(groups[k]).length;
  const list = players.filter(groups[status])
    .filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()))
    .filter((p) => !level || p.level === level).filter((p) => !gender || p.gender === gender).filter((p) => !role || p.role === role);
  const base = theme === 'dark' ? '#141414' : '#FFFFFF';

  return (
    <>
      <Header />
      <main className="wrap">
        <h1 className="page-title">Players</h1>
        <p className="muted" style={{ margin: '6px 0 0' }}>{players.length} players · {count('sold')} sold · {count('second')} waiting for the second round · {count('come')} still to come</p>
        <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <label style={{ position: 'absolute', left: -9999 }} htmlFor="q">Search players</label>
          <input id="q" className="input" style={{ width: 280 }} placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="seg" role="group" aria-label="Status">
            {[['all', 'All'], ['sold', 'Sold'], ['come', 'To come'], ['second', 'Second round'], ['captain', 'Captains']].map(([k, l]) => (
              <button key={k} type="button" className={status === k ? 'on' : ''} aria-pressed={status === k} onClick={() => setStatus(k)}>{l} {count(k)}</button>
            ))}
          </div>
          <select aria-label="Level" className="input" value={level} onChange={(e) => setLevel(e.target.value)}><option value="">All levels</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
          <select aria-label="Gender" className="input" value={gender} onChange={(e) => setGender(e.target.value)}><option value="">All genders</option><option>Male</option><option>Female</option></select>
          <select aria-label="Role" className="input" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{roles.map((r) => <option key={r}>{r}</option>)}</select>
        </div>
        <div className="card scroll-x" style={{ marginTop: 20 }}>
          <table className="list">
            <thead><tr><th>LOT</th><th>PLAYER</th><th>LEVEL</th><th>ROLE</th><th>STYLE</th><th>LAST SEASON</th><th>STATUS</th><th style={{ textAlign: 'right' }}>PRICE</th></tr></thead>
            <tbody>
              {list.map((p) => {
                const team = teams.find((t) => t.id === p.team_id);
                let bg = 'transparent', pill = { background: 'var(--slot)', color: 'var(--ink)', border: '1px solid transparent' }, label = 'To come';
                if (p.status === 'live') { label = 'On the block now'; pill = { background: 'var(--accent)', color: '#fff', border: '1px solid transparent' }; }
                if (p.status === 'unsold') { label = 'Second round'; pill = { background: '#FFF4E5', color: '#8A4B00', border: '1px solid transparent' }; }
                if (team && (p.status === 'sold' || p.status === 'captain')) {
                  const isBlack = team.color.toUpperCase() === '#0A0A0A';
                  const isWhite = team.color.toUpperCase() === '#F7F7F5';
                  // Stronger team tint on each row; black and white teams get a visible grey instead
                  const tint = isBlack ? (theme === 'dark' ? '#9A9A9A' : '#0A0A0A') : isWhite ? (theme === 'dark' ? '#F7F7F5' : '#9C978B') : team.color;
                  const amt = theme === 'dark' ? (isBlack ? 0.3 : isWhite ? 0.2 : team.tone === 'd' ? 0.24 : 0.42) : (isBlack ? 0.14 : isWhite ? 0.24 : 0.24);
                  bg = mix(tint, base, amt);
                  pill = { background: team.color, color: teamText(team), border: team.color.toUpperCase() === '#F7F7F5' || (isBlack && theme === 'dark') ? '1px solid var(--border2)' : '1px solid transparent' };
                  label = p.status === 'captain' ? `Captain · ${team.name}` : team.name;
                }
                return (
                  <tr key={p.id} style={{ background: bg, cursor: 'pointer' }} onClick={() => nav(`/players/${p.id}`)}>
                    <td className="mono muted" style={{ fontSize: 12 }}>{p.lot ?? '—'}</td>
                    <td><a href={`/players/${p.id}`} onClick={(e) => { e.preventDefault(); nav(`/players/${p.id}`); }} style={{ display: 'flex', gap: 12, alignItems: 'center', color: 'inherit', textDecoration: 'none' }}>
                      {p.photo_url ? <img src={p.photo_url} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} /> : <Initials name={p.name} />}
                      <span><b style={{ display: 'block' }}>{p.name}</b><span className="muted" style={{ fontSize: 12 }}>{p.gender}</span></span></a></td>
                    <td><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><LevelBars level={p.level} />{p.level}</span></td>
                    <td>{p.role}</td><td className="muted">{p.style}</td><td className="muted">{p.last_team}</td>
                    <td><span style={{ display: 'inline-flex', padding: '5px 10px', borderRadius: 8, fontSize: 13, fontWeight: 600, ...pill }}>{label}</span></td>
                    <td className="num" style={{ textAlign: 'right', fontWeight: 600 }}>{p.status === 'sold' ? inr(p.price) : '—'}</td>
                  </tr>
                );
              })}
              {!list.length && <tr><td colSpan={8} className="muted">No players match.</td></tr>}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
