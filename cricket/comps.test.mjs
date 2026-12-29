import assert from 'node:assert';
import { Game, simBall } from './formats.js';
import * as M from './comps.js';
import { CLUBS, NATIONS } from './teams.js';
const bad = x => assert(!/undefined|NaN|null null/.test(JSON.stringify(x)), JSON.stringify(x)), open = () => true;
const play = (o, g = new Game(o.mode, o.level, 'key', 'both', { foe: o.foe, side: o.side, player: 'Me' })) => { g.start(); let k = 0; while (!g.over && k++ < 40) { const n = g.innings; let b = 0; while (!n.done && b++ < 4000) { const you = n.who === 'you', x = simBall(you ? 1.5 : 1.3, you ? 0.05 : 0.06); n.add(x < 0 ? { wicket: true, how: 'b' } : { runs: x }); } g.next(); } assert(g.over); return g; };
let cups = 0, wins = [0, 0, 0], N = 60;
for (let i = 0; i < N; i++) { let C = M.newCup({ me: i % 2 ? 'Me' : CLUBS[i % 50], level: 'club', overs: [5, 10, 20][i % 3], open }), rounds = 0; assert.equal(C.T.teams.length, 16); assert.equal(new Set(C.T.teams.map(t => t.n)).size, 16);
  for (let n; (n = M.cupNext(C)); ) { bad(n); assert(n.foe !== C.me && rounds === n.k); rounds++; const l = M.cupDone(C, play(n)); bad(l); assert(l.length); C = JSON.parse(JSON.stringify(C)); }
  assert(C.won !== null && C.T.champ !== null && rounds >= 1 && rounds <= 4 && C.path.length === rounds); if (C.won) { cups++; assert(rounds === 4 && C.T.teams[C.T.champ].n === C.me); } bad(M.bestBats(C.who).slice(0, 3)); }
for (let i = 0; i < N; i++) { let S = M.newSeries({ me: 'Me', side: i % 4 ? '' : 'Australia', foe: ['', '*', 'Galah Hill', 'India'][i % 4], mode: M.SERIES_MODES[i % 5], level: 'pro', open }); assert(S.at.length === 5 && S.at.every(Boolean)); bad(M.trophyName(S)); for (let k = 0, n; (n = M.seriesNext(S)); k++) { bad(n.line); assert(n.i === k); const l = M.seriesDone(S, play(n)); bad(l); assert(l.length >= 2); S = JSON.parse(JSON.stringify(S)); } assert.equal(S.res.length, 5); wins[S.won + 1]++; assert(M.bestBowls(S.who).length > 3); bad(S.who); }
console.log('cups', cups, 'of', N, '| series lost/level/won', wins, '\nALL OK');
