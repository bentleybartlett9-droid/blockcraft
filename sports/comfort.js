// Sound, sitting down, height and colours: one lot of choices for the headset, the same in every sport. Each sport draws rows() in its own style.
import { PARTS, STEPS, level, setLevel } from './mixer.js';
import { TURN, turnWith, setTurnWith } from './stick.js';
import { skip } from './music.js';
const KEY = 'sportsComfort', C = { sit: false, tall: 0, colour: 'normal' }, EYES = 1.62; // where your eyes are when you stand
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); C.sit = s.sit === true; if (Math.abs(s.tall) <= 0.4) C.tall = s.tall; if (s.colour === 'clear') C.colour = 'clear'; } catch { /* private window */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(C)); } catch { /* private window */ } };
export const clearColours = () => C.colour === 'clear', sitting = () => C.sit;
// Two colours that mean different things: the usual one, and one that people who mix up red and green can tell apart.
export const hue = (usual, clear) => C.colour === 'clear' ? clear : usual;

// ---------- how high you are ----------
// The floor is moved, not you, so your head, your hands and what you hold all go up together, and no game has to know.
let xr = null, base = null, lift = 0, up = 0, t = 0;
export function seat(renderer) { xr = renderer.xr; xr.addEventListener('sessionstart', () => { base = xr.getReferenceSpace(); lift = up = t = 0; }); xr.addEventListener('sessionend', () => { base = null; lift = up = 0; }); }
const settle = () => { const v = Math.round((C.sit ? up : 0) * 100 + C.tall * 100) / 100; if (!base || v === lift) return; lift = v; xr.setReferenceSpace(v ? base.getOffsetReferenceSpace(new XRRigidTransform({ x: 0, y: -v, z: 0 })) : base); };
// Every frame. eyes: how high the camera says your eyes are. Sitting down is measured once you are in and still, and again when you ask.
export function rise(eyes, dt) { if (!base) return; if (t >= 0) { t += dt; if (t > 0.9 && eyes > 0.3) { up = Math.min(0.95, Math.max(0, EYES - (eyes - lift))); t = -1; } } settle(); }
export const measure = () => { t = 0.5; };

// [name, choices, the one now (null: just buttons), what to do]
export const rows = () => [
  ...PARTS.map(([k, n]) => [n, STEPS, STEPS.reduce((a, [v]) => Math.abs(v - level(k)) < Math.abs(a - level(k)) ? v : a, 0), v => setLevel(k, v)]),
  ['Music plays', [['menu', 'In the menus'], ['play', 'All the time'], ['next', 'Next tune']], level('play') ? 'play' : 'menu', v => { if (v === 'next') skip(); else setLevel('play', v === 'play'); }],
  ['How you play', [['stand', 'Standing up'], ['sit', 'Sitting down']], C.sit ? 'sit' : 'stand', v => { C.sit = v === 'sit'; if (C.sit) measure(); save(); }],
  ['Your height', [[-1, 'Lower'], [0, C.tall ? `${C.tall > 0 ? '+' : '-'}${Math.round(Math.abs(C.tall) * 100)} cm, reset` : 'Normal'], [1, 'Higher']], null, v => { C.tall = v ? Math.round(Math.min(0.4, Math.max(-0.4, C.tall + v * 0.05)) * 100) / 100 : 0; if (!v) measure(); save(); }],
  ['Colours', [['normal', 'Normal'], ['clear', 'Easier to tell apart']], C.colour, v => { C.colour = v; save(); }],
  ['Turn with stick', Object.entries(TURN), turnWith(), v => setTurnWith(v)],
];
export const NOTE = ['The same in every sport. Sitting down lifts you to standing height.', 'The easier colours are for people who mix up red and green.'];
