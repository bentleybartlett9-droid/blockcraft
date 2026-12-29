import assert from 'node:assert';
import { Game, simBall } from './formats.js';
import * as C from './career.js';
import { CLUBS, LEAGUES, INFO, NATIONS, bowlers, attackOf } from './teams.js';
const bad = x => assert(!/undefined|NaN|null null/.test(JSON.stringify(x)), JSON.stringify(x));
{ const c = Object.assign(C.newCareer(), { tier: 1, form: 10, dropped: true }); C.sitOut(c, 'Them', 'T20'); assert(!c.dropped && c.match === 1 && c.form >= 40 && c.me.p === 1); }
{ const c = C.upgradeCareer({ v: 3, tier: 1, season: 4, match: 3, pos: 1, form: 70, coins: 555, runs: 412, high: 61, log: ['x'], goals: [{ k: 'runs', n: 20, coins: 60 }] }, { foe: 'Harbour Kings', goals: [{ k: 'runs', n: 20, coins: 60 }] }); assert(c.v === 4 && c.tier === 2 && c.coins >= 555 && c.runs === 412 && c.bat === 'classic' && c.foes[0].n === 'Harbour Kings' && c.goals[0].n === 20); assert.equal(C.upgradeCareer({ runs: 1 }), null); assert.equal(C.upgradeCareer(c), c); assert(C.upgradeCareer({ v: 2, pos: 9, tier: 0, goals: [{ k: 'wkts', n: 1 }] }).goals.every(g => g.k !== 'wkts')); }
{ // a career from when a league had six sides
  for (let k = 0; k < 200; k++) for (const tier of [0, 1, 2, 3]) for (const match of [0, 3, 4, 5]) { const c = C.newCareer(); delete c.size; Object.assign(c, { tier, match, club: LEAGUES[0][k % 17], res: [1, 1, 1, -1, 1].slice(0, match), final: match === 5 ? 'x' : '' }); const pool = [...LEAGUES, NATIONS.filter(n => n !== 'Australia')][tier].filter(n => n !== c.club); c.foes = pool.slice(0, 5).map(n => ({ n, p: match, w: 0, pts: 0, k: 0 })); if (match === 5) c.final = c.foes[2].n;
    C.upgradeCareer(c); if (match === 5) { assert(C.fixture(c, 'club').final && c.foes.length === 5 && C.fixture(c, 'club').foe === c.foes[2].n); C.upgradeCareer(c); assert.equal(c.match, C.ROUNDS); continue; } assert(c.match === match && c.foes.length === 9 && new Set([...c.foes.map(f => f.n), c.club]).size === 10 && c.foes.every(f => f.p === match), `${tier} ${match}`); C.fixture(c, 'club'); } }
{ // the shop
  const c = C.newCareer(); assert(c.bat === 'op' && !C.buy(c, 'classic') && !C.train(c, 'power')); c.coins = 5000; assert(C.buy(c, 'classic') && c.bat === 'classic' && c.coins === 4860); assert(!C.buy(c, 'bentley') && !C.buy(c, 'trophy')); assert(C.buy(c, 'op') && c.bat === 'op' && c.coins === 4860); assert(C.buy(c, 'pink', true) && c.ball === 'pink'); while (C.train(c, 'eye')); assert(c.skill.eye === 10 && C.stars(10) === 99);
  const g = C.gear(c, { faced: 3, left: 100, kind: 'pace' }); assert(g.speed < 0.93 && g.speed > 0.9 && g.power === 1); C.wear(c, 'quick'); assert(!c.use.length); c.balls = 60; C.wear(c, 'quick'); assert(c.use[0] === 'quick' && C.gear(c, { faced: 3 }).sweet > 1.29 && C.gear(c, { faced: 13 }).sweet === 1); c.fours = 15; C.wear(c, 'spin'); assert.deepEqual(c.use, ['spin']); c.top = 2; C.wear(c, 'quick'); assert.equal(c.use.length, 2); }
{ // every choice, many times over
  for (const id of Object.keys(C.EVENTS)) for (const i of [0, 1]) for (const coins of [0, 200]) for (let k = 0; k < 12; k++) { const c = C.newCareer(); c.coins = coins; c.event = { id }; C.choose(c, i); assert(c.event.said && c.coins >= 0 && c.form >= 0 && c.form <= 100); bad(c.event); } }
{ // the teams, and signing for one
  assert.equal(CLUBS.length, 50); assert.deepEqual(LEAGUES.map(l => l.length), [17, 17, 16]); const all = Object.values(INFO).flatMap(t => { const l = t.eleven.split(','); assert.equal(l.length, 11, t.n); assert.equal(t.bowl.length, 3); assert(bowlers(t.n).every(Boolean), t.n); return l; }); assert.deepEqual(all.filter((n, i) => all.indexOf(n) !== i), []); for (const n of [...CLUBS, ...NATIONS]) { const a = attackOf(n, ['off', 'fast', 'leg', 'swing', 'seam']); assert(a.length === 5 && new Set(a).size === 5); }
  for (let k = 0; k < 300; k++) { const old = k % 3 && C.newCareer(); let c = old || C.newCareer(); if (old) { Object.assign(c, { tier: k % 4, match: k % 5, played: 9, foes: LEAGUES[0].slice(0, 5).map(n => ({ n, p: 0, w: 0, pts: 0, k: 0 })) }); if (k % 4 === 0) c.match = 0; } const o = C.offers(c); assert(o.length === 2 && o[0][0] !== o[1][0] && o[0][1] !== o[1][1] && o === C.offers(c)); C.sign(c, k % 2); assert(c.club === o[k % 2][0] && !c.foes.some(f => f.n === c.club) && new Set(c.foes.map(f => f.n)).size === 9); bad(c); } }
