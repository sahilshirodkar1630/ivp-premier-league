import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../lib/store.jsx';
import { teamState, inr } from '../lib/rules.js';
import { Header, Loading, LevelBars, useTheme, teamText, teamSoft, teamFaint, teamBorder, Disclaimer2026 } from '../components/ui.jsx';
import { SCHEDULE_TEAMS, SLOTS } from '../lib/schedule.js';

const norm = (s) => (s || '').toLowerCase().replace(/[^a-z]/g, '');
const schedOf = (t) => SCHEDULE_TEAMS.find((s) => norm(s.name) === norm(t.name)) || null;
const hm = (t) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`; };
const groupMatches = (no) => Object.entries(SLOTS).flatMap(([time, s]) => s.matches.filter((m) => m.a === no || m.b === no).map((m) => ({ time, ...m })));
const nameOf = (no) => SCHEDULE_TEAMS.find((s) => s.no === no)?.name || '';

function Avatar({ p, ring }) {
  const ini = (p.name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span className="tm-ava" style={{ boxShadow: `0 0 0 2px ${ring}` }} aria-hidden="true">
      {p.photo_url ? <img src={p.photo_url} alt="" /> : ini}
    </span>
  );
}

function TeamCard({ t, st, settings, sched, theme }) {
  const fg = teamText(t), soft = teamSoft(t), faint = teamFaint(t);
  const captain = st.squad.find((p) => p.status === 'captain');
  const bought = st.squad.filter((p) => p.status === 'sold').sort((a, b) => (a.sold_at || '').localeCompare(b.sold_at || ''));
  const women = st.squad.filter((p) => p.gender === 'Female').length;
  const empty = Math.max(0, settings.squad_size - st.held);
  const left = Math.max(0, Math.round((st.purse / settings.purse) * 100));
  const ring = t.color.toUpperCase() === '#F7F7F5' ? 'var(--ink)' : t.color;
  const matches = sched ? groupMatches(sched.no) : [];
  const rows = [...(captain ? [captain] : []), ...bought];
  return (
    <section id={`team-${sched?.no || t.id}`} className="tm-card" aria-labelledby={`t-${t.id}`}
      style={{ background: t.color, color: fg, '--tm-soft': soft, '--tm-faint': faint, '--tm-line': t.tone === 'd' ? 'rgba(22,19,12,0.12)' : 'rgba(255,255,255,0.18)', border: teamBorder(t, theme) }}>
      <header className="tm-head">
        <div className="tm-headtop">
          <span className="mono tm-group">{sched ? `GROUP ${sched.no <= 4 ? 'A' : 'B'} · TEAM ${sched.no}` : 'TEAM'}</span>
          <span className="mono tm-squad" style={{ background: faint }}>{st.held}/{settings.squad_size}</span>
        </div>
        <h2 id={`t-${t.id}`}>{t.name}</h2>
        <div className="tm-cap">Captain <b>{captain?.name || 'not set'}</b></div>
      </header>

      <dl className="tm-stats">
        <div><dt>Purse left</dt><dd className="num">{inr(st.purse)}</dd></div>
        <div><dt>Max bid</dt><dd className="num">{st.full ? 'Full' : inr(st.max)}</dd></div>
        <div><dt>Women</dt><dd className="num">{women}</dd></div>
      </dl>
      <div className="tm-meter" aria-label={`${left}% of purse left`}><span style={{ width: left + '%' }} /></div>

      <ol className="tm-list">
        {rows.map((p) => (
          <li key={p.id}>
            <Link to={`/players/${p.id}`} className="tm-row">
              <Avatar p={p} ring={p.status === 'captain' ? fg : 'transparent'} />
              <span className="tm-who">
                <span className="tm-name">{p.name}</span>
                <span className="tm-meta">
                  {p.status === 'captain' && <span className="tm-tag c" style={{ background: fg, color: t.color }}>C</span>}
                  {p.gender === 'Female' && <span className="tm-tag w">W</span>}
                  <span className="tm-role">{p.role || p.level || 'Player'}</span>
                  {p.level && <LevelBars level={p.level} />}
                </span>
              </span>
              <span className="num tm-price">{p.status === 'captain' ? <span className="mono tm-role" style={{ fontSize: 11 }}>CAPTAIN</span> : inr(p.price)}</span>
            </Link>
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => <li key={'e' + i} className="tm-open">Open slot</li>)}
      </ol>

      {matches.length > 0 && (
        <footer className="tm-foot">
          <span className="mono">MATCHES</span>
          <span className="tm-times">{matches.map((m) => <span key={m.no} title={`Match ${m.no} v ${nameOf(m.a === sched.no ? m.b : m.a)}`}>{hm(m.time)}</span>)}</span>
          <Link to="/schedule">Schedule →</Link>
        </footer>
      )}
    </section>
  );
}

export default function Teams() {
  const d = useData();
  const { theme } = useTheme();
  const [sel, setSel] = useState(null);
  if (d.loading || !d.settings) return <><Header /><Loading error={d.error} /></>;
  const { settings, teams, players } = d;

  const sold = players.filter((p) => p.status === 'sold');
  const priced = sold.filter((p) => p.price != null);
  const top = (g) => priced.filter((p) => p.gender === g).sort((a, b) => b.price - a.price)[0];
  const tName = (id) => teams.find((t) => t.id === id)?.name || '';
  const men = top('Male'); const women = top('Female');
  const states = teams.map((t) => ({ t, st: teamState(t, players, settings), sched: schedOf(t) }));
  const richest = [...states].sort((a, b) => b.st.purse - a.st.purse)[0];
  const avg = priced.length ? Math.round(priced.reduce((s, p) => s + p.price, 0) / priced.length) : null;
  const toCome = players.filter((p) => p.status === 'pool' || p.status === 'live').length;
  const unsold = players.filter((p) => p.status === 'unsold').length;
  const purseLeft = states.reduce((s, x) => s + x.st.purse, 0);
  const ordered = states; // already in the site-wide team order

  const teamOf = (id) => teams.find((t) => t.id === id);
  const ini = (n) => (n || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const cur = sel ? states.find((x) => x.t.id === sel) : null;
  let highs, eyebrow, title, sub;
  if (cur) {
    const { t, st, sched } = cur;
    const mineSold = sold.filter((p) => p.team_id === t.id);
    const minePriced = mineSold.filter((p) => p.price != null);
    const tTop = (g) => minePriced.filter((p) => p.gender === g).sort((a, b) => b.price - a.price)[0];
    const m = tTop('Male'); const w = tTop('Female');
    const spent = minePriced.reduce((n, p) => n + p.price, 0);
    const cap = st.squad.find((p) => p.status === 'captain');
    const open = Math.max(0, settings.squad_size - st.held);
    highs = [
      { l: 'Highest buy · men', v: m ? inr(m.price) : '—', s: m ? m.name : 'None yet', s2: m ? (m.role || '') : '', team: t, who: m },
      { l: 'Highest buy · women', v: w ? inr(w.price) : '—', s: w ? w.name : 'None yet', s2: w ? (w.role || '') : '', team: t, who: w },
      { l: 'Total spent', v: inr(spent), s: minePriced.length ? `avg ${inr(Math.round(spent / minePriced.length))} a player` : 'Nothing spent yet', s2: `${mineSold.length} bought`, team: t },
      { l: 'Purse left', v: inr(st.purse), s: st.full ? 'Squad full' : `max bid ${inr(st.max)}`, s2: `${open} ${open === 1 ? 'slot' : 'slots'} open`, team: t }
    ];
    eyebrow = sched ? `GROUP ${sched.no <= 4 ? 'A' : 'B'} · TEAM ${sched.no}` : 'TEAM';
    title = <>{t.name}.<br /><span className="tm-titlecap">Captain {cap?.name || 'not set'}.</span></>;
    sub = <>{st.held}/{settings.squad_size} players · {inr(spent)} spent · {inr(st.purse)} purse left. <a href={`#team-${sched?.no || t.id}`} className="tm-jump">See the squad ↓</a></>;
  } else {
    highs = [
      { l: 'Highest buy · men', v: men ? inr(men.price) : '—', s: men ? men.name : 'None yet', s2: men ? tName(men.team_id) : '', team: men && teamOf(men.team_id), who: men },
      { l: 'Highest buy · women', v: women ? inr(women.price) : '—', s: women ? women.name : 'None yet', s2: women ? tName(women.team_id) : '', team: women && teamOf(women.team_id), who: women },
      { l: 'Average price', v: avg ? inr(avg) : '—', s: avg ? `across ${priced.length} players` : 'per player sold', s2: '', team: null },
      { l: 'Biggest purse left', v: richest ? inr(richest.st.purse) : '—', s: richest?.t.name || '', s2: richest ? `max bid ${inr(richest.st.max)}` : '', team: richest?.t }
    ];
    eyebrow = 'THE SQUADS · MUMBAI 2027';
    title = <>Eight teams.<br />One trophy.</>;
    sub = <>{teams.length} squads of {settings.squad_size}, each starting with a {inr(settings.purse)} purse. {sold.length} sold · {toCome + unsold} still to come · {inr(purseLeft)} purse left.</>;
  }
  const glow = cur ? `radial-gradient(circle at 85% 10%, ${cur.t.color}aa, transparent 55%), radial-gradient(circle at 10% 100%, ${cur.t.color}55, transparent 50%)` : null;

  return (
    <>
      <Header />
      <main className="wrap">
        <section className="js-hero tm-hero" aria-label="The squads">
          {glow ? <div className="tm-glow" aria-hidden="true" style={{ background: glow }} /> : <div className="js-glow" aria-hidden="true" />}
          <div className="tm-herotop">
            <div>
              <div className="mono js-eyebrow tm-eyebrow"><span className="tm-live" aria-hidden="true" />LIVE · {eyebrow}</div>
              <h1 aria-live="polite">{title}</h1>
              <p className="tm-sub">{sub}</p>
            </div>
          </div>
          <dl className="tm-high" key={sel || 'all'}>
            {highs.map((h) => (
              <div key={h.l} style={{ '--acc': h.team?.color || '#2B50E8' }}>
                <dt className="mono">{h.l}</dt>
                <dd className="num tm-hv">{h.v}</dd>
                <dd className="tm-hs">
                  {h.who && <span className="tm-hava" style={{ background: h.team?.color, color: teamText(h.team) }}>{ini(h.who.name)}</span>}
                  <span className="tm-hstext"><b>{h.s}</b>{h.s2 && <span>{h.s2}</span>}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="tm-trackhead">
            <span className="mono">{cur ? 'SHOWING ONE TEAM' : 'TAP A TEAM FOR ITS STATS'}</span>
            {cur && <button type="button" className="tm-all" onClick={() => setSel(null)}>All teams</button>}
          </div>
          <ol className="tm-track" aria-label="Teams">
            {ordered.map(({ t, st, sched }) => {
              const on = sel === t.id;
              return (
                <li key={t.id}>
                  <button type="button" aria-pressed={on} className={on ? 'on' : sel ? 'off' : ''} onClick={() => setSel(on ? null : t.id)} style={{ '--tc': t.color }}>
                    <span className="tm-tname">{sched?.short || t.name}</span>
                    <span className="tm-dots" aria-label={`${st.held} of ${settings.squad_size} players`}>
                      {Array.from({ length: settings.squad_size }, (_, k) => <i key={k} className={k < st.held ? 'on' : ''} />)}
                    </span>
                    <span className="tm-tpurse num">{inr(st.purse)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>



        <div className="tm-grid">
          {ordered.map(({ t, st, sched }) => <TeamCard key={t.id} t={t} st={st} settings={settings} sched={sched} theme={theme} />)}
        </div>
        <Disclaimer2026 />
      </main>
    </>
  );
}
