import { Link, useParams } from 'react-router-dom';
import { useData } from '../lib/store.jsx';
import { inr, ROUND_NAMES } from '../lib/rules.js';
import { Header, Loading, LevelBars, Photo, teamText, teamSoft } from '../components/ui.jsx';

export default function Profile() {
  const { id } = useParams();
  const d = useData();
  if (d.loading || !d.settings) return <><Header /><Loading error={d.error} /></>;
  const p = d.players.find((x) => x.id === id);
  if (!p) return <><Header /><main className="wrap"><Link to="/players">← All players</Link><p>Player not found.</p></main></>;
  const team = d.teams.find((t) => t.id === p.team_id);
  const bids = d.bids.filter((b) => b.player_id === p.id);
  const s = p.stats || {};
  const stats = [['Matches', s.matches, 'played'], ['Runs', s.runs, 'batting'], ['Strike rate', s.sr, 'batting'], ['Wickets', s.wickets, 'bowling'], ['Economy', s.economy, 'runs per over'], ['Best', s.best, 'performance']];
  const hasStats = stats.some(([, v]) => v !== undefined && v !== null && v !== '');
  const time = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '');

  let result = null;
  if (team && p.status === 'sold') result = { title: 'Sold to', name: team.name, price: inr(p.price), sub: [ROUND_NAMES[p.sold_round], time(p.sold_at)].filter(Boolean).join(' · ') };
  if (team && p.status === 'captain') result = { title: 'Captain of', name: team.name, price: '', sub: 'Captains are not auctioned' };

  return (
    <>
      <Header />
      <main className="wrap">
        <Link to="/players" style={{ fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>← All players</Link>
        <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
          <div style={{ flex: '0 1 360px', minWidth: 260, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ position: 'relative', aspectRatio: '9 / 11', borderRadius: 20, overflow: 'hidden' }}>
              <Photo url={p.photo_url} style={{ position: 'absolute', inset: 0 }} />
              <span className="mono" style={{ position: 'absolute', left: 14, top: 14, padding: '5px 10px', borderRadius: 8, background: 'var(--ink)', color: 'var(--bg)', fontSize: 12, fontWeight: 700 }}>LOT {p.lot ?? '—'}</span>
            </div>
            {result ? (
              <section style={{ padding: '18px 20px', borderRadius: 18, background: team.color, color: teamText(team), border: team.color.toUpperCase() === '#F7F7F5' ? '1px solid #D6D4CE' : 'none' }}>
                <div className="mono" style={{ fontSize: 11, letterSpacing: 1.5, color: teamSoft(team) }}>{result.title.toUpperCase()}</div>
                <div style={{ marginTop: 4, fontSize: 24, fontWeight: 700 }}>{result.name}</div>
                <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}><span className="num" style={{ fontSize: 40, fontWeight: 600 }}>{result.price}</span><span style={{ fontSize: 13, color: teamSoft(team) }}>{result.sub}</span></div>
              </section>
            ) : (
              <section className="card" style={{ padding: '18px 20px' }}>
                <div className="lbl">Status</div>
                <div style={{ marginTop: 4, fontSize: 22, fontWeight: 700 }}>{p.status === 'live' ? 'On the block now' : p.status === 'unsold' ? 'Unsold · second round' : 'Waiting to be auctioned'}</div>
              </section>
            )}
          </div>

          <div style={{ flex: '1 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <section className="card" style={{ padding: 28, borderRadius: 20 }}>
              <div className="lbl">{[p.role, p.style, p.gender].filter(Boolean).join(' · ')}</div>
              <h1 style={{ margin: '8px 0 0', fontSize: 'clamp(34px, 4vw, 48px)', fontWeight: 700, letterSpacing: -1.4, lineHeight: 1.05 }}>{p.name}</h1>
              <dl style={{ margin: '22px 0 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16 }}>
                <div><dt className="lbl">Level</dt><dd style={{ margin: '6px 0 0', display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}><LevelBars level={p.level} />{p.level || '—'}</dd></div>
                <div><dt className="lbl">Last season</dt><dd style={{ margin: '6px 0 0', fontWeight: 600 }}>{p.last_team || '—'}</dd></div>
                <div><dt className="lbl">Jersey</dt><dd style={{ margin: '6px 0 0', fontWeight: 600 }}>{p.jersey || '—'}</dd></div>
                <div><dt className="lbl">Base price</dt><dd className="num" style={{ margin: '6px 0 0', fontWeight: 600 }}>{inr(d.settings.base_price)}</dd></div>
              </dl>
            </section>

            <section className="card" style={{ padding: '24px 28px', borderRadius: 20 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                <div><h2 style={{ margin: 0, fontSize: 20 }}>Last season on CricHeroes</h2><p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>Added by the admin</p></div>
                {p.cricheroes_url && <a className="btn" href={p.cricheroes_url} target="_blank" rel="noopener noreferrer">View on CricHeroes ↗</a>}
              </div>
              {hasStats ? (
                <div style={{ marginTop: 18, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
                  {stats.map(([l, v, sub]) => (
                    <div key={l} style={{ padding: '14px 16px', borderRadius: 14, background: 'var(--chip)', border: '1px solid var(--line)' }}>
                      <div className="lbl">{l}</div><div className="num" style={{ marginTop: 4, fontSize: 26, fontWeight: 600 }}>{v ?? '—'}</div><div className="muted" style={{ fontSize: 12 }}>{sub}</div>
                    </div>
                  ))}
                </div>
              ) : <p className="muted" style={{ marginBottom: 0 }}>No stats added yet.</p>}
            </section>

            <section className="card" style={{ padding: '24px 28px', borderRadius: 20 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: 20 }}>Bid history</h2>
              {bids.length ? (
                <ol style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                  {bids.map((b, i) => { const t = d.teams.find((x) => x.id === b.team_id); return (
                    <li key={b.id} style={{ height: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--line)', fontSize: 15 }}>
                      <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className="dot" style={{ background: t?.color, borderRadius: 3, width: 10, height: 10, boxShadow: 'inset 0 0 0 1px var(--border2)' }} /><span style={{ fontWeight: i ? 500 : 700 }}>{t?.name}</span></span>
                      <span style={{ display: 'flex', gap: 16, alignItems: 'center' }}><span className="mono muted" style={{ fontSize: 12 }}>{time(b.created_at)}</span><b className="num" style={{ width: 64, textAlign: 'right' }}>{inr(b.amount)}</b></span>
                    </li>); })}
                </ol>
              ) : <p className="muted" style={{ margin: 0 }}>No bids yet.</p>}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
