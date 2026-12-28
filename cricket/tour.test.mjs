// node tour.test.mjs
import assert from 'node:assert/strict';
import { newTour, report, waiting, table, readTour, canTie, simGame, cleanName, roundName, isFinal } from './tour.js';
import { Game, lengthOf, MODES } from './formats.js';
const base = { title: 'Test', overs: 2, gold: false, level: 'club', ground: 'mcg' };
let n = 0;
for (const kind of ['cup', 'league']) for (const size of [2, 3, 4, 5, 6, 7, 8]) for (const folk of [0, 1, 2, 4, 8]) for (const fill of [true, false]) for (let rep = 0; rep < 6; rep++) {
  if (folk > size || (!fill && folk < 2) || (size === 8 && !folk)) continue; const T = newTour({ ...base, kind, size, fill, people: Array.from({ length: folk }, () => ({ n: 'Sam' })) }); assert.equal(T.teams.length, fill ? size : folk); assert.equal(new Set(T.teams.map(t => t.n)).size, T.teams.length, 'every name is different');
  if (kind === 'cup' && fill && folk > 1 && folk * 2 <= size) for (const g of T.games.filter(g => g.k === 0 && g.b >= 0)) assert.ok(T.teams[g.a].h === undefined || T.teams[g.b].h === undefined, 'people kept apart at first');
  let guard = 0; while (T.champ === null) { assert.ok(++guard < 80); const w = waiting(T); assert.ok(w.length, 'never stuck'); const i = w[Math.floor(Math.random() * w.length)], g = T.games[i]; assert.ok(!report(T, i, { a: [1, 0], b: [2, 0, 1] })); if (!canTie(T, g)) assert.ok(!report(T, i, { a: [5, 0, 12], b: [5, 1, 12], w: -1 })); assert.ok(report(T, i, simGame(T, g))); assert.ok(!report(T, i, simGame(T, g)), 'only once'); assert.deepEqual(readTour(JSON.parse(JSON.stringify(T))).games, T.games); }
  const N = T.teams.length; if (T.kind === 'league') { const t = table(T); assert.equal(t.reduce((a, q) => a + q.pts, 0), N * (N - 1)); assert.ok(t.every(q => q.p === N - 1)); assert.ok([t[0].i, t[1].i].includes(T.champ)); } else assert.equal(T.games.filter(g => !g.r.bye).length, N - 1);
  assert.equal(roundName(T, T.games.at(-1).k), 'Final'); assert.ok(isFinal(T, T.games.at(-1))); n++;
}
assert.equal(cleanName('  <b>Sam   O\'Neil</b>\u202e 123456789'), "bSam O'Neilb 123"); assert.throws(() => readTour({ teams: [], games: [] }));
// Your own target, and one wicket each.
for (const [runs, overs, w] of [[50, 5, 3], [200, 0, 10], [5, 1, 1]]) { const g = new Game('own', 'club', 'all', 'bat', { goal: runs, opt: { balls: overs ? overs * 6 : Infinity, wickets: w } }); assert.equal(g.start(), null); assert.equal(g.innings.target, runs); assert.equal(g.innings.maxWickets, w); const h = Game.load(JSON.parse(JSON.stringify(g.save()))); assert.equal(h.innings.maxBalls, overs ? overs * 6 : Infinity); assert.equal(h.f.balls, overs ? overs * 6 : Infinity); while (!h.innings.done) h.innings.add({ runs: 6 }); assert.ok(overs && runs > overs * 36 ? !h.next().win : h.next().win); }
for (const o of [5, 10, 20, 50, 0]) { let sum = 0; for (let i = 0; i < 400; i++) { const g = new Game('golden', 'club', 'all', 'bat', { opt: lengthOf(o, true), youFirst: false }); const s = g.start(); assert.ok(!/Infinity|NaN|undefined/.test(JSON.stringify(s)), JSON.stringify(s)); assert.ok(g.card[0].wkts <= 1); sum += g.card[0].runs; g.innings.add({ runs: 1 }); g.innings.add({ wicket: true, how: 'b' }); assert.ok(g.innings.done); { const r = g.next(); assert.ok(r.end || /super over/i.test(r.title)); } } console.log('golden', o || 'no limit', 'overs: computer makes', (sum / 400).toFixed(1)); }
console.log('ok', n, 'tournaments');
