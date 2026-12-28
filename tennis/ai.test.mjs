// node ai.test.mjs  a pretend person of about the right standard against each computer player
import assert from 'node:assert'; import * as P from './physics.js'; import { FOES, meet, reply, serve } from './ai.js'; import { Match } from './score.js';
const s = P.SURFACES.hard, rnd = (a, b) => a + Math.random() * (b - a), out = {};
function rally(foe, server, second, box) { // returns who won it and how many shots there were
  let you = { x: 0.8, z: 12.4 }, them = { x: 0, z: -12.2 }, b, shots = 1, turn; const skill = { easy: 0.86, club: 0.9, pro: 0.92, legend: 0.93 }[foe.level];
  if (server) { const r = serve(foe, box, second, s); b = r.b; turn = 0; } else { b = P.shot({ x: 0.8, y: 2.5, z: 11.7 }, { x: P.boxSide(-1, box) * rnd(0.5, 3.5), z: -rnd(4.5, 6) }, 12 / rnd(16, 24), 90, s, 0.1); turn = 1; }
  for (; shots < 200; shots++) {
    const f = P.future(b, s), end = turn ? -1 : 1, first = shots === 1; if (f.net && !f.over || !f.first || !P.isIn(f.first.x, f.first.z, end, first ? box : 'court')) return { w: turn, shots, fault: first };
    if (turn) { const m = meet(f, -1, them, foe); if (!m || m.late > 0.06) return { w: 0, shots }; them = { x: m.x, z: m.z }; b = reply(m, you, foe, s).b; them.x *= 0.45; them.z = -12; }
    else { const m = meet(f, 1, you, { run: P.LEVELS[foe.level].feet, think: 0.05 }); if (!m || m.late > 0.08 || Math.random() > skill) return { w: 1, shots }; you = { x: m.x * 0.5, z: 12 }; const ya = rnd(-0.25, 0.25), pi = rnd(-0.02, 0.2), k = rnd(5, 10), n = [Math.sin(ya) * Math.cos(pi), Math.sin(pi), -Math.cos(ya) * Math.cos(pi)], q = f.pts.reduce((a, p) => Math.abs(p.t - m.t) < Math.abs(a.t - m.t) ? p : a); b = P.strike(P.ball([m.bx, m.y, m.bz], [0, q.vy || 0, q.vz || 12], [100, 0, 0]), n.map(v => v * k), n, { level: foe.level }, s, Math.random() * 0.7); }
    turn = 1 - turn;
  } return { w: 0, shots };
}
for (const foe of FOES) { let won = 0, len = 0, faults = 0, serves = 0, games = 0, wins = 0; for (let k = 0; k < 40; k++) { const m = new Match({ games: 3 }); while (!m.over && m.points < 400) { serves++; let r = rally(foe, m.server, false, m.box); if (r.fault) { faults++; r = rally(foe, m.server, true, m.box); } len += r.shots; won += r.w === 0; m.point(r.w); } wins += m.winner === 0; games++; } out[foe.id] = { points: Math.round(won / serves * 100), matches: Math.round(wins / games * 100), shots: +(len / serves).toFixed(1), faults: Math.round(faults / serves * 100) }; }
console.log(JSON.stringify(out)); assert.ok(out.ollie.points > out.viktor.points + 12); assert.ok(out.ollie.shots > 2.5);