for (const [who, me] of [['poor', [0.6, 0.12]], ['fair', [1.2, 0.05]], ['good', [1.7, 0.025]]]) {
  const N = 40, M = 80; let seasons = 0, bids = 0, tiers = [0, 0, 0, 0], seen = 0, wins = 0, coins = 0, finals = 0, cups = 0, drops = 0, vince = 0, spent = 0, up1 = 0, trophies = 0, heads = new Set();
  for (let k = 0; k < N; k++) {
    let c = C.newCareer(), first = 0; C.sign(c, k % 2); assert(LEAGUES[0].includes(c.club));
    for (let i = 0; i < M; i++) {
      const f = C.fixture(c, 'club'); bad(f); if (c.dropped) { drops++; C.sitOut(c, f.foe, 'x'); continue; } if (c.event) C.choose(c, i % 2);
      for (const id of Object.keys(C.SHOP)) if (!c.bats.includes(id) && C.buy(c, id)) spent++; for (const q of Object.keys(C.SKILLS)) if (C.train(c, q)) spent++;
      let g = new Game(f.mode, f.level, 'key', 'bat', { foe: f.foe, career: true, player: 'Me', part: { pos: c.pos }, goals: c.goals, types: f.types, star: f.star }), s = g.start(), guard = 0; bad(s);
      while (!g.over && guard++ < 9) { let n = g.innings, b = 0;
        while (!n.done && b++ < 3000) { g.wait(); if (n.done) break; assert(n.mine && n.striker.n === 'Me'); if (f.star) assert(n.bowl[0].n === C.VINCE); const x = simBall(...me); n.add(Math.random() < 0.02 ? { wide: true } : x < 0 ? { wicket: true, how: 'b' } : { runs: x }); if (b === 5) { g = Game.load(JSON.parse(JSON.stringify(g.save()))); n = g.innings; } }
        s = g.next(); bad(s); }
      const was = c.coins, avg = C.meanOf(c), old = [c.season, c.tier], l = C.careerResult(c, g); if (c.season > old[0]) { seasons++; if (c.bids) { bids++; assert(c.bids.length <= 2 && c.bids.every(b => LEAGUES[b[2]].includes(b[0]) && b[0] !== c.club && b[2] >= old[1])); const q = c.bids[0]; bad(c.bids); C.answer(c, i % 5 ? 0 : -1); assert(!c.bids && (i % 5 ? c.club === q[0] && c.tier === q[2] : true)); } } else assert(!c.bids); bad(l); bad(c.last); bad(c.news); assert(c.coins >= was - 30); coins += c.last.total; heads.add(c.news.head); if (f.final) { finals++; if (g.res > 0) cups++; } if (c.last.vince) vince++; if (g.res > 0) wins++; seen++;
      c = JSON.parse(JSON.stringify(c)); assert(c.pos >= 0 && c.pos <= 4 && c.goals.length === 2 && c.match <= C.ROUNDS && c.foes.length === 9 && new Set(c.foes.map(q => q.n)).size === 9); const T = C.table(c); assert(T.length === 10 && T.some(q => q.n === C.clubOf(c)) && new Set(T.map(q => q.n)).size === 10 && T.reduce((a, q) => a + q.pts, 0) === T.reduce((a, q) => a + q.p, 0)); if (!first && c.tier) { first = i + 1; up1 += first; }
      if (who === 'fair' && !k && i < 2) console.log(l, c.last.pay, c.news);
    }
    tiers[c.tier]++; trophies += c.got.length;
  }
  console.log(who, 'ends at', tiers.join('/'), '| won', (wins / seen).toFixed(2), '| coins a match', Math.round(coins / seen), '| things bought', Math.round(spent / N), '| finals', (finals / N).toFixed(1), 'won', (cups / N).toFixed(1), '| dropped', drops, '| met Vince', (vince / seen).toFixed(2), '| trophies', (trophies / N).toFixed(1), '| headlines', heads.size, '| seasons with offers', bids, 'of', seasons);
}
console.log('ALL OK');
