import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase.js';

// Counts everyone who has the site open right now, using Supabase Realtime presence.
// Each open tab joins the "viewers" channel with its own key; the count is the number of keys.
const Viewers = createContext(null);

function tabKey() {
  try {
    let k = sessionStorage.getItem('ivp-viewer');
    if (!k) { k = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); sessionStorage.setItem('ivp-viewer', k); }
    return k;
  } catch { return String(Math.random()).slice(2); }
}

export function ViewersProvider({ children }) {
  const [count, setCount] = useState(null);
  useEffect(() => {
    if (!supabase) return undefined;
    const ch = supabase.channel('viewers', { config: { presence: { key: tabKey() } } });
    const sync = () => setCount(Object.keys(ch.presenceState()).length);
    ch.on('presence', { event: 'sync' }, sync)
      .on('presence', { event: 'join' }, sync)
      .on('presence', { event: 'leave' }, sync)
      .subscribe((status) => { if (status === 'SUBSCRIBED') ch.track({ since: new Date().toISOString() }); });
    return () => { supabase.removeChannel(ch); };
  }, []);
  return <Viewers.Provider value={count}>{children}</Viewers.Provider>;
}

export const useViewers = () => useContext(Viewers);
