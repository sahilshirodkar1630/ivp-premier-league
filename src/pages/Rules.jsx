import { useEffect, useState } from 'react';
import { Header } from '../components/ui.jsx';
import { RULE_SECTIONS, VERDICTS, ORGANISERS_NOTE } from '../lib/rulebook.js';

const ICONS = {
  gavel: <path d="M14 4l6 6M11 7l6 6M12.5 5.5l-4 4 6 6 4-4M8.5 9.5L3 15l2 2 5.5-5.5M4 21h9" />,
  trophy: <><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8M9.5 18h5" /></>,
  bat: <><path d="M15 3l6 6-9.5 9.5-6-6z" /><path d="M5.5 12.5L3 15l6 6 2.5-2.5" /><circle cx="18.5" cy="18.5" r="2" /></>,
  whistle: <><path d="M3 12a6 6 0 1 0 11.5-2.5L21 7V4h-9.5A6 6 0 0 0 3 12z" /><circle cx="9" cy="12" r="2" /></>
};
const count = (s) => s.groups.reduce((n, g) => n + g.items.length, 0);
const keyCount = (s) => s.groups.reduce((n, g) => n + g.items.filter((i) => i.key).length, 0);
const fromHash = () => { const h = window.location.hash.slice(1); return RULE_SECTIONS.some((s) => s.id === h) ? h : RULE_SECTIONS[0].id; };

export default function Rules() {
  const [sec, setSec] = useState(fromHash);
  useEffect(() => { const on = () => setSec(fromHash()); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  const choose = (id) => { setSec(id); window.history.replaceState(null, '', `#${id}`); };
  const S = RULE_SECTIONS.find((s) => s.id === sec);
  const unit = S.id === 'umpires' ? 'duties' : 'rules';

  return (
    <>
      <Header />
      <main className="wrap">
        <section className="js-hero rb-hero" aria-label="Rules">
          <div className="js-glow" aria-hidden="true" style={{ background: 'radial-gradient(circle, rgba(194,24,91,.45), rgba(194,24,91,0) 70%)' }} />
          <div className="rb-head">
            <div><div className="mono js-eyebrow">RULES</div><h1>Know the game<br />before match day.</h1></div>
            <p>Pick a section. Rules marked <b style={{ color: '#FFD66B' }}>KEY</b> are the ones people most often get wrong.</p>
          </div>
          <div className="rb-blocks" role="tablist" aria-label="Rule sections">
            {RULE_SECTIONS.map((s) => {
              const on = s.id === sec;
              const chipBg = on ? (s.ink === '#FFFFFF' ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.1)') : s.color;
              return (
                <button key={s.id} type="button" role="tab" id={`tab-${s.id}`} aria-selected={on} aria-controls="rules-panel" onClick={() => choose(s.id)}
                  className={`rb-block${on ? ' on' : ''}`} style={on ? { background: s.color, color: s.ink } : null}>
                  <span className="rb-btop">
                    <span className="rb-chip" style={{ background: chipBg, color: s.ink, boxShadow: s.color === '#141414' && !on ? 'inset 0 0 0 1px rgba(255,255,255,.35)' : 'none' }}>
                      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[s.icon]}</svg>
                    </span>
                    <span className="mono" style={{ fontSize: 12, opacity: 0.8 }}>{count(s)} {s.id === 'umpires' ? 'DUTIES' : 'RULES'}</span>
                  </span>
                  <span><span className="rb-btitle">{s.title}</span><span className="rb-bsub">{s.sub}</span></span>
                </button>
              );
            })}
          </div>
        </section>

        <section id="rules-panel" role="tabpanel" aria-labelledby={`tab-${S.id}`} style={{ marginTop: 24 }}>
          <div className="rb-title"><h2>{S.title} rules</h2><span className="muted">{count(S)} {unit} · {keyCount(S)} key</span></div>

          <div className="rb-high">
            {S.high.map((h) => (
              <div key={h.big + h.unit} className="card" style={{ borderTop: `4px solid ${S.color === '#141414' ? 'var(--ink)' : S.color}` }}>
                <div className="rb-hbig"><span>{h.big}</span>{h.unit && <span className="muted">{h.unit}</span>}</div>
                <p className="muted">{h.text}</p>
              </div>
            ))}
          </div>

          {S.id === 'match' && (
            <section className="card rb-verdict" aria-label="Out or not out">
              <div className="rb-vhead"><h3>Out or not out? Box cricket calls</h3><span className="muted">The calls that cause the most arguments</span></div>
              <div className="rb-vgrid">
                {VERDICTS.map((v) => (
                  <div key={v.v} className="rb-vcol">
                    <div className="rb-vtag" style={{ background: v.c, color: v.v === 'NO-BALL' ? '#141414' : '#FFFFFF' }}>{v.v}</div>
                    <ul>{v.items.map((t) => <li key={t}>{t}</li>)}</ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="rb-groups">
            {S.groups.map((g) => (
              <section key={g.title} className="card rb-group">
                <h3>{g.title}</h3>
                <ol>
                  {g.items.map((r) => (
                    <li key={r.n} className={r.key ? 'key' : ''}>
                      <span className="mono rb-n">{String(r.n).padStart(2, '0')}</span>
                      <span>{r.key && <span className="rb-key mono">KEY</span>}{r.t}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>

          <div className="rb-notice" role="note">
            <span className="rb-warn" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.5" /></svg></span>
            <p>{ORGANISERS_NOTE}</p>
          </div>
        </section>
      </main>
    </>
  );
}
