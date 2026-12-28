// What happens to a ball that has been hit: over the fence, caught, thrown out or a hit, and where the runners get to.
import { BASE, DT, step, fence, angle, fairAt, WALL } from './physics.js';
const D = BASE / Math.SQRT2; export const BASES = [{ x: 0, z: 0 }, { x: D, z: -D }, { x: 0, z: -2 * D }, { x: -D, z: -D }];
export const MEN = [ // where they stand and how fast they run
  { id: 'P', x: 0, z: -17.6, v: 5.4 }, { id: '1B', x: 19.5, z: -27, v: 6.2 }, { id: '2B', x: 10.5, z: -40, v: 6.6 }, { id: 'SS', x: -11, z: -40, v: 6.7 }, { id: '3B', x: -20.5, z: -26, v: 6.3 }, { id: 'LF', x: -45, z: -69, v: 7.2, out: true }, { id: 'CF', x: 0, z: -88, v: 7.6, out: true }, { id: 'RF', x: 45, z: -69, v: 7.2, out: true }, { id: 'C', x: 0, z: 1.5, v: 5.4 },
];
export const RUN = [0, 4.25, 8.2, 11.9, 15.4]; // seconds to get to each base, all the way round
const THROW = 33;
// b0: the ball as it left the bat. sharp: how good the fielders are, 0 to 1. Returns the whole story, with times.
export function plan(b0, sharp = 0.7, skip = -1, luck = Math.random()) { // skip: somebody who will not be fielding. luck: 0 to 1, whether a catch is held
  const b = { ...b0 }, pts = [{ t: 0, x: b.x, y: b.y, z: b.z, n: 0 }]; let n = 0, first = null, over = null, top = 0, fair = null, t = 0;
  for (let i = 1; t < 14; i++) { t += DT; const r0 = Math.hypot(b.x, b.z), w = step(b, DT), r = Math.hypot(b.x, b.z), a = angle(b.x, b.z); top = Math.max(top, b.y); if (w === 'bounce' && !first) { first = { x: b.x, z: b.z, t }; n = 1; if (r > BASE) fair ??= fairAt(b.x, b.z); }
    if (!over && Math.abs(a) < Math.PI / 4 + 0.004 && r > fence(a) && r0 <= fence(a) && b.y >= WALL) over = { t, y: b.y, bounced: n > 0, a }; if (fair === null && r > BASE && n) fair = fairAt(b.x, b.z); if (i % 6 === 0 || w) pts.push(w ? { t, x: b.x, y: b.y, z: b.z, n, w } : { t, x: b.x, y: b.y, z: b.z, n }); if (Math.hypot(b.vx, b.vy, b.vz) < 0.25 && b.y < 0.1) break; if (r > 210 || (r > 60 && b.z > 25)) break; }
  if (over) fair ??= true; fair ??= fairAt(b.x, b.z); const o = { pts, first, top, over, fair, dist: first ? Math.hypot(first.x, first.z) : Math.hypot(b.x, b.z) };
  if (over && !over.bounced) { o.dist = landing(b0); return Object.assign(o, { type: 'homer', bases: 4, end: over.t }); }
  // Who can get to it first?
  const slow = 1.42 - 0.47 * sharp, think = 1.05 - 0.63 * sharp; let got = null; for (const p of pts) { if (p.y > 2.65 || p.t < 0.25) continue; for (let i = 0; i < MEN.length; i++) { const m = MEN[i]; if (i === skip || (m.id === 'C' && p.t < 1.2)) continue; const d = Math.hypot(p.x - m.x, p.z - m.z), reach = p.n ? 0.9 : 1.25, need = Math.max(0, d - reach) / (m.v * (m.out || p.t > 2.6 ? 1 : 0.62)) * slow + (d > reach ? think : 0.12); if (need > p.t) continue; if (Math.hypot(p.x, p.z) > fence(angle(p.x, p.z)) + 0.3 && Math.abs(angle(p.x, p.z)) < Math.PI / 4) continue; got = { i, m, t: p.t, x: p.x, y: p.y, z: p.z, air: !p.n, near: d }; break; } if (got) break; }
  if (over && over.bounced) return Object.assign(o, { type: 'hit', bases: 2, ground: true, by: null, end: over.t });
  if (got?.air && (fair || Math.hypot(got.x, got.z) < 95)) { const line = got.t < 1.1; if (luck > (line ? 0.05 + 0.25 * (1 - sharp) : 0.01 + 0.1 * (1 - sharp))) return Object.assign(o, { type: 'caught', by: got, bases: 0, end: got.t }); }
  if (!fair) return Object.assign(o, { type: 'foul', bases: 0, by: null, end: first ? first.t : 2 }); if (!got || got.air) { const later = pts.find(p => p.n && p.y < 1.4 && p.t > (got?.t || 0) + 0.8) || pts.at(-1); let best = null; for (let i = 0; i < 8; i++) { if (i === skip) continue; const m = MEN[i], T = Math.max(later.t, Math.hypot(later.x - m.x, later.z - m.z) / m.v + think); if (!best || T < best.t) best = { i, m, t: T, x: later.x, y: later.y, z: later.z, near: 0 }; } got = best; const at = pts.find(p => p.t >= got.t) || pts.at(-1); Object.assign(got, { x: at.x, y: at.y, z: at.z }); }
  o.by = got; const to = k => Math.hypot(got.x - BASES[k % 4].x, got.z - BASES[k % 4].z) / THROW, hands = got.m.out ? 1.05 : 0.8 + Math.min(0.5, got.near * 0.05);
  if (got.t + hands + to(1) < RUN[1] - 0.05) { o.type = 'out'; o.bases = 0; o.end = got.t + hands + to(1); o.throwTo = 1; o.throwAt = got.t + hands; o.quick = got.t < 1.75 && got.near < 5 && !['P', 'C'].includes(got.m.id); return o; }
  let k = 1; while (k < 3 && got.t + hands + to(k + 1) + 0.15 > RUN[k + 1]) k++; o.type = 'hit'; o.bases = k; o.throwAt = got.t + hands; o.throwTo = Math.min(3, k + 1); o.end = Math.max(o.throwAt + to(o.throwTo), RUN[k]); o.deep = got.m.out; return o;
}
function landing(b0) { const b = { ...b0 }; for (let t = 0; t < 14; t += DT) { const y = b.y; const v = { ...b }; v.y = 50; v.vy = b.vy; v.x = 0; v.z = 1; step(v, DT); b.x += v.vx * DT; b.z += v.vz * DT; b.y = y + v.vy * DT; b.vx = v.vx; b.vy = v.vy; b.vz = v.vz; if (b.y < 0) break; } return Math.hypot(b.x, b.z); } // where it would have come down with nothing in the way
// ---------- outs, runners and runs ----------
// on: [first, second, third], who is there or null. Returns { runs, outs, on, moves: [{ who, from, to, out }], batter } where bases are 0 (home, batting) to 4 (home again).
const yes = who => who !== null && who !== undefined; // the first runner is number 0, and he counts too
export function runners(o, on, outs) {
  const next = [null, null, null], moves = []; let runs = 0, more = 0; const go = (who, from, to) => { moves.push({ who, from, to }); if (to >= 4) runs++; else next[to - 1] = who; }, stay = i => { if (yes(on[i])) next[i] = on[i]; };
  if (o.type === 'homer') { for (let i = 2; i >= 0; i--) if (yes(on[i])) go(on[i], i + 1, 4); go('bat', 0, 4); }
  else if (o.type === 'walk') { go('bat', 0, 1); if (yes(on[0])) { if (yes(on[1])) { if (yes(on[2])) go(on[2], 3, 4); go(on[1], 2, 3); } else stay(2); go(on[0], 1, 2); } else { stay(1); stay(2); } }
  else if (o.type === 'hit') { for (let i = 2; i >= 0; i--) if (yes(on[i])) { let to = i + 1 + o.bases; if (i === 1 && o.bases === 1 && o.deep) to = 4; if (i === 0 && o.bases === 2 && o.deep && outs === 2) to = 4; to = Math.min(4, to); while (to < 4 && yes(next[to - 1])) to--; go(on[i], i + 1, to); } go('bat', 0, o.bases); }
  else if (o.type === 'caught') { more = 1; for (let i = 2; i >= 0; i--) if (yes(on[i])) { if (i === 2 && outs < 2 && o.dist > 72) go(on[i], 3, 4); else stay(i); } }
  else if (o.type === 'out') { more = 1; if (yes(on[0]) && outs < 2 && o.quick) { more = 2; moves.push({ who: on[0], from: 1, to: 2, out: true }); if (outs === 0) { if (yes(on[2])) go(on[2], 3, 4); if (yes(on[1])) go(on[1], 2, 3); } } else if (outs < 2) { if (yes(on[2]) && yes(on[1]) && yes(on[0])) go(on[2], 3, 4); else if (yes(on[2]) && o.by && o.by.m.out) go(on[2], 3, 4); else stay(2); if (yes(on[1])) { if (!yes(next[2])) go(on[1], 2, 3); else stay(1); } if (yes(on[0])) go(on[0], 1, yes(next[1]) ? 1 : 2); } moves.push({ who: 'bat', from: 0, to: 1, out: true }); }
  else on.forEach((_, i) => stay(i)); if (outs + more >= 3) { if (o.type !== 'homer' && o.type !== 'hit' && o.type !== 'walk') runs = 0; } return { runs, outs: outs + more, on: next, moves, double: more === 2 };
}
