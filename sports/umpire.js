// The umpires and callers in tennis, baseball, table tennis, darts and lawn bowls: recorded lines (see tools/commentary.py), found by what the game shows.
// Anything without a recording falls back to the browser's own voice, where it has one.
import { booth, speak as browser } from '../cricket/audio.js';
let index = null, bytes = null, live = 0, stop = null;
export async function load(sport) { try { const at = x => new URL(`calls/${sport}.${x}`, import.meta.url), get = async x => { const r = await fetch(at(x)); if (!r.ok) throw new Error(`${x}: ${r.status}`); return r; }; const i = await (await get('json')).json(); bytes = await (await get('bin')).arrayBuffer(); index = i; } catch (e) { console.warn('No umpire:', e.message); } }
const key = t => t.toLowerCase().replace(/[^a-z0-9' ]/g, '').trim();
// "Out. 15, love" is two lines. "Game, Nico" has no recording of the name, so just the call is said.
export function lines(text, ix = index) { const out = []; for (const t of text.split(/[.!?]\s*/).filter(Boolean)) { let l = ix[key(t)]; if (!l) { const m = /^(Game, set and match|Game and set|Game and match|Game shot|Game|Advantage)\b/.exec(t); l = m && ix[key(m[1])]; } if (!l) l = /, you're up$/.test(t) ? ix["you're up"] : null; if (!l) return null; out.push(l[0]); } return out.length ? out : null; }
export function speak(text, on) {
  if (!on) return; const L = index && bytes && lines(text); if (!L) { browser(text, on); return; }
  const me = ++live; stop?.(0.06); stop = null; const bufs = L.map(l => booth.open(bytes.slice(l[0], l[0] + l[1])).catch(() => null));
  (async () => { for (let i = 0; i < bufs.length; i++) { const b = await bufs[i]; if (me !== live) return; if (!b) continue; booth.live(true); await new Promise(done => { stop = booth.say(b, i ? 0.08 : 0, done); if (!stop) done(); }); if (me !== live) return; } stop = null; booth.live(false); })();
}
