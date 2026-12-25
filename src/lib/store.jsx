import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, configured } from './supabase.js';

export const Ctx = createContext(null);
const TABLES = ['settings', 'teams', 'players', 'bids', 'events'];

// Teams always show Bleed Blue first, Red Devils second, Golden third, then the rest in their usual order.
const FIRST = [/\bblue\b/i, /\bred\b/i, /\bgold/i];
const rank = (name) => { const i = FIRST.findIndex((r) => r.test(name || '')); return i < 0 ? FIRST.length : i; };
export function orderTeams(list) {
  return [...(list || [])].map((t, i) => ({ t, i })).sort((a, b) => rank(a.t.name) - rank(b.t.name) || a.i - b.i).map((x) => x.t);
}

async function fetchTable(t) {
  let q = supabase.from(t).select('*');
  if (t === 'teams') q = q.order('sort');
  if (t === 'players') q = q.order('lot', { ascending: true, nullsFirst: false });
  if (t === 'bids') q = q.order('id', { ascending: false }).limit(2000);
  if (t === 'events') q = q.order('id', { ascending: false }).limit(200);
  const { data, error } = await q;
  if (error) throw error;
  if (t === 'teams') return orderTeams(data);
  return t === 'settings' ? data[0] : data;
}

export function DataProvider({ children }) {
  const [state, setState] = useState({ loading: true, error: null, settings: null, teams: [], players: [], bids: [], events: [] });
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const reload = useCallback(async (tables = TABLES) => {
    try {
      const res = await Promise.all(tables.map(fetchTable));
      setState((s) => {
        const n = { ...s, loading: false, error: null };
        tables.forEach((t, i) => { n[t] = res[i]; });
        return n;
      });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message || String(e) }));
    }
  }, []);

  useEffect(() => {
    if (!configured) { setState((s) => ({ ...s, loading: false })); return; }
    reload();
    const pending = new Set();
    let timer = null;
    const ch = supabase.channel('auction');
    TABLES.forEach((t) => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => {
      pending.add(t);
      clearTimeout(timer);
      timer = setTimeout(() => { const list = [...pending]; pending.clear(); reload(list); }, 120);
    }));
    ch.subscribe((status) => { if (status === 'SUBSCRIBED') reload(); });
    // Safety net: refresh every 20 s in case a live update was missed.
    const poll = setInterval(() => reload(), 20000);
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthReady(true); }).catch(() => setAuthReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => { supabase.removeChannel(ch); clearInterval(poll); clearTimeout(timer); sub.subscription.unsubscribe(); };
  }, [reload]);

  return <Ctx.Provider value={{ ...state, reload, session, authReady, isAdmin: Boolean(session) }}>{children}</Ctx.Provider>;
}

export function useData() { return useContext(Ctx); }
