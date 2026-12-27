// Run: node cricket/physics.test.mjs
import assert from 'node:assert';
import * as P from './physics.js';
const rel = { x: -0.5, y: 2.1, z: -18.7 };
let bad = 0, hs = [], ts = [];
for (const lv of Object.keys(P.LEVELS)) for (const off of [1, -1]) for (let i = 0; i < 300; i++) {
  const d = P.chooseDelivery('mix', lv, off); d.lift = 0.85 + Math.random() * 0.3; const s = P.solveDelivery(rel, d);
  const b = P.newDelivery(rel, s.vel, d);
  while (b.p.z < -1.42) P.stepDelivery(b, 1 / 300);
  if (Math.abs(b.p.x - d.line) > 0.06 || !b.bounced || Math.abs(b.bounceAt.z + d.length) > 0.3) { bad++; if (bad < 6) console.log('off target', lv, d, b.p, b.bounceAt); }
  hs.push([lv, d.name, b.p.y.toFixed(2), s.arrive.t.toFixed(2)].join(' '));
}
console.log('off target', bad, 'of 1800'); assert(bad < 10);
console.log([...new Map(hs.map(h => [h.split(' ').slice(0, -2).join(' '), h])).values()].join('\n'));

// each bowler bowls their own way
for (const st of Object.keys(P.STYLES)) { const n = {}, sp = []; for (let i = 0; i < 400; i++) { const d = P.chooseDelivery(P.STYLES[st].kind, 'legend', 1, false, st), s = P.solveDelivery(rel, d); assert(Number.isFinite(s.vel.z) && Math.abs(s.arrive.x - d.line) < 0.06); n[d.name] = 1; sp.push(d.speed * 3.6); } console.log(st, Math.round(Math.min(...sp)), '-', Math.round(Math.max(...sp)), 'km/h', Object.keys(n).join(', ')); }
// Upright bat, face to the bowler (bat +Z -> world -Z is a half turn about Y).
const q = { x: 0, y: 1, z: 0, w: 0 };
const hit = (vb, tilt = 0, bx = 0, lv = 'pro') => {
  const c = Math.cos(tilt / 2), s = Math.sin(tilt / 2); // tilt about world x, opening the face upwards
  const qt = { x: 0, y: c, z: s, w: 0 };
  const pose = { p: { x: bx, y: 1.1, z: -1.4 }, q: qt };
  const A = { p: { ...pose.p, z: pose.p.z + vb * 0.012 }, q: qt };
  return P.batContact({ x: 0, y: 0.6, z: -1.8 }, { x: 0, y: 0.6, z: -1.3 }, { x: 0, y: 1, z: 28 }, A, pose, { x: 0, y: 0, z: -vb }, { x: 0, y: 0, z: 0 }, 0.012, lv);
};
const drive = hit(14); assert(drive && drive.v.z < -20 && !drive.edge, 'drive goes back past the bowler');
const block = hit(0); assert(block && block.v.z < 0 && Math.abs(block.v.z) < 18, 'dead bat is soft'); 
assert(hit(14, 0, 0.3) === null, 'miss is a miss');
const edge = hit(5, 0, 0.085, 'legend'); assert(edge && edge.edge, 'edge'); console.log('edge', edge.v);
for (const t of [-0.6, 0.6]) { const h = hit(14, t); console.log('tilt', t, h?.v, h && P.simulatePath(h.p, h.v).carry, h && P.simulatePath(h.p, h.v).end); }
console.log('block', block.v, 'drive', drive.v);
const six = P.simulatePath({ x: 0, y: 0.8, z: -1.4 }, { x: 0, y: 19, z: -33 }); console.log('six', six.end, six.carry); assert.equal(six.end, 'six');
{ // the bat as a body: the middle beats the toe and the sides, and a side hit goes to that side
  const at = (x, y) => { const p = { p: { x: 0, y: 1.1, z: -1.4 }, q }, A = { p: { x: 0, y: 1.1, z: -1.4 + 14 * 0.012 }, q }; return P.batContact({ x: -x, y: 1.1 + y, z: -1.8 }, { x: -x, y: 1.1 + y, z: -1.3 }, { x: 0, y: 0, z: 20 }, A, p, { x: 0, y: 0, z: -14 }, { x: 0, y: 0, z: 0 }, 0.012, 'legend'); }, sp = c => Math.hypot(c.v.x, c.v.y, c.v.z);
  const mid = at(0, -0.5), toe = at(0, -0.67), side = at(0.045, -0.5), other = at(-0.045, -0.5); console.log('middle', sp(mid).toFixed(1), 'toe', sp(toe).toFixed(1), 'side', sp(side).toFixed(1), 'side goes', side.v.x.toFixed(1), other.v.x.toFixed(1)); assert(sp(mid) > sp(toe) + 1 && sp(mid) > sp(side) + 1); assert(side.v.x * other.v.x < 0 && Math.sign(side.v.x) === -1); assert.equal(mid.at.side, 'face'); assert(Math.abs(mid.at.y + 0.5) < 0.01 && mid.at.x === 0 || Math.abs(mid.at.x) < 1e-9);
  for (const v0 of [{ x: 30, y: 0, z: 0 }, { x: 24, y: 6, z: -4 }, { x: 12, y: 1, z: 0 }]) { const o = { p: { x: 64.9, y: 0.04, z: -10 }, v: { ...v0 } }; let n = 0; while (P.rollOn(o, 1 / 72) && n++ < 3000) assert(Number.isFinite(o.p.x + o.p.y + o.p.z)); assert(n < 3000, 'a loose ball stops'); console.log('loose ball ends', P.radius(o.p).toFixed(1), 'm out,', o.p.y.toFixed(1), 'm up'); if (v0.y === 0) assert(P.radius(o.p) < 68); }
}
// outcome mix for random struck balls
const field = [[20,30],[60,27],[95,27],[150,48],[-20,30],[-60,28],[-95,56],[-145,48],[-55,62]].map(([a, r]) => ({ x: Math.sin(a * Math.PI / 180) * r, z: -Math.cos(a * Math.PI / 180) * r, role: 'field' }));
field.push({ x: 0.3, z: 9, role: 'keeper' }, { x: 0.6, z: -17, role: 'bowler' });
for (const lv of Object.keys(P.LEVELS)) { const n = {};
  for (let i = 0; i < 1500; i++) { const a = (Math.random() * 2 - 1) * 2, e = Math.random() * 0.9 - 0.25, s = 12 + Math.random() * 28;
    const r = P.planFielding(P.simulatePath({ x: 0, y: 0.6, z: -1.5 }, { x: Math.sin(a) * Math.cos(e) * s, y: Math.sin(e) * s, z: -Math.cos(a) * Math.cos(e) * s }), field, lv);
    const k = r.type === 'fielded' ? r.runs : r.type; n[k] = (n[k] || 0) + 1; }
  console.log(lv, n); }
console.log('ALL OK');
