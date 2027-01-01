import { useEffect, useState } from 'react';
import { Header, Disclaimer2026 } from '../components/ui.jsx';
import { orderTeams } from '../lib/store.jsx';
import { VENUE, mapsEmbed, mapsDirections, mapsOpen, SCHEDULE_TEAMS, SLOTS, STAGES, AWARDS, PODIUM } from '../lib/schedule.js';

const team = (n) => SCHEDULE_TEAMS.find((t) => t.no === n);
const hm = (t) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`; };
const ampm = (t) => (Number(t.split(':')[0]) < 12 ? 'AM' : 'PM');
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const MATCHES = Object.values(SLOTS).reduce((n, s) => n + s.matches.length, 0);
const stageOfSlot = {};
STAGES.forEach((s) => (s.slots || []).forEach((k) => (stageOfSlot[k] = s)));

function readTeam() { try { const v = Number(localStorage.getItem('ivp-my-team')); return v >= 1 && v <= 8 ? v : 0; } catch { return 0; } }

const ICONS = {
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  female: <><circle cx="12" cy="8" r="4.5" /><path d="M12 12.5V21M8.5 17.5h7" /></>,
  bat: <><path d="M15 3l6 6-9.5 9.5-6-6z" /><path d="M5.5 12.5L3 15l6 6 2.5-2.5" /><circle cx="18.5" cy="18.5" r="2" /></>,
  flame: <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 4 4 1-3 0-5 0-8z" />,
  medal: <><circle cx="12" cy="15" r="5" /><path d="M8.5 11L6 3h4l2 5 2-5h4l-2.5 8" /></>,
  bracket: <><path d="M3 5h5v6H3M3 13h5v6H3M8 8h4v8H8M12 12h4" /><rect x="16" y="9" width="5" height="6" rx="1" /></>,
  trophy: <><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8M9.5 18h5" /></>
};
const Icon = ({ name, size = 28 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[name]}</svg>
);

function Side({ side, align }) {
  const t = typeof side === 'number' ? team(side) : null;
  const style = t ? { background: t.color, color: t.ink } : { background: 'var(--slot)', color: 'var(--ink)' };
  return (
    <div className="js-side" style={{ ...style, textAlign: align }}>
      {t && <div className="mono js-no">{t.no}</div>}
      <div className="js-name">{t ? t.name : side}</div>
    </div>
  );
}

function MatchCell({ mt, kind, pick }) {
  const mine = pick > 0 && (mt.a === pick || mt.b === pick);
  const dim = pick > 0 && kind === 'group' && !mine;
  const ring = mine ? (pick === 8 ? 'var(--ink)' : team(pick).color) : null;
  return (
    <article className={`js-match${dim ? ' dim' : ''}${mine ? ' mine' : ''}`} style={ring ? { borderColor: ring, boxShadow: `0 0 0 2px ${ring}, 0 10px 24px rgba(0,0,0,.14)` } : null} aria-label={`Match ${mt.no}${mine ? ', your match' : ''}`}>
      <div className="js-sides"><Side side={mt.a} /><Side side={mt.b} align="right" /></div>
      <footer className="js-foot">
        <span className="mono">MATCH {mt.no}{mine ? ' · YOUR MATCH' : ''}</span>
        <span>{mt.third ? `Third umpire · ${mt.third}` : kind === 'knockout' ? 'Knockout' : "Women's friendly"}</span>
      </footer>
    </article>
  );
}

function TextCell({ text }) {
  return <div className="js-text">{text[0] && <b>{text[0]}</b>}<span className="muted">{text[1]}</span></div>;
}

function SlotRow({ time, pick }) {
  const s = SLOTS[time];
  const t1 = s.matches.find((x) => x.turf === 1);
  const t2 = s.matches.find((x) => x.turf === 2);
  const resting = pick > 0 && s.rest?.includes(pick);
  return (
    <div className="js-row">
      <div className="js-time"><span className="num">{hm(time)}</span><span className="mono">{ampm(time)}</span></div>
      <div className="js-cell" data-turf="TURF 1">{t1 ? <MatchCell mt={t1} kind={s.kind} pick={pick} /> : <TextCell text={s.turf1 || ['', 'Turf free']} />}</div>
      <div className="js-cell" data-turf="TURF 2">{t2 ? <MatchCell mt={t2} kind={s.kind} pick={pick} /> : <TextCell text={s.turf2 || ['', 'Turf free']} />}</div>
      <div className={`js-rest${resting ? ' me' : ''}`}>
        {s.rest ? (
          <>
            <span className="mono js-restlbl">{resting ? 'YOU ARE RESTING' : 'RESTING'}</span>
            {s.rest.map((n) => { const t = team(n); return <span key={n} className={`js-chip${n === pick ? ' on' : ''}`}><i style={{ background: t.color }} />{t.short}</span>; })}
          </>
        ) : <span className="muted" style={{ fontSize: 13 }}>{s.note}</span>}
      </div>
    </div>
  );
}

function YourDay({ pick }) {
  const t = team(pick);
  const games = []; const rests = [];
  Object.entries(SLOTS).forEach(([time, s]) => {
    if (s.kind === 'group') s.matches.forEach((mt) => { if (mt.a === pick || mt.b === pick) games.push({ time, mt, opp: team(mt.a === pick ? mt.b : mt.a), stage: stageOfSlot[time].short }); });
    if (s.rest?.includes(pick)) rests.push(hm(time));
  });
  const dark = t.ink === '#FFFFFF';
  const card = dark ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.06)';
  return (
    <div className="js-yourday" aria-live="polite" style={{ background: t.color, color: t.ink, border: pick === 8 ? '1px solid var(--border2)' : 'none' }}>
      <div className="js-ydhead"><h3>{t.name} · your day</h3><span className="mono">{pick <= 4 ? 'GROUP A' : 'GROUP B'} · TEAM {pick}</span></div>
      <ol className="js-ydlist">
        {games.map((g) => (
          <li key={g.mt.no} style={{ background: card }}>
            <div className="mono" style={{ fontSize: 10, letterSpacing: 1, opacity: 0.8 }}>{g.stage.toUpperCase()}</div>
            <div className="num" style={{ fontSize: 22, fontWeight: 800, marginTop: 2 }}>{hm(g.time)}<span className="mono" style={{ fontSize: 11, fontWeight: 400 }}> PM</span></div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>vs {g.opp.name}</div>
            <div className="mono" style={{ fontSize: 11, opacity: 0.8, marginTop: 4 }}>MATCH {g.mt.no} · TURF {g.mt.turf}</div>
          </li>
        ))}
        <li style={{ border: `1px dashed ${dark ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.3)'}` }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Report at 3:00 pm</div>
          <div style={{ fontSize: 13, opacity: 0.85, marginTop: 4 }}>Team photo in the Opening Ceremony. You rest at {rests.join(', ')}. Top 4 play the semis at 8:45 pm.</div>
        </li>
      </ol>
    </div>
  );
}

