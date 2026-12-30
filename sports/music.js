// The music in the menus: real people playing real guitars (music/CREDITS.md). It fades away when a game is on, and it carries on where it was when you go from the main menu into a sport.
import { level } from './mixer.js';
const TUNES = ['porch', 'band', 'paddock', 'cicadas', 'morning'], KEY = 'sportsTune', GAP = 2500;
let ctx, tap, el, at = null, wait = 0, want = false, seen = 0, busy = false, stopping = 0;
const url = n => new URL(`./music/${n}.ogg`, import.meta.url).href, keep = () => { try { if (at) sessionStorage.setItem(KEY, JSON.stringify({ i: at.i, t: el?.currentTime || 0 })); } catch { /* private window */ } };
export function band(c, to) { ctx = c; tap = c.createGain(); tap.gain.value = 0; tap.connect(to); el = new Audio(); el.preload = 'auto'; c.createMediaElementSource(el).connect(tap); el.onended = () => { wait = performance.now() + GAP; put((at.i + 1) % TUNES.length, 0); }; el.onerror = () => { if (el.src) { wait = performance.now() + 20000; busy = false; } }; addEventListener('pagehide', keep); setInterval(look, 250); }
// Fetched whole, so that it plays with no internet from the copy saved on the headset.
async function put(i, t) { busy = true; at = { i }; try { const b = await (await fetch(url(TUNES[i]))).blob(), old = el.src; el.src = URL.createObjectURL(b); if (old) URL.revokeObjectURL(old); if (t) el.currentTime = t; } catch { wait = performance.now() + 20000; at = null; } busy = false; }
// Every frame: is a menu open? No frames at all means the headset is off, or they are looking at something else.
export const mood = open => { want = open || level('play'); seen = performance.now(); };
function look() {
  const now = performance.now(), on = want && now - seen < 1500 && level('music') > 0 && level('all') > 0 && ctx.state === 'running'; if (busy) return;
  if (on) { stopping = 0; if (now < wait) return; if (!at) { let w = {}; try { w = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { /* private window */ } put(TUNES[w.i] ? w.i : 0, w.t > 0 ? w.t : 0); return; } if (el.paused && el.src) el.play().then(() => tap.gain.setTargetAtTime(1, ctx.currentTime, 0.5)).catch(() => { wait = now + 1000; }); else tap.gain.setTargetAtTime(1, ctx.currentTime, 0.5); }
  else if (el.src && !el.paused) { if (!stopping) { stopping = now + 1600; tap.gain.setTargetAtTime(0, ctx.currentTime, 0.4); } else if (now > stopping) { el.pause(); keep(); } }
}
export const skip = () => { if (!ctx || busy || !at) return; wait = 0; put((at.i + 1) % TUNES.length, 0); };
export const nowPlaying = () => at && !el.paused ? TUNES[at.i] : null;
