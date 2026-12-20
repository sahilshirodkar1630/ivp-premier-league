// Admin-only writes. Each action logs an event with what to restore on Undo.
import { supabase } from './supabase.js';
import { roundPool, inr } from './rules.js';

const PLAYER_FIELDS = ['id', 'status', 'team_id', 'price', 'sold_round', 'sold_at'];
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k] ?? null]));
const settingsSnap = (s) => pick(s, ['current_player_id', 'current_bid', 'leading_team_id', 'round']);

async function must(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data; }
async function log(type, summary, before) { await must(supabase.from('events').insert({ type, summary, before })); }
async function setSettings(patch) { await must(supabase.from('settings').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', 1)); }

export async function bringUpNext(round, d) {
  const { settings, players } = d;
  if (settings.current_player_id) throw new Error('Sell or mark the current player unsold first.');
  const pool = roundPool(round, players);
  if (!pool.length) throw new Error('No players left in this round.');
  const p = pool[Math.floor(Math.random() * pool.length)];
  await log('up', `Lot ${p.lot ?? '—'} up: ${p.name}`, { settings: settingsSnap(settings), players: [pick(p, PLAYER_FIELDS)] });
  await must(supabase.from('players').update({ status: 'live' }).eq('id', p.id));
  await setSettings({ round, current_player_id: p.id, current_bid: null, leading_team_id: null });
}

export async function placeBid(team, amount, d) {
  const { settings } = d;
  if (!settings.current_player_id) throw new Error('Bring up a player first.');
  const row = await must(supabase.from('bids').insert({ player_id: settings.current_player_id, team_id: team.id, amount }).select('id').single());
  await log('bid', `${team.name} bid ${inr(amount)}`, { settings: settingsSnap(settings), bidId: row.id });
  await setSettings({ current_bid: amount, leading_team_id: team.id });
}

export async function sell(d) {
  const { settings, players, teams } = d;
  const p = players.find((x) => x.id === settings.current_player_id);
  const team = teams.find((t) => t.id === settings.leading_team_id);
  if (!p || !team) throw new Error('No winning bid to sell.');
  await log('sold', `${p.name} sold to ${team.name}, ${inr(settings.current_bid)}`, { settings: settingsSnap(settings), players: [pick(p, PLAYER_FIELDS)] });
  await must(supabase.from('players').update({ status: 'sold', team_id: team.id, price: settings.current_bid, sold_round: settings.round, sold_at: new Date().toISOString() }).eq('id', p.id));
  await setSettings({ current_player_id: null, current_bid: null, leading_team_id: null });
  await saveBackup('After sale: ' + p.name).catch(() => {});
}

export async function markUnsold(d) {
  const { settings, players } = d;
  const p = players.find((x) => x.id === settings.current_player_id);
  if (!p) throw new Error('No player on the block.');
  await log('unsold', `${p.name} unsold`, { settings: settingsSnap(settings), players: [pick(p, PLAYER_FIELDS)] });
  await must(supabase.from('players').update({ status: 'unsold' }).eq('id', p.id));
  await setSettings({ current_player_id: null, current_bid: null, leading_team_id: null });
}

export async function undo() {
  const ev = await must(supabase.from('events').select('*').in('type', ['up', 'bid', 'sold', 'unsold']).order('id', { ascending: false }).limit(1).maybeSingle());
  if (!ev) throw new Error('Nothing to undo.');
  const b = ev.before || {};
  if (b.bidId) await must(supabase.from('bids').delete().eq('id', b.bidId));
  for (const p of b.players || []) { const { id, ...rest } = p; await must(supabase.from('players').update(rest).eq('id', id)); }
  if (b.settings) await setSettings(b.settings);
  await must(supabase.from('events').delete().eq('id', ev.id));
  await log('undo', 'Undid: ' + ev.summary, null);
}

// ---------- Players ----------
export async function savePlayer(player, contact) {
  const { id, ...rest } = player;
  let pid = id;
  if (id) await must(supabase.from('players').update(rest).eq('id', id));
  else pid = (await must(supabase.from('players').insert(rest).select('id').single())).id;
  if (contact) await must(supabase.from('player_contacts').upsert({ player_id: pid, ...contact }));
  return pid;
}
export async function deletePlayer(id) { await must(supabase.from('players').delete().eq('id', id)); }
export async function getContacts() { return must(supabase.from('player_contacts').select('*')); }

export async function uploadPhoto(file) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  await must(supabase.storage.from('photos').upload(path, file, { upsert: false, contentType: file.type }));
  return supabase.storage.from('photos').getPublicUrl(path).data.publicUrl;
}

export async function importPlayers(rows) {
  const existing = await must(supabase.from('players').select('lot'));
  let lot = existing.reduce((m, r) => Math.max(m, r.lot || 0), 0);
  for (const r of rows) {
    const { email, phone, ...p } = r;
    lot += 1;
    const row = await must(supabase.from('players').insert({ ...p, lot }).select('id').single());
    if (email || phone) await must(supabase.from('player_contacts').insert({ player_id: row.id, email, phone }));
  }
  await log('import', `Imported ${rows.length} players`, null);
}

// ---------- Teams & settings ----------
export async function saveTeam(team) { const { id, ...rest } = team; await must(supabase.from('teams').update(rest).eq('id', id)); }

export async function setCaptain(team, playerId, d) {
  const old = d.players.find((p) => p.team_id === team.id && p.status === 'captain');
  if (old) await must(supabase.from('players').update({ status: 'pool', team_id: null }).eq('id', old.id));
  if (playerId) await must(supabase.from('players').update({ status: 'captain', team_id: team.id, price: null }).eq('id', playerId));
  await must(supabase.from('teams').update({ captain_id: playerId || null }).eq('id', team.id));
}

export async function saveSettings(patch) { await setSettings(patch); }

// ---------- Backups ----------
export async function exportAll() {
  const [settings, teams, players, contacts, bids, events] = await Promise.all([
    must(supabase.from('settings').select('*')), must(supabase.from('teams').select('*')),
    must(supabase.from('players').select('*')), must(supabase.from('player_contacts').select('*')),
    must(supabase.from('bids').select('*')), must(supabase.from('events').select('id,type,summary,created_at'))
  ]);
  return { app: 'ivp-premier-league', exported_at: new Date().toISOString(), settings: settings[0], teams, players, contacts, bids, events };
}

export async function saveBackup(reason) { const data = await exportAll(); await must(supabase.from('backups').insert({ reason, data })); return data; }
export async function listBackups() { return must(supabase.from('backups').select('id,reason,created_at').order('id', { ascending: false }).limit(30)); }
export async function getBackup(id) { return (await must(supabase.from('backups').select('data').eq('id', id).single())).data; }

export async function restoreAll(data) {
  if (!data || data.app !== 'ivp-premier-league') throw new Error('This file is not an IVP auction backup.');
  await saveBackup('Before restore');
  await must(supabase.from('bids').delete().gte('id', 0));
  await must(supabase.from('events').delete().gte('id', 0));
  await must(supabase.from('players').delete().not('id', 'is', null));
  await must(supabase.from('teams').delete().not('id', 'is', null));
  if (data.teams?.length) await must(supabase.from('teams').insert(data.teams));
  if (data.players?.length) await must(supabase.from('players').insert(data.players));
  if (data.contacts?.length) await must(supabase.from('player_contacts').insert(data.contacts));
  if (data.bids?.length) await must(supabase.from('bids').insert(data.bids.map(({ id, ...b }) => b)));
  const { id, ...s } = data.settings || {};
  await setSettings(s);
  await log('restore', 'Restored backup from ' + (data.exported_at || 'file'), null);
}

export async function resetAuction(d) {
  await saveBackup('Before auction reset');
  await must(supabase.from('players').update({ status: 'pool', team_id: null, price: null, sold_round: null, sold_at: null }).in('status', ['live', 'sold', 'unsold']));
  await must(supabase.from('bids').delete().gte('id', 0));
  await must(supabase.from('events').delete().gte('id', 0));
  await setSettings({ round: 'women', current_player_id: null, current_bid: null, leading_team_id: null });
  await log('reset', 'Auction reset (players and captains kept)', null);
}

export async function clearAll() {
  await saveBackup('Before clearing all data');
  await must(supabase.from('bids').delete().gte('id', 0));
  await must(supabase.from('events').delete().gte('id', 0));
  await must(supabase.from('players').delete().not('id', 'is', null));
  await must(supabase.from('teams').update({ captain_id: null }).not('id', 'is', null));
  await setSettings({ round: 'women', current_player_id: null, current_bid: null, leading_team_id: null });
  await log('clear', 'All players and auction data cleared', null);
}
