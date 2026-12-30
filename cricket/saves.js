// Saves live in this browser. Everyone who plays on it can have their own: settings, career, best scores and unfinished matches.
// The first person keeps the plain key, so a save from before there were several is simply theirs.
const KEY = 'middleStump2', LIST = 'middleStumpUsers';
export const MAX_USERS = 6;
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }; // false in some private windows
const keyOf = id => id ? `${KEY}:${id}` : KEY;
const who = read(LIST), all = Array.isArray(who?.list) && who.list.length ? who : { now: '', list: [{ id: '', name: '' }] };
if (!all.list.some(u => u.id === all.now)) all.now = all.list[0].id;
export const users = () => all.list.map((u, i) => ({ ...u, name: u.name || `Player ${i + 1}`, on: u.id === all.now }));
export const load = (id = all.now) => { const d = read(keyOf(id)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; };
export function store(S) { // the person playing now
  const u = all.list.find(q => q.id === all.now); if (u.name !== (S.name || '')) { u.name = S.name || ''; write(LIST, all); }
  return write(keyOf(all.now), S);
}
export function pickUser(id) { if (!all.list.some(u => u.id === id)) return false; all.now = id; write(LIST, all); return true; }
export function addUser(name) {
  if (all.list.length >= MAX_USERS) return null; let id; do id = Math.random().toString(36).slice(2, 8); while (!id || all.list.some(u => u.id === id));
  all.list.push({ id, name }); write(keyOf(id), { name }); write(LIST, all); return id;
}
export function dropUser(id) { // never the last one, and never the one playing
  if (all.list.length < 2 || id === all.now) return false; all.list = all.list.filter(u => u.id !== id); write(LIST, all); try { for (const k of [keyOf(id), ...['headPin', 'baseline-vr', 'full-count-vr', 'tabletennis1', 'darts1', 'bowls1', 'hub1', 'sportsPlayer', 'sportsAwards'].map(q => `${q}:${id}`)]) localStorage.removeItem(k); } catch { /* nothing to remove */ } return true;
}
// Ask the browser not to clear the saves when it runs short of space.
export const keepSafe = () => { try { navigator.storage?.persist?.().catch(() => {}); } catch { /* not offered */ } };
