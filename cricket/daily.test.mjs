// node daily.test.mjs  the daily challenge: same for everyone, codes that can be read back, first go counts
import assert from 'node:assert';
import { dailyPlan, dailyGame, dailyCode, readCode, dailyDone, seeded, today } from './formats.js';
import { chooseDelivery } from './physics.js';
const seen = new Set();
for (let day = 20000; day < 20400; day++) {
  assert.deepEqual(dailyPlan(day), dailyPlan(day)); seen.add(dailyPlan(day).ground);
  for (let s = 0; s <= 72; s++) { const c = dailyCode(day, s); assert.match(c, /^\d{6}$/); assert.deepEqual(readCode(c, day), { score: s }); }
  assert.match(readCode(dailyCode(day - 1, 30), day).bad, /different day/);
}
assert.equal(seen.size, 13); assert.match(readCode('12', 20000).bad, /not finished/);
let slip = 0, n = 0; for (let s = 0; s <= 72; s++) for (let k = 0; k < 6; k++) { const c = [...dailyCode(20001, s)]; c[k] = String((+c[k] + 1) % 10); n++; if (!readCode(c.join(''), 20001).bad) slip++; } assert.equal(slip, 0, `${slip} of ${n} mistyped codes were taken`);
const balls = day => Array.from({ length: 12 }, (_, i) => seeded(day * 64 + i, () => chooseDelivery('mix', 'club', 1))); assert.deepEqual(balls(20005), balls(20005)); assert.notDeepEqual(balls(20005), balls(20006)); assert.ok(new Set(balls(20005).map(d => d.name)).size > 3);
const real = Math.random; assert.throws(() => seeded(1, () => { throw Error('x'); })); assert.equal(Math.random, real);
let d = dailyDone(null, 5, 20); assert.deepEqual(d, { day: 5, score: 20, streak: 1, best: 20 }); assert.equal(dailyDone(d, 5, 60), d); d = dailyDone(d, 6, 10); assert.deepEqual(d, { day: 6, score: 10, streak: 2, best: 20 }); d = dailyDone(d, 9, 40); assert.deepEqual(d, { day: 9, score: 40, streak: 1, best: 40 });
const g = dailyGame(today()); assert.equal(g.balls, 12); assert.ok(g.solo); console.log('daily ok');
