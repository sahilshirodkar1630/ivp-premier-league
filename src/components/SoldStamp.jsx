import { useEffect, useRef, useState } from 'react';
import { inr } from '../lib/rules.js';
import { teamText } from './ui.jsx';

const MIN_MS = 3800; // each sale shows at least this long when several queue up

// Tracks players who become sold while the page is open.
// Returns the sold player to show in the middle block, or null.
// Several quick sales play one by one; the last one stays until the next player comes up.
// Players already sold when the page loads are not replayed; an undone sale is dropped.
export function useSoldShowcase(players, settings, ready = true) {
  const seen = useRef(null);
  const [queue, setQueue] = useState([]);
  const [shown, setShown] = useState(null);
  const [since, setSince] = useState(0);

  const isSold = (id) => players.some((p) => p.id === id && p.status === 'sold');

  useEffect(() => {
    if (!ready) return; // don't treat the first load as new sales
    const now = new Map(players.map((p) => [p.id, p.status]));
    if (seen.current) {
      const fresh = players.filter((p) => p.status === 'sold' && seen.current.get(p.id) !== 'sold').map((p) => p.id);
      if (fresh.length) setQueue((q) => [...q, ...fresh.filter((id) => !q.includes(id))]);
    }
    seen.current = now;
    // drop undone sales
    if (shown && !isSold(shown)) setShown(null);
    setQueue((q) => (q.every(isSold) ? q : q.filter(isSold)));
  }, [players, ready]);

  // the next player coming up ends the sold display
  useEffect(() => {
    if (settings.current_player_id) { setShown(null); setQueue([]); }
  }, [settings.current_player_id]);

  // advance the queue one sale at a time
  useEffect(() => {
    if (!queue.length) return undefined;
    const take = () => { setShown(queue[0]); setSince(Date.now()); setQueue((q) => q.slice(1)); };
    if (!shown) { take(); return undefined; }
    const t = setTimeout(take, Math.max(0, MIN_MS - (Date.now() - since)));
    return () => clearTimeout(t);
  }, [queue, shown, since]);

  return {
    player: shown ? players.find((p) => p.id === shown && p.status === 'sold') || null : null,
    waiting: queue.length,
    skip: () => setSince(0)
  };
}

export function RoundStamp({ team }) {
  const name = (team || 'Sold').toUpperCase();
  return (
    <svg viewBox="0 0 240 240" width="100%" height="100%" aria-hidden="true">
      <defs>
        <path id="ss-top" d="M 34 120 A 86 86 0 0 1 206 120" />
        <path id="ss-bot" d="M 30 120 A 90 90 0 0 0 210 120" />
      </defs>
      <circle cx="120" cy="120" r="114" fill="var(--stamp-bg)" stroke="currentColor" strokeWidth="8" />
      <circle cx="120" cy="120" r="100" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <text fontFamily="'Space Mono', monospace" fontWeight="700" fontSize={name.length > 18 ? 11.5 : name.length > 12 ? 14 : 17} letterSpacing={name.length > 18 ? 1.5 : 3} fill="currentColor" textAnchor="middle">
        <textPath href="#ss-top" startOffset="50%">{name}</textPath>
      </text>
      <text fontFamily="'Space Mono', monospace" fontWeight="700" fontSize="13" letterSpacing="3" fill="currentColor" textAnchor="middle" dominantBaseline="hanging">
        <textPath href="#ss-bot" startOffset="50%">MUMBAI · 2027</textPath>
      </text>
      <rect x="10" y="92" width="220" height="58" fill="var(--stamp-bg)" stroke="currentColor" strokeWidth="6" />
      <text x="120" y="139" fontFamily="Sora, sans-serif" fontWeight="800" fontSize="50" letterSpacing="5" fill="currentColor" textAnchor="middle">SOLD</text>
      <text x="30" y="84" fontSize="16" fill="currentColor" textAnchor="middle">★</text>
      <text x="210" y="84" fontSize="16" fill="currentColor" textAnchor="middle">★</text>
      <text x="30" y="166" fontSize="16" fill="currentColor" textAnchor="middle">★</text>
      <text x="210" y="166" fontSize="16" fill="currentColor" textAnchor="middle">★</text>
    </svg>
  );
}

// The middle block's content after a sale: team colour, name, final price and the stamp.
export function SoldBlock({ player, team, waiting }) {
  return (
    <div className="sold-block" key={player.id}>
      <div>
        <div className="lbl">{[player.role, player.gender === 'Female' ? 'Women' : null].filter(Boolean).join(' · ') || 'Player'}</div>
        <h1 className="sold-name">{player.name}</h1>
        <div className="sold-team"><span className="sold-swatch" />{team?.name}</div>
      </div>
      <div className="sold-foot">
        <div>
          <div className="lbl">Sold for</div>
          <div className="sold-price num">{inr(player.price)}</div>
        </div>
        {waiting > 0 && <div className="sold-more mono">{waiting} more sold · next in a moment</div>}
      </div>
      <div className="sold-stamp round" role="status" aria-live="assertive" aria-label={`Sold to ${team?.name || 'a team'} for ${inr(player.price)}`}>
        <RoundStamp team={team?.name} />
      </div>
    </div>
  );
}

// A red stamp disappears on red, magenta or orange teams, so those get the team's text colour.
function reddish(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return false;
  const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b); if (max - min < 0.25) return false;
  let h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  h = (h * 60 + 360) % 360; return h < 35 || h > 300;
}

export function soldColours(team) {
  if (!team) return {};
  const ink = teamText(team);
  return { '--team': team.color, '--team-ink': ink, ...(reddish(team.color) ? { '--stamp-ink': ink } : {}) };
}
