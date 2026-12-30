import assert from 'node:assert'; import * as P from './physics.js'; import { jobs } from './fielding.js';
let hits = 0, moving = 0, tries = 0, max = 0; const kinds = {}; let seed = 5; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ANG = [[12, 60], [50, 28], [95, 30], [140, 58], [-20, 61], [-60, 30], [-100, 28], [-150, 60], [170, 40]];
for (let n = 0; n < 1500; n++) {
  const men = ANG.map(([a, r]) => ({ x: Math.sin(a * Math.PI / 180) * r, z: -Math.cos(a * Math.PI / 180) * r * 0.86 - 4, role: 'field' })); men.push({ x: 0.2, z: 9, role: 'keeper' }, { x: 0.8, z: -13, role: 'bowler' });
  const a = rnd() * 6.28, v = 8 + rnd() * 26, up = rnd() < 0.6 ? rnd() * 3 : rnd() * 17, path = P.simulatePath({ x: 0, y: 0.6, z: -1 }, { x: Math.sin(a) * v, y: up, z: -Math.cos(a) * v }, false); if (path.end === 'stumps') continue;
  const plan = P.planFielding(path, men, 'club', rnd), was = JSON.stringify([plan, men]), chase = plan.fielder ?? 0, me = { x: 0.3, z: 0.7 };
  const L = jobs({ men, chase, plan, pts: path.pts, dt: P.PATH_DT, run: 5.2, field: P.FIELD, pitch: P.PITCH, clear: [me] }); assert.equal(JSON.stringify([plan, men]), was, 'changes nothing about the play'); hits++; moving += L.length; max = Math.max(max, L.length); kinds[plan.type] = (kinds[plan.type] || 0) + 1;
  assert.equal(new Set(L.map(j => j.i)).size, L.length); for (const j of L) { assert(j.i !== chase && Number.isFinite(j.x + j.z + j.v + j.wait)); assert(P.radius(j) < P.FIELD.r, `inside the rope ${j.job}`); assert(j.v <= 7.5, `${j.job} ${j.v}`); assert(Math.hypot(j.x - me.x, j.z - me.z) > 1.1, 'not on top of you'); if (j.job === 'try') tries++; } for (const a of L) for (const b of L) if (a !== b) assert(Math.hypot(a.x - b.x, a.z - b.z) > 2.5);
}
assert(moving / hits > 6.5, `most of them move: ${moving / hits}`); console.log('fielding ok', { hits, average: +(moving / hits).toFixed(1), tries, max }, kinds);
