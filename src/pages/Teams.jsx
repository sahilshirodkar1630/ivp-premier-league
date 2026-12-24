import { Link } from 'react-router-dom';
import { useData } from '../lib/store.jsx';
import { teamState, inr } from '../lib/rules.js';
import { Header, Loading, useTheme, teamText, teamSoft, teamFaint, teamBorder } from '../components/ui.jsx';

export default function Teams() {
  const d = useData();
  const { theme } = useTheme();
  if (d.loading || !d.settings) return <><Header /><Loading error={d.error} /></>;
  const { settings, teams, players } = d;
  const sold = players.filter((p) => p.status === 'sold');
  const priced = sold.filter((p) => p.price != null);
  const top = (g) => priced.filter((p) => p.gender === g).sort((a, b) => b.price - a.price)[0];
  const tName = (id) => teams.find((t) => t.id === id)?.name || '';
  const men = top('Male'); const women = top('Female');
  const states = teams.map((t) => ({ t, st: teamState(t, players, settings) }));
  const richest = [...states].sort((a, b) => b.st.purse - a.st.purse)[0];
  const avg = priced.length ? Math.round(priced.reduce((s, p) => s + p.price, 0) / priced.length) : null;
  const toCome = players.filter((p) => p.status === 'pool' || p.status === 'live').length;
  const unsold = players.filter((p) => p.status === 'unsold').length;
  const inAuction = players.filter((p) => p.status !== 'captain').length;
  const stats = [
    ['Total players', inAuction, `${sold.length} sold · ${toCome} to come · ${unsold} in round 2`],
    ['Highest buy · men', men ? inr(men.price) : '—', men ? `${men.name} · ${tName(men.team_id)}` : 'None yet'],
    ['Highest buy · women', women ? inr(women.price) : '—', women ? `${women.name} · ${tName(women.team_id)}` : 'None yet'],
    ['Average price', avg ? inr(avg) : '—', 'per player sold'],
    ['Biggest purse left', richest ? inr(richest.st.purse) : '—', richest?.t.name || '']
  ];
  return (
    <>
      <Header />
      <main className="wrap">
        <h1 className="page-title">Teams</h1>
        <p className="muted" style={{ margin: '6px 0 0' }}>{teams.length} squads of {settings.squad_size}, each with a {inr(settings.purse)} purse. Updates live as players are sold.</p>
        <dl style={{ margin: '24px 0 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
          {stats.map(([l, v, s]) => (
            <div key={l} className="card" style={{ padding: '14px 18px', borderRadius: 14 }}>
              <dt className="lbl">{l}</dt><dd className="num" style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 600 }}>{v}</dd><dd className="muted" style={{ margin: '2px 0 0', fontSize: 12 }}>{s}</dd>
            </div>
          ))}
        </dl>
        <div className="grid-auto" style={{ marginTop: 28 }}>
          {states.map(({ t, st }) => {
            const fg = teamText(t), soft = teamSoft(t), faint = teamFaint(t);
            const line = t.tone === 'd' ? 'rgba(22,19,12,0.12)' : 'rgba(255,255,255,0.18)';
            const captain = st.squad.find((p) => p.status === 'captain');
            const bought = st.squad.filter((p) => p.status === 'sold').sort((a, b) => (a.sold_at || '').localeCompare(b.sold_at || ''));
            const rows = [...(captain ? [captain] : []), ...bought];
            const empty = Math.max(0, settings.squad_size - rows.length);
            return (
              <section key={t.id} style={{ padding: 20, borderRadius: 18, background: t.color, color: fg, border: teamBorder(t, theme) }}>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{t.name}</h2>
                <div style={{ fontSize: 13, color: soft }}>Captain {captain?.name || 'not set'}</div>
                <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                  {[['Purse left', inr(st.purse)], ['Max bid', st.full ? 'Full' : inr(st.max)], ['Squad', `${st.held}/${settings.squad_size}`]].map(([l, v]) => (
                    <div key={l}><div style={{ fontSize: 12, color: soft }}>{l}</div><div className="num" style={{ fontSize: 20, fontWeight: 600 }}>{v}</div></div>
                  ))}
                </div>
                <div aria-hidden="true" style={{ marginTop: 10, height: 4, borderRadius: 2, background: faint, overflow: 'hidden' }}><div style={{ height: 4, width: Math.max(0, Math.round((st.purse / settings.purse) * 100)) + '%', background: fg }} /></div>
                <ol style={{ margin: '14px 0 0', padding: 0, listStyle: 'none' }}>
                  {rows.map((p) => (
                    <li key={p.id} style={{ height: 34, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderTop: `1px solid ${line}`, fontSize: 14 }}>
                      <Link to={`/players/${p.id}`} style={{ color: fg, textDecoration: 'none', display: 'flex', gap: 8, alignItems: 'center', minWidth: 0 }}>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
                        <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: soft }}>{p.status === 'captain' ? 'CAPTAIN' : [p.gender === 'Female' ? 'W' : null, (p.level || '').slice(0, 3).toUpperCase()].filter(Boolean).join(' · ')}</span>
                      </Link>
                      <span className="num" style={{ fontWeight: 600 }}>{p.status === 'captain' ? '—' : inr(p.price)}</span>
                    </li>
                  ))}
                  {Array.from({ length: empty }, (_, i) => <li key={'e' + i} style={{ height: 34, display: 'flex', alignItems: 'center', borderTop: `1px solid ${line}`, fontSize: 14, color: soft }}>Open slot</li>)}
                </ol>
              </section>
            );
          })}
        </div>
      </main>
    </>
  );
}
