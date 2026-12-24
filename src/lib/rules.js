// Pure auction rules. No network, no React: easy to test.

export function nextBid(current, base = 10) {
  if (current == null) return base;
  if (current < 100) return current + 10;
  if (current < 200) return current + 20;
  return current + 25;
}

// Every valid bid amount from the base price up to (and including) the limit.
export function bidLadder(limit, base = 10) {
  const out = [];
  let v = base;
  while (v <= limit) { out.push(v); v = nextBid(v, base); }
  return out;
}

export function isValidStep(amount, base = 10) {
  return bidLadder(amount, base).includes(amount);
}

export function teamState(team, players, settings) {
  const mine = players.filter((p) => p.team_id === team.id && (p.status === 'sold' || p.status === 'captain'));
  const held = mine.length;
  const spent = mine.reduce((s, p) => s + (p.status === 'sold' ? p.price || 0 : 0), 0);
  const purse = settings.purse - spent;
  const full = held >= settings.squad_size;
  const slotsAfter = Math.max(0, settings.squad_size - held - 1);
  const max = full ? 0 : purse - settings.base_price * slotsAfter;
  const hasWoman = mine.some((p) => p.gender === 'Female');
  return { held, spent, purse, full, max, hasWoman, squad: mine };
}

// Why a team cannot bid `amount` on `player` right now, or null if it can.
export function blockReason({ team, amount, player, teams, players, settings, leadingTeamId }) {
  const st = teamState(team, players, settings);
  if (st.full) return 'Squad full';
  if (leadingTeamId === team.id) return 'Holds bid';
  if (amount > st.max) return 'Over max';
  if (player && player.gender === 'Female' && st.hasWoman) {
    const womenLeft = players.filter((p) => p.gender === 'Female' && p.id !== player.id && (p.status === 'pool' || p.status === 'unsold')).length;
    const teamsWithout = teams.filter((t) => !teamState(t, players, settings).hasWoman).length;
    if (womenLeft < teamsWithout) return 'Women rule';
  }
  return null;
}

export function roundPool(round, players) {
  if (round === 'women') return players.filter((p) => p.status === 'pool' && p.gender === 'Female');
  if (round === 'second') return players.filter((p) => p.status === 'unsold');
  return players.filter((p) => p.status === 'pool');
}

export const LEVELS = ['Beginner', 'Occasional', 'Regular', 'Advanced'];
export const ROUND_NAMES = { women: "Women's round", main: 'Main round', second: 'Second round' };

export function inr(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return '₹' + Number(n).toLocaleString('en-IN');
}

