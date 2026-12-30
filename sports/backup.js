// A copy of everybody's saves: careers, records, names, settings. As a file, as a spare kept here each day, or straight to another headset with a code.
import { openLink } from '../cricket/net.js';
const OURS = /^(middleStump|headPin|baseline-vr|full-count-vr|tabletennis1|darts1|bowls1|hub1|sports[A-Z])/, SKIP = /^sportsTune$/, BIG = 4.8e6, DAYS = 5;
const mine = () => Object.keys(localStorage).filter(k => OURS.test(k) && !SKIP.test(k));
export function collect() { const keys = {}; for (const k of mine()) keys[k] = localStorage.getItem(k); return { game: 'shed-saves', v: 1, when: Date.now(), keys }; }
// Is this really one of ours, and what is in it? Gives back { data, when, names } or throws, saying why in plain words.
export function look(data) {
  if (typeof data === 'string') try { data = JSON.parse(data); } catch { throw Error('That file is not a copy of your saves.'); }
  if (data?.game !== 'shed-saves' || !data.keys || typeof data.keys !== 'object' || Array.isArray(data.keys)) throw Error('That file is not a copy of your saves.'); if (data.v !== 1) throw Error('That copy is from a newer version of the game.');
  const keys = {}; let size = 0; for (const [k, v] of Object.entries(data.keys)) { if (!OURS.test(k) || SKIP.test(k) || typeof v !== 'string') continue; keys[k] = v; size += k.length + v.length; } if (!Object.keys(keys).length) throw Error('There are no saves in that copy.'); if (size > BIG) throw Error('That copy is too big to load.');
  for (const [k, v] of Object.entries(keys)) if (/^(middleStump|headPin|baseline|full|table|darts|bowls|hub)/.test(k)) try { JSON.parse(v); } catch { throw Error('That copy is damaged.'); }
  let names = []; try { names = (JSON.parse(keys.middleStumpUsers || 'null')?.list || []).map((u, i) => String(u.name || `Player ${i + 1}`).slice(0, 16)); } catch { /* one person */ } return { data: { game: 'shed-saves', v: 1, when: +data.when || 0, keys }, when: +data.when || 0, names: names.length ? names : ['Player 1'] };
}
// Puts a copy in place of what is here now. What was here is kept as a spare first, and put back if anything goes wrong.
export async function restore(data) { const was = collect(), wipe = () => { for (const k of mine()) localStorage.removeItem(k); }, put = d => { for (const [k, v] of Object.entries(d.keys)) localStorage.setItem(k, v); }; if (Object.keys(was.keys).length) await spare(was, 'Before you loaded a copy'); try { wipe(); put(data); } catch { wipe(); put(was); throw Error('There was no room for it. Nothing has changed.'); } }
const day = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function download() { const d = collect(), a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' })); a.href = u; a.download = `shed-sports-saves-${day(new Date())}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return a.download; }
export const pickFile = () => new Promise((ok, no) => { const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' }); i.onchange = async () => { const f = i.files[0]; if (!f) return; if (f.size > BIG * 1.5) { no(Error('That file is too big to be a copy of your saves.')); return; } try { ok(look(await f.text())); } catch (e) { no(e); } }; i.click(); });

// ---------- a spare each day, kept in another part of the browser ----------
let db; const open = () => db ??= new Promise((ok, no) => { const r = indexedDB.open('shed-spares', 1); r.onupgradeneeded = () => r.result.createObjectStore('s', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ask = async (mode, f) => { const s = (await open()).transaction('s', mode).objectStore('s'), r = f(s); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export const spares = async () => { try { return (await ask('readonly', s => s.getAll())).sort((a, b) => b.data.when - a.data.when); } catch { return []; } };
async function spare(data, why) { try { await ask('readwrite', s => s.put({ id: why ? 'before' : day(new Date(data.when)), why, data })); const old = (await spares()).filter(q => !q.why).slice(DAYS); for (const q of old) await ask('readwrite', s => s.delete(q.id)); } catch { /* not offered here */ } }
export async function daily() { const d = collect(); if (!d.keys.middleStump2 && Object.keys(d.keys).length < 3) return; const l = (await spares()).filter(q => !q.why); if (l[0]?.id !== day(new Date())) await spare(d); }

// ---------- straight to another headset ----------
const PRE = 'saves-', six = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
// on(state, more): 'wait' with the code, 'sent', or 'no' with why. The code works once, for ten minutes. Returns stop().
export function send(on) {
  const code = six(); let over = false, link; const end = (s, m) => { if (over) return; over = true; clearTimeout(t); setTimeout(() => link.close(), 1500); on(s, m); }, t = setTimeout(() => end('no', 'That code has run out. Make a new one.'), 600000);
  link = openLink(true, PRE + code, { wait: () => { if (!over) on('wait', code); }, open: () => link.send({ k: 'saves', data: collect() }), message: m => { if (m.k === 'got') end('sent'); }, closed: why => end('no', why === 'left' ? 'They left before it got there. Try again.' : why) }); return () => { over = true; clearTimeout(t); link.close(); };
}
// on('got', what look() says) or on('no', why)
export function fetchFrom(code, on) { let over = false, link; const end = (s, m) => { if (over) return; over = true; setTimeout(() => link.close(), 800); on(s, m); }; link = openLink(false, PRE + code, { open: () => {}, message: m => { if (m.k !== 'saves') return; try { const q = look(m.data); link.send({ k: 'got' }); end('got', q); } catch (e) { end('no', e.message); } }, closed: why => end('no', why === 'left' ? 'The other headset left. Try again.' : why) }); return () => { over = true; link.close(); }; }
export const ago = when => { if (!when) return 'an unknown day'; const d = new Date(when); return `${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`; };
