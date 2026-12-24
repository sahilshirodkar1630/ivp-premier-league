// In-browser stand-in for Supabase, used only when VITE_DEMO=1 (rehearsals and automated tests).
// Data lives in localStorage and is shared across tabs; changes are broadcast like Supabase live updates.
const KEY = 'ivp-demo-db';
const PK = { player_contacts: 'player_id' };
const NUMERIC = ['bids', 'events', 'backups'];
export const DEMO_PASSWORD = 'demo1234';

const TEAMS = [['Magenta Marvels', '#C2185B', 'w'], ['White Warriors', '#F7F7F5', 'd'], ['Golden Reincarnations', '#E0B23A', 'd'], ['Bleed Blue', '#2457D6', 'w'], ['Orange Titans', '#FF6B00', 'd'], ['Black Caps', '#0A0A0A', 'w'], ['Purple Rockstars', '#7442E0', 'w'], ['Red Devils', '#D32F2F', 'w']];
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now());

function seed() {
  return {
    seq: 1,
    settings: [{ id: 1, purse: 500, squad_size: 8, base_price: 10, round: 'women', current_player_id: null, current_bid: null, leading_team_id: null, updated_at: new Date().toISOString() }],
    teams: TEAMS.map(([name, color, tone], i) => ({ id: uuid(), name, color, tone, captain_id: null, sort: i + 1 })),
    players: [], player_contacts: [], bids: [], events: [], backups: []
  };
}
function load() { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && v.settings) return v; } catch { /* fresh */ } const s = seed(); save(s); return s; }
function save(db) { localStorage.setItem(KEY, JSON.stringify(db)); }

const bus = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ivp-demo') : null;
const local = new Set();
function emit(table) { bus?.postMessage({ table }); local.forEach((fn) => fn(table)); }

const DEFAULTS = {
  players: () => ({ stats: {}, status: 'pool', created_at: new Date().toISOString() }),
  bids: () => ({ created_at: new Date().toISOString() }),
  events: () => ({ created_at: new Date().toISOString() }),
  backups: () => ({ created_at: new Date().toISOString() }),
  teams: () => ({ captain_id: null, tone: 'w', sort: 0 })
};

class Query {
  constructor(client, table) { Object.assign(this, { client, table, op: 'select', filters: [], orders: [], lim: null, one: null, payload: null, returning: false }); }
  select() { if (this.op !== 'select') this.returning = true; return this; }
  insert(rows) { this.op = 'insert'; this.payload = Array.isArray(rows) ? rows : [rows]; return this; }
  upsert(rows) { this.op = 'upsert'; this.payload = Array.isArray(rows) ? rows : [rows]; return this; }
  update(patch) { this.op = 'update'; this.payload = patch; return this; }
  delete() { this.op = 'delete'; return this; }
  eq(c, v) { this.filters.push((r) => r[c] === v); return this; }
  in(c, vs) { this.filters.push((r) => vs.includes(r[c])); return this; }
  gte(c, v) { this.filters.push((r) => r[c] >= v); return this; }
  not(c, op, v) { this.filters.push((r) => (op === 'is' && v === null ? r[c] !== null && r[c] !== undefined : r[c] !== v)); return this; }
  order(c, o = {}) { this.orders.push([c, o.ascending !== false, o.nullsFirst]); return this; }
  limit(n) { this.lim = n; return this; }
  single() { this.one = 'single'; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }
  then(res, rej) { return Promise.resolve().then(() => this.run()).then(res, rej); }
  run() {
    const write = this.op !== 'select';
    if (write && !this.client.session) return { data: null, error: { message: 'new row violates row-level security policy' } };
    if (!write && ['player_contacts', 'backups'].includes(this.table) && !this.client.session) return { data: [], error: null };
    const db = load();
    let rows = db[this.table];
    if (!rows) return { data: null, error: { message: 'unknown table ' + this.table } };
    let out;
    const match = (r) => this.filters.every((f) => f(r));
    if (this.op === 'select') {
      out = rows.filter(match).map((r) => ({ ...r }));
      for (const [c, asc, nf] of [...this.orders].reverse()) {
        out.sort((a, b) => { const x = a[c], y = b[c]; if (x == null && y == null) return 0; if (x == null) return nf ? -1 : 1; if (y == null) return nf ? 1 : -1; return (x < y ? -1 : x > y ? 1 : 0) * (asc ? 1 : -1); });
      }
      if (this.lim != null) out = out.slice(0, this.lim);
    } else if (this.op === 'insert' || this.op === 'upsert') {
      out = [];
      for (const p of this.payload) {
        const pk = PK[this.table] || 'id';
        if (this.op === 'upsert') { const ex = rows.find((r) => r[pk] === p[pk]); if (ex) { Object.assign(ex, p); out.push({ ...ex }); continue; } }
        const row = { ...(DEFAULTS[this.table]?.() || {}), ...p };
        if (pk === 'id' && row.id == null) row.id = NUMERIC.includes(this.table) ? db.seq++ : uuid();
        if (pk === 'id' && rows.some((r) => r.id === row.id)) return { data: null, error: { message: 'duplicate key value violates unique constraint' } };
        rows.push(row); out.push({ ...row });
      }
    } else if (this.op === 'update') {
      out = rows.filter(match); out.forEach((r) => Object.assign(r, this.payload)); out = out.map((r) => ({ ...r }));
    } else if (this.op === 'delete') {
      out = rows.filter(match).map((r) => ({ ...r }));
      db[this.table] = rows.filter((r) => !match(r));
      if (this.table === 'players') { const ids = new Set(out.map((r) => r.id)); db.player_contacts = db.player_contacts.filter((c) => !ids.has(c.player_id)); db.bids = db.bids.filter((b) => !ids.has(b.player_id)); }
      if (this.table === 'teams') { const ids = new Set(out.map((r) => r.id)); db.players.forEach((p) => { if (ids.has(p.team_id)) p.team_id = null; }); db.bids = db.bids.filter((b) => !ids.has(b.team_id)); }
    }
    if (write) { save(db); emit(this.table); }
    if (write && !this.returning && !this.one) return { data: null, error: null };
    if (this.one) {
      if (out.length === 0) return this.one === 'maybe' ? { data: null, error: null } : { data: null, error: { message: 'no rows returned' } };
      return { data: out[0], error: null };
    }
    return { data: out, error: null };
  }
}

