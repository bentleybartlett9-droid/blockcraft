// The commentary box: two voices, recorded (see tools/commentary.py), so it works on headsets whose browser cannot speak.
// calls.json says what each clip says and where it sits in calls.bin. Each clip is opened only when it is about to be heard, to keep memory small.
import { booth } from './audio.js';
let index = null, bytes = null, asked = null; const bags = {}, queue = []; let live = null, seq = 0, quiet = 0;
export const ready = () => !!(index && bytes);
export function load() { return asked ??= (async () => { const at = n => new URL(`sounds/${n}`, import.meta.url), get = async n => { const r = await fetch(at(n)); if (!r.ok) throw new Error(`${n}: ${r.status}`); return r; }; index = await (await get('calls.json')).json(); bytes = await (await get('calls.bin')).arrayBuffer(); })().catch(e => { asked = null; console.warn('No commentary:', e.message); }); }
// One line of a kind, going through all of them before any comes round again.
export function pick(kind) { const all = index?.[kind]; if (!all) return null; let b = bags[kind]; if (!b?.length) { b = bags[kind] = all.map((_, i) => i); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (all.length > 1 && b.at(-1) === bags[`${kind}!`]) b.reverse(); } const i = b.pop(); bags[`${kind}!`] = i; return all[i]; }
export const has = kind => !!index?.[kind];
const text = L => L.map(l => l[2]).join(' ').replace(/(^|[.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase());
// Say something. kinds: one after the other as one sentence. rank: 3 cuts in on anything lower, 0 is only said if nobody is talking. gap: a breath before it.
export function call(kinds, { rank = 1, gap = 0, on = true, after = false } = {}) {
  const lines = kinds.filter(Boolean).map(pick).filter(Boolean); if (!lines.length) return ''; const words = text(lines); if (!on || !ready()) return words;
  const busy = live || queue.length; if (busy && rank === 0) return ''; if (busy && !after) { if (rank < (live?.rank ?? 0)) return words; hush(0.12); }
  lines.forEach((l, i) => queue.push({ l, rank, gap: i ? 0.14 : gap, id: ++seq, buf: open(l) })); if (queue.length > 7) queue.length = 7; next(); return words;
}
const open = l => booth.open(bytes.slice(l[0], l[0] + l[1])).catch(() => null);
async function next() {
  if (live || !queue.length) return; const q = queue.shift(), me = live = { rank: q.rank, id: q.id, stop: null }, buf = await q.buf; if (live !== me) return;
  const done = () => { if (live !== me) return; live = null; quiet = 0; if (queue.length) next(); else booth.live(false); }; if (!buf) { done(); return; }
  booth.live(true); me.stop = booth.say(buf, q.gap, done); if (!me.stop) done();
}
export function hush(fade = 0.2) { queue.length = 0; const was = live; live = null; was?.stop?.(fade); booth.live(false); }
export const talking = () => !!live || queue.length > 0;
export function tick(dt) { quiet = talking() ? 0 : quiet + dt; return quiet; } // how long since anyone spoke
