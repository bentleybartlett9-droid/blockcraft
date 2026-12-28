// node cricket/learn.test.mjs  the bowlers and the captain learn, gently on the easy levels
import assert from 'node:assert'; import * as P from './physics.js'; import * as A from './learn.js';
const BASE = [[25, 30], [60, 27], [95, 27], [150, 48], [-22, 30], [-62, 28], [-95, 56], [-145, 48], [18, 62]], out = {};
for (const lv of Object.keys(P.LEVELS)) { // a batter who can't play the yorker and hits everything short through midwicket
  const share = [0, 0], N = 3000; let men = 0; for (let m = 0; m < N / 60; m++) { const q = A.book(null); for (let i = 0; i < 60; i++) { const d = A.choose(q, lv, 1, () => P.chooseDelivery('pace', lv, 1, false, 'fast')); if (i > 24) { share[0] += d.length < 2.6; share[1]++; } A.note(q, d, 1, d.length < 2.6 ? { missed: true, runs: 0 } : d.length > 7.8 ? { runs: 4, a: -60 + Math.random() * 16 - 8, far: true } : { runs: 1, a: 30, far: false }); } { const f = A.field(q, lv, BASE, 5); assert.equal(f.F.length, 9); assert.ok(f.F.filter(p => p[1] > 40).length <= 5, 'too many back'); men += f.F.some(p => Math.abs(p[0] + 60) < 16 && p[1] > 40); } }
  let plain = 0; for (let i = 0; i < N; i++) plain += P.chooseDelivery('pace', lv, 1, false, 'fast').length < 2.6; out[lv] = `${Math.round(plain / N * 100)}% yorkers, then ${Math.round(share[0] / share[1] * 100)}%`; assert.ok(men > 35, `${lv}: a man at deep midwicket in only ${men} of 50 matches`);
  const q = A.book(null); for (let i = 0; i < 400; i++) { const d = A.choose(q, lv, 1, () => P.chooseDelivery('pace', lv, 1, false, 'fast')); A.note(q, d, 1, { runs: 0 }); } assert.ok(JSON.stringify(q).length < 4000);
}
const got = Object.values(out).map(s => s.match(/\d+/g).map(Number)); assert.ok(got.every(([a, b]) => b > a && b < 60), JSON.stringify(out)); assert.ok(got[4][1] - got[4][0] > got[0][1] - got[0][0]); 
const n = A.newMatch(A.book(null)); assert.deepEqual(A.field(n, 'pro', BASE).F, BASE); assert.equal(A.field(n, 'pro', BASE).moved.length, 0); console.log('learn ok', out);
