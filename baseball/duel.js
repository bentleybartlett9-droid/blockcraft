// You on the mound against their batter. No graphics in here, so node can test it.
import { ZONE, PITCHES, ball } from './physics.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ARMS = ['fast', 'change', 'curve', 'slider', 'split', 'knuckle']; // what you can throw
// Who comes up, one after the other. free: how much they swing. eye: how well they leave a bad one. hard: how well they hit it.
export const HITTERS = [{ n: 'Contact hitter', free: 0.04, eye: 0.06, hit: 0.09, hard: -0.12 }, { n: 'Patient', free: -0.14, eye: 0.2, hit: 0.02, hard: 0 }, { n: 'Swings at anything', free: 0.2, eye: -0.24, hit: -0.02, hard: 0.05 }, { n: 'Slugger', free: 0.06, eye: -0.04, hit: -0.09, hard: 0.24 }, { n: 'All-rounder', free: 0, eye: 0, hit: 0, hard: 0 }];
export const hitter = i => ({ ...HITTERS[[4, 0, 3, 3, 2, 1, 4, 2, 0][i % 9]], left: [1, 4, 6].includes(i % 9), no: [7, 12, 24, 33, 5, 18, 9, 41, 2][i % 9] });
// How far off your target it goes, by how much help you get, in metres. aim: 0 a perfect release to 1 a poor one.
export const WILD = { easy: 0.1, club: 0.15, pro: 0.2, legend: 0.25, real: 0.32 };
export const stray = (level, aim, R = Math.random) => { const w = (WILD[level] ?? 0.15) * (0.18 + 1.5 * aim), a = R() * Math.PI * 2, r = Math.sqrt(R()) * w; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; };
// A throw from the hand. H: where the hand has been, oldest first, { x, y, z, t }. You throw towards +z. to: where you were looking. drift: how your throws usually miss, which is learnt and taken off.
// Returns null if it was not really a throw, or { x, y, v, drift }. v is for a fastball.
export function thrown(H, from, to, level = 'club', drift = { x: 0, y: 0 }) {
  const L = H.filter(q => q.t >= H.at(-1).t - 0.17); if (L.length < 4) return null; let s = null; for (let i = 2; i < L.length; i++) { const a = L[i - 2], b = L[i], T = b.t - a.t; if (T <= 0) continue; const v = { x: (b.x - a.x) / T, y: (b.y - a.y) / T, z: (b.z - a.z) / T }; if (!s || Math.hypot(v.x, v.y, v.z) * (v.z > 0 ? 1 : 0.2) > Math.hypot(s.x, s.y, s.z) * (s.z > 0 ? 1 : 0.2)) s = v; }
  const speed = s ? Math.hypot(s.x, s.y, s.z) : 0; if (!s || s.z < 1 || speed < 2.2) return null; const D = -from.z, e = { x: clamp(Math.atan2(s.x, s.z) - Math.atan2(to.x - from.x, D), -0.9, 0.9), y: clamp(Math.atan2(s.y, Math.hypot(s.x, s.z)), -0.9, 0.9) }, learn = 0.2, d = { x: clamp(drift.x + (e.x - drift.x) * learn, -0.6, 0.6), y: clamp(drift.y + (e.y - drift.y) * learn, -0.8, 0.8) };
  const w = (WILD[level] ?? 0.15) * 3.2, off = q => w * Math.tanh(q * 1.5); return { x: to.x + off(e.x - drift.x), y: to.y + off(e.y - drift.y), v: clamp(14 + speed * 2.3, 19, 44), drift: d };
}
// What the batter does with it. c: { id, x, y: where it crosses, v: how fast }. o: { rate: how good their team is, 0 to 1, who: from hitter(), balls, strikes, last: the pitches before, [{ id, v }] }.
// Returns { swing, miss: 'early' | 'late' | 'over' | 'under' | '', ball: how it leaves the bat, q: how well it was hit }.
export function duel(c, o, R = Math.random) {
  const { rate = 0.4, who = HITTERS[4], balls = 0, strikes = 0, last = [] } = o, was = last.at(-1), w = PITCHES[c.id].w, bend = clamp((Math.abs(w[1]) + Math.max(0, w[0])) / 300, 0, 1) + (c.id === 'knuckle' ? 0.6 : 0), ox = Math.abs(c.x) - ZONE.x, oy = Math.max(ZONE.lo - c.y, c.y - ZONE.hi), out = Math.max(0, ox, oy), inside = out <= 0, good = 0.35 + 0.6 * rate;
  const same = last.length > 1 && last.slice(-2).every(q => q.id === c.id) ? 1 : 0, fooled = was ? clamp((Math.abs(was.v - c.v) - 2) / 11, 0, 1) * (1 - 0.35 * rate) : 0;
  let go = inside ? 0.66 + 0.14 * good + (strikes === 2 ? 0.17 : 0) - (balls === 3 && strikes < 2 ? 0.22 : 0) : (0.4 - 0.2 * good + 0.2 * bend + (strikes === 2 ? 0.15 : 0)) * Math.exp(-out / 0.2) - who.eye * 0.5; go += who.free * (inside ? 0.5 : 1); if (R() > clamp(go, 0.01, 0.97)) return { swing: false };
  const edge = clamp(Math.max(Math.abs(c.x) / ZONE.x, Math.abs(c.y - 0.81) / 0.31), 0, 1.6); let touch = 0.93 - clamp((c.v - 22) / 21, 0, 1) * (0.4 - 0.27 * rate) - 0.14 * bend * (1 - 0.4 * rate) - 0.27 * fooled - 0.12 * edge * edge - out * 1.3 + 0.07 * same + who.hit + 0.42 * Math.min(0, rate - 0.4) + 0.08 * Math.max(0, rate - 0.4);
  if (R() > clamp(touch, 0.06, 0.95)) return { swing: true, miss: was && fooled > 0.2 ? (was.v > c.v ? 'early' : 'late') : c.v > 34 && R() < 0.6 ? 'late' : c.y < 0.72 ? 'over' : 'under' };
  const bell = () => (R() + R() + R() - 1.5) / 1.5, q = clamp(0.44 + 0.27 * rate + who.hard - 0.34 * edge * edge - 0.24 * fooled - 0.1 * bend + 0.12 * same + bell() * 0.42, 0, 1), late = bell() + (fooled ? (was.v > c.v ? -0.45 : 0.35) * fooled : 0) + clamp((c.v - 34) / 30, -0.2, 0.3), pull = who.left ? 1 : -1;
  let yaw = late * -0.62 * pull + pull * 0.1; if (R() < 0.3 + 0.25 * (1 - q)) yaw = (R() < 0.5 ? -1 : 1) * (0.85 + R() * 0.45); /* foul */ const el = clamp(0.2 + bell() * 0.62 + (c.y - 0.8) * 0.5 + who.hard * 0.3, -0.45, 1.25), ev = 16 + 29 * q + 4 * rate, k = Math.cos(el);
  return { swing: true, miss: '', q, ball: Object.assign(ball([c.x, c.y, -0.12], [Math.sin(yaw) * k * ev, Math.sin(el) * ev, -Math.cos(yaw) * k * ev], [150 * Math.cos(yaw), -60 * yaw, 150 * Math.sin(yaw)]), { fly: 1 }) };
}