function Venue() {
  return (
    <div className="js-venue" id="venue">
      <div className="js-map">
        <iframe title={`Map of ${VENUE.name}, ${VENUE.area}`} src={mapsEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      </div>
      <div className="js-vinfo">
        <div className="lbl">Venue</div>
        <div><h3 style={{ margin: 0, fontSize: 24, letterSpacing: -0.5 }}>{VENUE.name}</h3><p style={{ margin: '4px 0 0', fontSize: 15 }}>{VENUE.area}</p></div>
        <ul>
          <li>Report by <b>3:00 pm</b> for the Opening Ceremony.</li>
          <li>Wear full-length track pants and sports shoes; shirt in your team colour.</li>
          <li>Only wooden bats; balls are provided by the organisers.</li>
        </ul>
        <div style={{ marginTop: 'auto', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <a className="btn primary" href={mapsDirections} target="_blank" rel="noreferrer">Directions from my location</a>
          <a className="btn" href={mapsOpen} target="_blank" rel="noreferrer">Open in Google Maps</a>
        </div>
      </div>
    </div>
  );
}

export default function Schedule() {
  const [pick, setPick] = useState(readTeam);
  const [showMap, setShowMap] = useState(false);
  useEffect(() => { try { if (pick) localStorage.setItem('ivp-my-team', String(pick)); else localStorage.removeItem('ivp-my-team'); } catch { /* storage unavailable */ } }, [pick]);

  return (
    <>
      <Header />
      <main className="wrap">
        <section className="js-hero" aria-label="Match day">
          <div className="js-glow" aria-hidden="true" />
          <div className="js-herogrid">
            <div>
              <div className="mono js-eyebrow">MATCH DAY SCHEDULE</div>
              <h1>Seven stages.<br />One champion.</h1>
              <div className="js-where">
                <span className="js-pin"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg><b>{VENUE.name}, Lokhandwala</b></span>
                <span>{VENUE.hours}</span>
                <button type="button" className="js-dirbtn" aria-expanded={showMap} aria-controls="venue" onClick={() => setShowMap(!showMap)}>{showMap ? 'Hide map' : 'Get directions'}</button>
              </div>
            </div>
            <dl className="js-facts">
              {[[STAGES.length, 'stages'], [MATCHES, 'matches'], [2, 'turfs']].map(([n, l]) => <div key={l}><dd className="num">{n}</dd><dt>{l}</dt></div>)}
            </dl>
          </div>
          {showMap && <Venue />}
          <ol className="js-bar" aria-label="Stages">
            {STAGES.map((s) => (
              <li key={s.id} style={{ flex: mins(s.end) - mins(s.start) }}>
                <a href={`#${s.id}`}><span className="js-barc" style={{ background: s.color, boxShadow: s.color === '#141414' ? 'inset 0 0 0 1px rgba(255,255,255,.4)' : 'none' }} /><span className="mono js-bart">{hm(s.start)}</span><span className="js-barn">{s.short}</span></a>
              </li>
            ))}
          </ol>
        </section>

        <section className="card js-picker" aria-label="Pick your team">
          <div className="js-pickhead"><h2>Which team are you in?</h2><span className="muted">Pick one and your matches light up through the day. We remember it on this device.</span></div>
          <div className="js-pickgrid" role="radiogroup" aria-label="Your team">
            {[{ no: 0, name: 'All teams', color: 'var(--card)', ink: 'var(--ink)' }, ...orderTeams(SCHEDULE_TEAMS)].map((t) => {
              const on = pick === t.no;
              return (
                <button key={t.no} type="button" role="radio" aria-checked={on} onClick={() => setPick(t.no)} className={`js-pick${on ? ' on' : ''}`}
                  style={{ background: t.color, color: t.ink, borderColor: on ? 'var(--ink)' : (t.no === 0 || t.no === 8 ? 'var(--border2)' : 'transparent') }}>
                  <span className="mono" style={{ fontSize: 11, opacity: 0.75 }}>{t.no ? `${t.no <= 4 ? 'A' : 'B'} · ${t.no}` : 'ALL'}</span>
                  <span>{t.name}</span>
                </button>
              );
            })}
          </div>
          {pick > 0 && <YourDay pick={pick} />}
        </section>

        <ol className="js-stages">
          {STAGES.map((s, i) => (
            <li key={s.id} id={s.id} className="js-stage">
              <div className="js-rail"><span className="js-icon" style={{ background: s.color, color: s.ink }}><Icon name={s.icon} /></span><span className="js-line" aria-hidden="true" /></div>
              <section className="card js-scard" aria-labelledby={`${s.id}-title`}>
                <header className="js-shead">
                  <div><div className="mono" style={{ fontSize: 11, letterSpacing: 1.4, color: s.label }}>STAGE {i + 1} · {hm(s.start)} – {hm(s.end)} PM</div><h2 id={`${s.id}-title`}>{s.title}</h2></div>
                  <span className="muted" style={{ fontSize: 14 }}>{s.meta}</span>
                </header>
                <p className="js-lead">{s.lead}</p>
                {s.activities && (
                  <ol className="js-acts">
                    {s.activities.map(([t, d], k) => <li key={t}><span className="mono">{String(k + 1).padStart(2, '0')}</span><b>{t}</b><span className="muted">{d}</span></li>)}
                  </ol>
                )}
                {s.slots && (
                  <div className="js-table">
                    <div className="js-row js-thead" aria-hidden="true"><span>TIME</span><span>TURF 1</span><span>TURF 2</span><span>RESTING</span></div>
                    {s.slots.map((t) => <SlotRow key={t} time={t} pick={pick} />)}
                  </div>
                )}
                {s.note && <p className="js-note">{s.note}</p>}
                {s.closing && (
                  <div className="js-closing">
                    <div className="js-awards">
                      {AWARDS.map(([t, d]) => (
                        <div key={t}><span className="js-star" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" /></svg></span><b>{t}</b><span className="muted">{d}</span></div>
                      ))}
                    </div>
                    <div className="js-podium">
                      <div className="mono" style={{ fontSize: 11, letterSpacing: 1.4, color: 'rgba(255,255,255,.65)' }}>THE PODIUM · LAST THING OF THE NIGHT</div>
                      <div className="js-steps">
                        {PODIUM.map((p) => (
                          <div key={p.place}>
                            <span className="js-medal" style={{ background: p.medal }}>{p.place}</span>
                            <b>{p.title}</b><span className="js-ptext">{p.text}</span>
                            <span className="js-block" style={{ height: p.h, background: p.block }} />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </li>
          ))}
        </ol>
        <Disclaimer2026 />
      </main>
    </>
  );
}
