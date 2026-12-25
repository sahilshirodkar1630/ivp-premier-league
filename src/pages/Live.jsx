import { useViewers } from '../lib/presence.jsx';
import { Link } from 'react-router-dom';
import { useData } from '../lib/store.jsx';
import { teamState, blockReason, nextBid, inr, ROUND_NAMES } from '../lib/rules.js';
import { Logo, ThemeButton, LevelBars, Photo, Loading, ViewerCount, teamText } from '../components/ui.jsx';
import { TeamCard } from '../components/TeamCard.jsx';
import { useSoldShowcase, SoldBlock, soldColours } from '../components/SoldStamp.jsx';

function statLine(s) {
  if (!s) return null;
  const parts = [];
  if (s.runs) parts.push(`${s.runs} runs`);
  if (s.sr) parts.push(`SR ${s.sr}`);
  if (s.wickets) parts.push(`${s.wickets} wkts`);
  return parts.length ? 'Last season: ' + parts.join(' · ') : null;
}

export default function Live() {
  const embed = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1';
  const viewers = useViewers();
  const d = useData();
  const sold = useSoldShowcase(d.players || [], d.settings || {}, !d.loading && !!d.settings);
  if (d.loading || !d.settings) return <Loading error={d.error} />;
  const { settings, teams, players } = d;
  const player = players.find((p) => p.id === settings.current_player_id);
  const leading = teams.find((t) => t.id === settings.leading_team_id);
  const next = nextBid(settings.current_bid, settings.base_price);
  const counts = {
    women: players.filter((p) => p.gender === 'Female' && p.status === 'pool').length,
    main: players.filter((p) => p.status === 'pool').length,
    second: players.filter((p) => p.status === 'unsold').length
  };
  const leadState = leading ? teamState(leading, players, settings) : null;
  const tier = settings.current_bid == null || settings.current_bid < 100 ? 0 : settings.current_bid < 200 ? 1 : 2;
  const line = statLine(player?.stats);

  return (
    <div className={'live-root' + (embed ? ' is-embed' : '')} style={{ minHeight: '100vh', padding: '24px clamp(16px, 3vw, 48px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <header className="live-head" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="live-brand" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Logo height={44} />
          <div><div style={{ fontSize: 22, fontWeight: 700 }}>Indus Premier League</div><div className="lbl">Mumbai 2027 · Player auction</div></div>
        </div>
        <nav aria-label="Rounds" className="live-rounds" style={{ display: 'flex', gap: 8, fontSize: 14, fontWeight: 600 }}>
          {['women', 'main', 'second'].map((r) => (
            <div key={r} style={{ width: 170, minWidth: 0, flex: '0 1 170px' }}>
              <div style={{ height: 4, borderRadius: 2, background: settings.round === r ? 'var(--accent)' : 'var(--border2)' }} />
              <div style={{ marginTop: 8, color: settings.round === r ? 'var(--accent)' : 'var(--ink)' }}>{ROUND_NAMES[r]}</div>
              <div className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{counts[r]} waiting</div>
            </div>
          ))}
        </nav>
        <div className="live-btns" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span className="mono" style={{ display: 'inline-flex', gap: 8, alignItems: 'center', padding: '8px 14px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--card)', fontSize: 13, fontWeight: 700 }}><span className="dot" style={{ background: 'var(--live)' }} />LIVE{viewers != null && <ViewerCount n={viewers} />}</span>
          {!embed && <>
          <Link className="btn" style={{ height: 36 }} to="/schedule">Schedule</Link>
          <Link className="btn" style={{ height: 36 }} to="/teams">Teams</Link>
          <Link className="btn" style={{ height: 36 }} to="/players">Players</Link>
          <Link className="btn" style={{ height: 36 }} to="/rules">Rules</Link>
          <ThemeButton />
          </>}
        </div>
      </header>

      <main className="live-main">
        <div className="live-photo" style={{ position: 'relative', borderRadius: 20, overflow: 'hidden' }}>
          <Photo url={(player || sold.player)?.photo_url} style={{ position: 'absolute', inset: 0 }} />
          {player && <span className="mono" style={{ position: 'absolute', left: 16, top: 16, padding: '6px 12px', borderRadius: 8, background: 'var(--ink)', color: 'var(--bg)', fontSize: 13, fontWeight: 700 }}>LOT {player.lot ?? '—'}</span>}
        </div>

        <section className={'card live-player' + (!player && sold.player ? ' is-sold' : '')} onClick={!player && sold.player ? sold.skip : undefined}
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 20, ...(!player && sold.player ? soldColours(teams.find((t) => t.id === sold.player.team_id)) : {}) }}>
          {!player && sold.player ? (
            <SoldBlock player={sold.player} team={teams.find((t) => t.id === sold.player.team_id)} waiting={sold.waiting} />
          ) : player ? (
            <>
              <div>
                <div className="lbl">{[player.role, player.style, player.gender].filter(Boolean).join(' · ')}</div>
                <h1 className="pop" key={player.id} style={{ margin: '10px 0 0', fontSize: 'clamp(30px, min(4.4vw, 7.5vh), 64px)', fontWeight: 700, letterSpacing: -1.8, lineHeight: 1 }}>{player.name}</h1>
                <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: '8px 28px', fontSize: 15 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span className="muted">Level</span><LevelBars level={player.level} /><b>{player.level || '—'}</b></span>
                  <span><span className="muted">Last season</span> <b>{player.last_team || '—'}</b></span>
                  {line && <span><b>{line}</b></span>}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, borderTop: '1px solid var(--border)', paddingTop: 20 }}>
                <div>
                  <div className="lbl">Current bid</div>
                  <div className="num pop" key={settings.current_bid ?? 'none'} style={{ fontSize: 'clamp(64px, min(10vw, 16vh), 160px)', fontWeight: 600, letterSpacing: -5, lineHeight: 1 }}>{settings.current_bid == null ? inr(settings.base_price) : inr(settings.current_bid)}</div>
                </div>
                <div style={{ textAlign: 'right', paddingBottom: 12 }}>
                  {leading ? (
                    <>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '10px 16px', borderRadius: 12, background: 'var(--slot)' }}>
                        <span style={{ width: 10, height: 28, borderRadius: 3, background: leading.color, boxShadow: 'inset 0 0 0 1px var(--border2)' }} />
                        <span style={{ fontSize: 24, fontWeight: 700 }}>{leading.name}</span>
                      </span>
                      <div className="muted" style={{ marginTop: 10, fontSize: 15 }}>holds the bid · their max <b style={{ color: 'var(--ink)' }}>{inr(leadState.max)}</b></div>
                    </>
                  ) : <div className="muted" style={{ fontSize: 18 }}>Opening price · waiting for the first bid</div>}
                </div>
              </div>
              <div>
                <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}><span>BID STEPS</span><span>NEXT BID <b style={{ color: 'var(--accent)', fontSize: 14 }}>{inr(next)}</b></span></div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                  {['+₹10 up to ₹100', '+₹20 up to ₹200', '+₹25 above ₹200'].map((t, i) => (
                    <div key={t}><div style={{ height: 8, borderRadius: 4, background: i < tier ? 'var(--ink)' : i === tier ? 'var(--accent)' : 'var(--line)' }} /><div style={{ marginTop: 6, fontSize: 13, color: i === tier ? 'var(--accent)' : 'var(--muted)', fontWeight: i === tier ? 600 : 400 }}>{t}</div></div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div style={{ margin: 'auto', textAlign: 'center' }}>
              <div className="lbl">{ROUND_NAMES[settings.round]}</div>
              <h1 style={{ fontSize: 'clamp(32px, 4vw, 56px)', margin: '12px 0 0', letterSpacing: -1.5 }}>Next player coming up…</h1>
              <p className="muted">Teams, purses and squads below update live.</p>
            </div>
          )}
        </section>

      </main>

      <SoldTicker players={players} teams={teams} />

      <footer className="live-strip" style={{ '--n': Math.max(teams.length, 1) }}>
        {teams.map((t) => {
          const st = teamState(t, players, settings);
          const reason = player ? blockReason({ team: t, amount: next, player, teams, players, settings, leadingTeamId: settings.leading_team_id }) : (st.full ? 'Squad full' : null);
          return <TeamCard key={t.id} team={t} st={st} reason={reason} leading={t.id === settings.leading_team_id} settings={settings} />;
        })}
      </footer>
    </div>
  );
}

// "Just sold" ticker above the team strip: latest sales scroll left to right, like an IPL auction broadcast.
function SoldTicker({ players, teams }) {
  const recent = players
    .filter((p) => p.status === 'sold' && p.price != null)
    .sort((a, b) => (b.sold_at || '').localeCompare(a.sold_at || ''))
    .slice(0, 12);
  if (!recent.length) return null;
  const items = recent.map((p) => {
    const t = teams.find((x) => x.id === p.team_id);
    return (
      <span className="tick-item" key={p.id}>
        <span className="tick-team" style={{ background: t?.color, color: t ? teamText(t) : '#fff' }}>{t?.name}</span>
        <b>{p.name}</b>
        <span className="tick-price num">{inr(p.price)}</span>
        <span className="tick-sep" aria-hidden="true">◆</span>
      </span>
    );
  });
  const secs = Math.max(30, recent.length * 7);
  return (
    <section className="tick" aria-label="Just sold">
      <span className="tick-label mono">JUST SOLD</span>
      <div className="tick-window">
        <div className="tick-track" style={{ animationDuration: secs + 's' }}>
          <div className="tick-run">{items}</div>
          <div className="tick-run" aria-hidden="true">{items}</div>
        </div>
      </div>
    </section>
  );
}
