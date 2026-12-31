// Sound, height and colours: one lot of choices for the headset, the same in every sport. Each sport draws rows() in its own style.
import { PARTS, STEPS, level, setLevel } from './mixer.js';
import { TURN, turnWith, setTurnWith } from './stick.js';
import { skip } from './music.js';
const KEY = 'sportsComfort', C = { colour: 'normal' }, EYES = 1.62; // where everybody's eyes are
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s.colour === 'clear') C.colour = 'clear'; } catch { /* private window */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(C)); } catch { /* private window */ } };
export const clearColours = () => C.colour === 'clear';
// Two colours that mean different things: the usual one, and one that people who mix up red and green can tell apart.
export const hue = (usual, clear) => C.colour === 'clear' ? clear : usual;

// ---------- how high you are ----------
// Everybody plays from the same height: tall or short, standing or sitting, and whatever the headset thinks the floor is. There is nothing to set.
// The floor is moved, not you, so your head, your hands and what you hold all go up together, and no game has to know. You can still duck and reach.
let xr = null, base = null, lift = 0, was = 0, t = -1, lo = 0, hi = 0, still = 0;
export const measure = () => { t = still = 0; lo = 9; hi = -9; };
export function seat(renderer) {
  xr = renderer.xr; xr.addEventListener('sessionstart', () => { base = xr.getReferenceSpace(); lift = was = 0; measure();
    base?.addEventListener?.('reset', measure); // they held the Meta button
    xr.getSession()?.addEventListener('visibilitychange', e => { if (e.session?.visibilityState === 'visible') measure(); }); }); // it was off, so this may be somebody else
  xr.addEventListener('sessionend', () => { base = null; lift = 0; });
}
// Every frame. eyes: how high the camera says your eyes are. It waits for you to hold still. True on the frame the height changes.
export function rise(eyes, dt) {
  if (!base) return false; const real = eyes - lift; t += dt; lo = Math.min(lo, real); hi = Math.max(hi, real); still += dt; if (hi - lo > 0.04) { lo = hi = real; still = 0; }
  const first = t < 1e6; if (first ? still < 0.5 && t < 4 : still < 0.8 || real < was + 0.2) return false; // later on, only somebody who has stood up counts: a crouch is part of the game
  t = 1e6; was = real; const own = xr.getEnvironmentBlendMode?.() === 'alpha-blend' && (!globalThis.shedOne?.app || globalThis.shedOne.see?.()) && real > 1.35 && real < 1.95, /* in your own room the real floor is the floor, unless you are sitting or it is plainly wrong */ v = own ? 0 : Math.round(Math.min(1.7, Math.max(-0.6, EYES - real)) * 100) / 100; if (v === lift) return false;
  lift = v; xr.setReferenceSpace(v ? base.getOffsetReferenceSpace(new XRRigidTransform({ x: 0, y: -v, z: 0 })) : base); return true;
}

// [name, choices, the one now (null: just buttons), what to do]
export const rows = () => [
  ...PARTS.map(([k, n]) => [n, STEPS, STEPS.reduce((a, [v]) => Math.abs(v - level(k)) < Math.abs(a - level(k)) ? v : a, 0), v => setLevel(k, v)]),
  ['Music plays', [['menu', 'In the menus'], ['play', 'All the time'], ['next', 'Next tune']], level('play') ? 'play' : 'menu', v => { if (v === 'next') skip(); else setLevel('play', v === 'play'); }],
  ['Colours', [['normal', 'Normal'], ['clear', 'Easier to tell apart']], C.colour, v => { C.colour = v; save(); }],
  ['Turn with stick', Object.entries(TURN), turnWith(), v => setTurnWith(v)],
];
export const NOTE = ['Everybody plays from the same height, standing or sitting.', 'The easier colours are for people who mix up red and green.'];
