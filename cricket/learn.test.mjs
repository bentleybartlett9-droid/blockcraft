// node cricket/learn.test.mjs  the bowlers and the captain learn slowly, start again every match, and never stop mixing it up
import assert from 'node:assert'; import * as P from './physics.js'; import * as A from './learn.js';
const BASE = [[25, 30], [60, 27], [95, 27], [150, 48], [-22, 30], [-62, 28], [-95, 56], [-145, 48], [18, 62]], out = {}, got = [];
const make = (lv, kind = 'pace', st = 'fast') => any => P.chooseDelivery(kind, lv, 1, false, any ? null : st);
for (const lv of Object.keys(P.LEVELS)) { // a batter who can't play the yorker and hits everything short through midwicket
  const early = [0, 0], late = [0, 0]; let men = 0, soon = 0; const M = 80, B = 180; for (let m = 0; m < M; m++) { const q = A.book(null); for (let i = 0; i < B; i++) {
    const d = A.choose(q, lv, 1, make(lv)), w = i < 20 ? early : i >= 140 ? late : null; if (w) { w[0] += d.length < 2.6; w[1]++; } A.note(q, d, 1, d.length < 2.6 ? { missed: true, runs: 0 } : d.length > 7.8 ? { runs: 4, a: -60 + Math.random() * 16 - 8, far: true } : { runs: 1, a: 30, far: false }); if (i === 14) soon += A.field(q, lv, BASE, 5).moved.length; }
    const f = A.field(q, lv, BASE, 5); assert.equal(f.F.length, 9); assert.ok(f.F.filter(p => p[1] > 40).length <= 5, 'too many back'); men += f.F.some(p => Math.abs(p[0] + 60) < 16 && p[1] > 40); }
  const a = Math.round(early[0] / early[1] * 100), b = Math.round(late[0] / late[1] * 100); out[lv] = `${a}% yorkers at first, ${b}% much later`; got.push([a, b]); assert.equal(soon, 0, 'the field moved in the first few overs'); assert.ok(men > M * 0.7, `${lv}: a man at deep midwicket in only ${men} of ${M}`);
  for (const [st, s] of Object.entries(P.STYLES)) { // whoever is bowling, and whatever troubles you, there are always several kinds of ball
    const q = A.book(null), n = {}; let run = 0, was = '', worst = 0; for (let i = 0; i < 500; i++) { const d = A.choose(q, lv, 1, make(lv, s.kind, st)); A.note(q, d, 1, { runs: 0, missed: d.name === s0(st, lv, s.kind) }); if (i > 150) { n[d.name] = (n[d.name] || 0) + 1; run = d.name === was ? run + 1 : 1; was = d.name; if (run > 3) worst++; } }
    assert.ok(Object.keys(n).length >= 4, `${lv} ${st}: only ${Object.keys(n)}`); assert.ok(Math.max(...Object.values(n)) < 349 * 0.72, `${lv} ${st}: ${JSON.stringify(n)}`); assert.ok(worst < 4, `${lv} ${st}: the same ball over and over, ${worst}`); assert.ok(JSON.stringify(q).length < 4500);
  }
}
function s0(st, lv, kind) { return (s0[st] ??= P.chooseDelivery(kind, lv, 1, false, st).name); }
assert.ok(got.every(([a, b]) => b > a && b < 60), JSON.stringify(out)); assert.ok(got[4][1] - got[4][0] > got[0][1] - got[0][0], JSON.stringify(out));
const n = A.book(null); assert.deepEqual(A.field(n, 'pro', BASE).F, BASE); assert.equal(A.known(n, 'insane'), 0); console.log('learn ok', out);
