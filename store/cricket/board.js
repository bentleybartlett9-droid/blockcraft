// The world leaderboards: a small public database that only ever holds a name and a score. Its rules are in board.rules.json.
// Each player has a number, which everyone can see, and a key, which never leaves this browser except to prove a score is theirs.
export const WORLD = ''; // the database's address, https://....firebasedatabase.app. Empty: there is no world board yet.
export const worldOn = () => !!WORLD;
const random = n => { const a = crypto.getRandomValues(new Uint8Array(n)); return Array.from(a, b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''); };
export const newCard = () => ({ id: random(16), key: random(32), on: false, sent: {}, day: 0 }); // on: they said yes to the world seeing their name
const NOW = { '.sv': 'timestamp' }, SIZE = 50, seen = new Map();
async function ask(path, o = {}, query = '') {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000);
  try { const r = await fetch(`${WORLD}/${path}.json${query}`, { ...o, signal: stop.signal }); if (!r.ok) throw Object.assign(new Error(r.status === 401 || r.status === 403 ? 'refused' : 'busy'), { status: r.status }); return await r.json(); } finally { clearTimeout(t); }
}
const tidy = (n, cap) => String(n ?? '').replace(/[^\p{L}\p{N} .'\-]/gu, '').trim().slice(0, 16) || 'Player';
// The best scores on a board, best first. `cap` is the most anybody could really have: anything over it was made up, and is left out.
export async function topOf(board, cap = Infinity, fresh = false) {
  const was = seen.get(board); if (was && !fresh && performance.now() - was.at < 45000) return was.list;
  const d = await ask(board, {}, `?orderBy=${encodeURIComponent('"s"')}&limitToLast=${SIZE}`), list = Object.entries(d || {}).filter(([, v]) => v && Number.isFinite(v.s) && v.s <= cap).map(([id, v]) => ({ id, n: tidy(v.n), s: v.s, t: +v.t || 0 })).sort((a, b) => b.s - a.s || a.t - b.t); // level scores: whoever got there first
  seen.set(board, { at: performance.now(), list }); return list;
}
export const mineOn = async (board, id) => (await ask(`${board}/${id}`))?.s;
const signed = (card, more) => ask('', { method: 'PATCH', body: JSON.stringify({ [`keys/${card.id}`]: { k: card.key, t: NOW }, ...more }) }).finally(() => seen.clear());
// Everything of theirs that beats what the board already has. scores: { board: score }, day: { d, s } for today's Daily 12.
let busy = false;
export async function send(card, name, scores, day) {
  if (!WORLD || !card?.on || busy) return false; const n = tidy(name), todo = Object.entries(scores).filter(([b, s]) => s > 0 && (s > (card.sent[b]?.s || 0) || n !== card.sent[b]?.n)), today = day && card.day !== day.d; if (!todo.length && !today) return false;
  busy = true; try {
    const more = Object.fromEntries(todo.map(([b, s]) => [`best/${b}/${card.id}`, { n, s, t: NOW }])); if (today) more[`days/${day.d}/${card.id}`] = { n, s: day.s, d: day.d, t: NOW };
    try { await signed(card, more); } catch (e) { if (e.message !== 'refused' || !today) throw e; card.day = day.d; delete more[`days/${day.d}/${card.id}`]; if (todo.length) await signed(card, more); } // that day is already in, or over
    for (const [b, s] of todo) card.sent[b] = { s, n }; if (today) card.day = day.d; return true;
  } finally { busy = false; }
}
// Changed their mind: take every one of their scores off.
export async function forget(card, day) {
  const gone = Object.fromEntries(Object.keys(card.sent).map(b => [`best/${b}/${card.id}`, null])); if (card.day && day - card.day < 2) gone[`days/${card.day}/${card.id}`] = null; if (WORLD && Object.keys(gone).length) await signed(card, gone); card.sent = {}; card.on = false;
}
