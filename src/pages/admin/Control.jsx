import { useEffect, useRef, useState } from 'react';
import { useData } from '../../lib/store.jsx';
import { teamState, blockReason, nextBid, bidLadder, inr, ROUND_NAMES, roundPool } from '../../lib/rules.js';
import { bringUpNext, placeBid, sell, markUnsold, undo } from '../../lib/actions.js';
import { Header, Photo, useToast } from '../../components/ui.jsx';
import { TeamCard } from '../../components/TeamCard.jsx';

export default function Control() {
  const d = useData();
  const [toast, say] = useToast();
  const [busy, setBusy] = useState(false);
  const [jumpTeam, setJumpTeam] = useState('');
  const [jumpAmt, setJumpAmt] = useState('');
  const [round, setRound] = useState(null);
  const ref = useRef(d);
  ref.current = d;
  const { settings, teams, players, events } = d;
  const player = players.find((p) => p.id === settings.current_player_id);
  const next = nextBid(settings.current_bid, settings.base_price);
  const activeRound = round || settings.round;

  async function run(fn, ok) {
    if (busy) return;
    setBusy(true);
    try { await fn(); if (ok) say(ok); await ref.current.reload(); }
    catch (e) { say(e.message || String(e), true); }
    finally { setBusy(false); }
  }

  const reasonFor = (t, amount = next) => (player ? blockReason({ team: t, amount, player, teams, players, settings, leadingTeamId: settings.leading_team_id }) : 'No player');
  const bid = (t, amount = next) => { const r = reasonFor(t, amount); if (r) { say(`${t.name} can’t bid: ${r.toLowerCase()}`, true); return; } run(() => placeBid(t, amount, ref.current)); };

  useEffect(() => {
    function onKey(e) {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (/^[1-9]$/.test(k) && teams[Number(k) - 1]) { e.preventDefault(); bid(teams[Number(k) - 1]); }
      else if (k === 's') run(() => sell(ref.current), 'Sold');
      else if (k === 'u') run(() => markUnsold(ref.current), 'Marked unsold');
      else if (k === 'z') run(() => undo(), 'Undone');
      else if (k === 'n') run(() => bringUpNext(activeRound, ref.current));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const leading = teams.find((t) => t.id === settings.leading_team_id);
  const jumpTeamObj = teams.find((t) => t.id === jumpTeam);
  const ladder = jumpTeamObj ? bidLadder(teamState(jumpTeamObj, players, settings).max, settings.base_price).filter((v) => v >= next) : [];
  const poolCount = roundPool(activeRound, players).length;

  return (
    <>
      <Header admin />
      <div style={{ maxWidth: 1440, margin: '0 auto', padding: '20px clamp(12px, 3vw, 32px) 40px', display: 'flex', flexWrap: 'wrap', gap: 20 }}>
        <div style={{ flex: '1 1 760px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card" style={{ padding: 20, display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
            <Photo url={player?.photo_url} label="Photo" style={{ width: 120, height: 150, borderRadius: 12, flex: 'none' }} />
            <div style={{ flex: '1 1 280px', minWidth: 0 }}>
              {player ? (<>
                <div className="lbl">Lot {player.lot ?? '—'} · {[player.role, player.level, player.gender].filter(Boolean).join(' · ')}</div>
                <div style={{ marginTop: 6, fontSize: 34, fontWeight: 700, letterSpacing: -0.8 }}>{player.name}</div>
                <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                  <span className="num" style={{ fontSize: 56, fontWeight: 600, letterSpacing: -2, lineHeight: 1 }}>{inr(settings.current_bid ?? settings.base_price)}</span>
                  {leading ? <span style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '8px 12px', borderRadius: 10, background: 'var(--slot)', fontWeight: 600 }}><span style={{ width: 8, height: 20, borderRadius: 2, background: leading.color, boxShadow: 'inset 0 0 0 1px var(--border2)' }} />{leading.name}</span> : <span className="muted">Opening price, no bids yet</span>}
                  <span className="muted" style={{ fontSize: 14 }}>Next step <b style={{ color: 'var(--accent)' }}>{inr(next)}</b></span>
                </div>
              </>) : (<>
                <div className="lbl">{ROUND_NAMES[settings.round]}</div>
                <div style={{ marginTop: 6, fontSize: 28, fontWeight: 700 }}>No player on the block</div>
                <p className="muted" style={{ margin: '6px 0 0' }}>Choose a round on the right and bring up the next player.</p>
              </>)}
            </div>
            <div style={{ flex: '1 1 240px', maxWidth: 340, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }} className="muted">Jump bid</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <select aria-label="Team for jump bid" className="input" style={{ flex: 1, minWidth: 0 }} value={jumpTeam} onChange={(e) => { setJumpTeam(e.target.value); setJumpAmt(''); }}><option value="">Team</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                <select aria-label="Amount for jump bid" className="input" style={{ width: 110, flex: 'none' }} value={jumpAmt} onChange={(e) => setJumpAmt(e.target.value)} disabled={!jumpTeam}><option value="">₹</option>{ladder.map((v) => <option key={v} value={v}>{inr(v)}</option>)}</select>
              </div>
              <button type="button" className="btn" disabled={!player || !jumpTeam || !jumpAmt || busy} onClick={() => bid(jumpTeamObj, Number(jumpAmt))}>Set bid</button>
            </div>
          </section>

          <section aria-label="Team bids">
            <div className="muted" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 13 }}><b>Tap a team to raise the bid to {inr(next)}</b><span>Keys <span className="k">1</span>–<span className="k">{teams.length}</span></span></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
              {teams.map((t, i) => {
                const st = teamState(t, players, settings);
                const reason = player ? reasonFor(t) : (st.full ? 'Squad full' : 'No player');
                const isLead = t.id === settings.leading_team_id;
                const label = isLead ? `Holds ${inr(settings.current_bid)}` : reason && reason !== 'No player' ? 'Can’t bid' : `Bid ${inr(next)}`;
                return <TeamCard key={t.id} team={t} st={st} reason={reason === 'No player' ? null : reason} leading={isLead} settings={settings} keyHint={String(i + 1)} actionLabel={label} big onClick={player && !busy ? () => bid(t) : undefined} height={140} />;
              })}
            </div>
          </section>

          <section style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12 }}>
            <button type="button" className="btn dark" style={{ height: 110, flexDirection: 'column', fontSize: 22, letterSpacing: 1 }} disabled={!leading || busy} onClick={() => run(() => sell(ref.current), 'Sold')}>
              SOLD<span style={{ fontSize: 13, letterSpacing: 0, fontWeight: 400, opacity: 0.8 }}>{leading ? `to ${leading.name} for ${inr(settings.current_bid)} · S` : 'needs a bid · S'}</span>
            </button>
            <button type="button" className="btn" style={{ height: 110, flexDirection: 'column', fontSize: 20 }} disabled={!player || busy} onClick={() => run(() => markUnsold(ref.current), 'Marked unsold')}>Unsold<span className="muted" style={{ fontSize: 13, fontWeight: 400 }}>to second round · U</span></button>
            <button type="button" className="btn" style={{ height: 110, flexDirection: 'column', fontSize: 20 }} disabled={busy} onClick={() => run(() => undo(), 'Undone')}>Undo<span className="muted" style={{ fontSize: 13, fontWeight: 400 }}>last action · Z</span></button>
          </section>
        </div>

        <aside style={{ flex: '0 1 320px', minWidth: 260, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card" style={{ padding: '18px 20px' }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>Next player</h2>
            <div className="seg" role="group" aria-label="Round" style={{ marginTop: 12, display: 'flex' }}>
              {['women', 'main', 'second'].map((r) => <button key={r} type="button" className={activeRound === r ? 'on' : ''} aria-pressed={activeRound === r} onClick={() => setRound(r)} style={{ flex: 1, padding: '0 8px', fontSize: 13 }}>{ROUND_NAMES[r].replace(' round', '').replace("'s", '')}</button>)}
            </div>
            <p className="muted" style={{ margin: '10px 0 14px', fontSize: 13 }}>Picked at random from {poolCount} left in the {ROUND_NAMES[activeRound].toLowerCase()}.</p>
            <button type="button" className="btn primary" style={{ width: '100%', height: 48 }} disabled={busy || Boolean(player) || !poolCount} onClick={() => run(() => bringUpNext(activeRound, ref.current))}>Bring up next player <span className="mono" style={{ fontSize: 12, opacity: 0.8 }}>N</span></button>
          </section>
          <section className="card" style={{ padding: '18px 20px', flex: 1 }}>
            <h2 style={{ margin: '0 0 6px', fontSize: 15 }}>Activity</h2>
            {events.slice(0, 14).map((e) => (
              <div key={e.id} style={{ display: 'flex', gap: 10, padding: '9px 0', borderTop: '1px solid var(--line)', fontSize: 13 }}>
                <span className="mono muted" style={{ fontSize: 11, width: 40, flex: 'none' }}>{new Date(e.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                <span style={{ color: e.type === 'bid' ? 'var(--muted)' : 'var(--ink)' }}>{e.summary}</span>
              </div>
            ))}
            {!events.length && <p className="muted" style={{ fontSize: 13 }}>Nothing yet.</p>}
          </section>
        </aside>
      </div>
      {toast}
    </>
  );
}