// Presence stand-in: every tab announces itself on a BroadcastChannel every 2 s; a tab silent for 6 s is gone.
function fakePresence(key) {
  const seen = new Map(); const handlers = []; let timer; let tracked = false;
  const pbus = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ivp-demo-presence') : null;
  const fire = () => handlers.forEach((f) => f());
  const prune = () => { const now = Date.now(); for (const [k, t] of seen) if (now - t > 6000) seen.delete(k); };
  const onMsg = (e) => { if (e.data.leave) seen.delete(e.data.key); else seen.set(e.data.key, Date.now()); prune(); fire(); };
  const ch = {
    on: (_t, _f, fn) => { handlers.push(fn); return ch; },
    subscribe: (cb) => { pbus?.addEventListener('message', onMsg); setTimeout(() => cb && cb('SUBSCRIBED'), 0); return ch; },
    track: () => { tracked = true; const beat = () => { seen.set(key, Date.now()); pbus?.postMessage({ key }); prune(); fire(); }; beat(); timer = setInterval(beat, 2000); return Promise.resolve('ok'); },
    presenceState: () => { prune(); const o = {}; for (const k of seen.keys()) o[k] = [{}]; return o; },
    stop: () => { clearInterval(timer); if (tracked) pbus?.postMessage({ key, leave: true }); pbus?.removeEventListener('message', onMsg); pbus?.close(); }
  };
  addEventListener('pagehide', () => ch.stop());
  return ch;
}

export function createFakeSupabase() {
  const listeners = new Set();
  const client = {
    session: (() => { try { return JSON.parse(sessionStorage.getItem('ivp-demo-session')); } catch { return null; } })(),
    from: (t) => new Query(client, t),
    auth: {
      getSession: async () => ({ data: { session: client.session } }),
      onAuthStateChange: (fn) => { listeners.add(fn); return { data: { subscription: { unsubscribe: () => listeners.delete(fn) } } }; },
      signInWithPassword: async ({ password }) => {
        if (password !== (localStorage.getItem('ivp-demo-pw') || DEMO_PASSWORD)) return { data: null, error: { message: 'Invalid login credentials' } };
        client.session = { user: { email: 'admin@demo' } }; sessionStorage.setItem('ivp-demo-session', JSON.stringify(client.session));
        listeners.forEach((fn) => fn('SIGNED_IN', client.session)); return { data: { session: client.session }, error: null };
      },
      updateUser: async ({ password }) => {
        if (!client.session) return { data: null, error: { message: 'Not signed in' } };
        localStorage.setItem('ivp-demo-pw', password); return { data: {}, error: null };
      },
      signOut: async () => { client.session = null; sessionStorage.removeItem('ivp-demo-session'); listeners.forEach((fn) => fn('SIGNED_OUT', null)); return { error: null }; }
    },
    storage: {
      from: () => ({
        upload: async (path, file) => {
          const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });
          const m = JSON.parse(localStorage.getItem('ivp-demo-photos') || '{}'); m[path] = url; localStorage.setItem('ivp-demo-photos', JSON.stringify(m));
          return { data: { path }, error: null };
        },
        getPublicUrl: (path) => ({ data: { publicUrl: JSON.parse(localStorage.getItem('ivp-demo-photos') || '{}')[path] } })
      })
    },
    channel: (name, opts) => {
      if (name === 'viewers') return fakePresence(opts?.config?.presence?.key || uuid());
      const handlers = [];
      const ch = {
        on: (_t, filter, fn) => { handlers.push([filter.table, fn]); return ch; },
        subscribe: (cb) => {
          ch.fn = (table) => handlers.forEach(([t, f]) => t === table && f({ table }));
          ch.busFn = (e) => e.data.table && ch.fn(e.data.table);
          bus?.addEventListener('message', ch.busFn); local.add(ch.fn);
          setTimeout(() => cb && cb('SUBSCRIBED'), 0); return ch;
        }
      };
      return ch;
    },
    removeChannel: (ch) => { if (ch.stop) return ch.stop(); bus?.removeEventListener('message', ch.busFn); local.delete(ch.fn); }
  };
  return client;
}
