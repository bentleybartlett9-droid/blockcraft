// A dartboard: how big it is, what every spot on it is worth, and how a dart gets there. No graphics in here, so node can test it.
// x is to the right and y is up, in metres from the middle of the bull, as the thrower sees it.
export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], RAD = { bull: 0.00635, outer: 0.0159, t0: 0.099, t1: 0.107, d0: 0.162, d1: 0.17, edge: 0.2255, wall: 0.3 };
export const BULL = 1.73, LINE = 2.37, SLICE = Math.PI / 10; // the middle is 1.73 m up, and you stand 2.37 m back
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), G = 9.81;
// What a dart at x, y scores. n: the number, 25 for the bull, 0 for nothing. m: 1, 2 or 3 times.
export function scoreAt(x, y) { const r = Math.hypot(x, y); if (r <= RAD.bull) return { n: 25, m: 2 }; if (r <= RAD.outer) return { n: 25, m: 1 }; if (r > RAD.d1) return { n: 0, m: 0 }; const k = ((Math.round(Math.atan2(x, y) / SLICE) % 20) + 20) % 20; return { n: ORDER[k], m: r > RAD.d0 ? 2 : r > RAD.t0 && r <= RAD.t1 ? 3 : 1 }; }
// How far it is from the nearest wire.
export function wireAt(x, y) { const r = Math.hypot(x, y), rings = [RAD.bull, RAD.outer, RAD.t0, RAD.t1, RAD.d0, RAD.d1].map(q => Math.abs(q - r)), a = Math.atan2(x, y) / SLICE - 0.5; return Math.min(...rings, r > RAD.outer && r < RAD.d1 ? Math.abs(a - Math.round(a)) * SLICE * r : 1); }
// Where to throw for a bed: the middle of it. A single is the big part, outside the treble.
export function spotOf(n, m = 1) { if (n === 25) return m === 2 ? [0, 0] : [0, 0.011]; const a = ORDER.indexOf(n) * SLICE, r = m === 3 ? (RAD.t0 + RAD.t1) / 2 : m === 2 ? (RAD.d0 + RAD.d1) / 2 : 0.134; return [Math.sin(a) * r, Math.cos(a) * r]; }
export const worth = h => h.n * h.m, label = h => !h.n ? 'Miss' : h.n === 25 ? (h.m === 2 ? 'Bull' : '25') : `${['', '', 'D', 'T'][h.m]}${h.n}`, words = h => !h.n ? 'Miss' : h.n === 25 ? (h.m === 2 ? 'Bullseye' : 'Outer bull') : `${['', '', 'Double ', 'Treble '][h.m]}${h.n}`;

// ---------- throwing ----------
// help: how much of the way a throw is brought back to where you were pointing. wild: the furthest off a throw can count as. ring: how much the aim wanders on a screen.
export const LEVELS = { easy: { name: 'Lots', help: 0.87, wild: 0.42, ring: 0.02 }, club: { name: 'Some', help: 0.74, wild: 0.5, ring: 0.033 }, pro: { name: 'A little', help: 0.52, wild: 0.6, ring: 0.048 }, legend: { name: 'Hardly any', help: 0.3, wild: 0.8, ring: 0.06 }, real: { name: 'None', help: 0, wild: 9, ring: 0.07 } };
// H: where the hand has been, oldest first: [{ t, x, y, z }]. The board is at z = -LINE and you throw towards -z.
export function swing(H) { // the quickest bit of the last eighth of a second, and what the hand was doing then
  const L = H.filter(q => q.t >= H.at(-1).t - 0.16); if (L.length < 4) return null; let best = null; for (let i = 2; i < L.length; i++) { const a = L[i - 2], b = L[i], T = b.t - a.t; if (T <= 0) continue; const v = { x: (b.x - a.x) / T, y: (b.y - a.y) / T, z: (b.z - a.z) / T }; if (!best || v.z < best.z) best = { ...v, i }; }
  if (!best) return null; const a = L.at(-4), b = L.at(-1), T = b.t - a.t || 1; return { x: best.x, y: best.y, z: best.z, last: { x: (b.x - a.x) / T, y: (b.y - a.y) / T, z: (b.z - a.z) / T } }; }
// A throw from the hand. from: where the dart is. aim: { x, y } where you were pointing, or null. drift: { x, y } how your throws usually miss, which is learnt and taken off.
// Returns null if it was not really a throw, or { x, y: where it hits, T: how long it takes, v: how fast, drift }.
export function thrown(H, from, aim, level = 'club', drift = { x: 0, y: 0 }, miss = 1) { // miss: how much of what is left of the mistake counts. Training brings it down
  const L = LEVELS[level] || LEVELS.club, s = swing(H); if (!s || -s.z < 0.75 || Math.hypot(s.x, s.y, s.z) < 0.9) return null; const D = from.z + LINE; if (D < 0.3) return null;
  if (!L.help) { const v = s.last.z < -0.6 ? s.last : s, k = 2.15, vz = Math.max(4, -v.z * k), T = D / vz; return { x: from.x + v.x * k * T, y: from.y - BULL + v.y * k * T - G * T * T / 2, T, v: Math.hypot(v.x, v.y, v.z) * k, drift }; }
  const to = aim || { x: 0, y: 0 }, f = -s.z, hit = { x: from.x + clamp(s.x / f, -1, 1) * D, y: from.y - BULL + clamp(s.y / f, -1, 1) * D }, e = { x: clamp(hit.x - to.x, -1.2, 1.2), y: clamp(hit.y - to.y, -1.2, 1.2) }, learn = 0.16, d = { x: clamp(drift.x + (e.x - drift.x) * learn, -0.9, 0.9), y: clamp(drift.y + (e.y - drift.y) * learn, -0.9, 0.9) };
  const ex = e.x - drift.x, ey = e.y - drift.y, r = Math.hypot(ex, ey) || 1, q = L.wild * Math.tanh(r / L.wild) / r * (1 - L.help) * miss, v = clamp(5.5 + Math.hypot(s.x, s.y, s.z) * 1.5, 7.5, 14); return { x: to.x + ex * q, y: to.y + ey * q, T: D / v, v, drift: d };
}
// The curve it flies along: k from 0 to 1. a, b: from and to.
export const along = (a, b, T, k) => { const t = k * T, vy = (b.y - a.y) / T + G * T / 2; return { x: a.x + (b.x - a.x) * k, y: a.y + vy * t - G * t * t / 2, z: a.z + (b.z - a.z) * k, dx: (b.x - a.x) / T, dy: vy - G * t, dz: (b.z - a.z) / T }; };
export const bell = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * Math.random()); };
