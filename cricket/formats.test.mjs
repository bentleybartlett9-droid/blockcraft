import assert from 'node:assert';
import { Game, MODES, simBall, newCareer, fixture, careerResult } from './formats.js';
for (const mode of Object.keys(MODES)) for (const role of MODES[mode].solo || MODES[mode].duel ? ['bat'] : ['bat', 'bowl', 'both']) for (const pace of ['all', 'key']) {
  const tally = {}, N = MODES[mode].test || mode === 'odi' ? 40 : 200; let faced = 0; const tot = { you: [], foe: [] };
  for (let k = 0; k < N; k++) {
    let g = new Game(mode, 'pro', pace, role), s = g.start(), guard = 0;
    while (!g.over && guard++ < 80) {
      let n = g.innings, b = 0; assert(g.solo || g.plays(n.who)); assert(g.bowling === (n.who === 'foe' && mode !== 'duel'));
      while (!n.done && b++ < 4000) {
        const x = simBall(MODES[mode].rpb ?? 1.2, MODES[mode].pw ?? 0.05); n.add(Math.random() < 0.03 ? { wide: true } : x < 0 ? { wicket: true } : { runs: x }); faced++;
        if (/nets/.test(mode) && b > 30) n.done = true;
        if (b === 10 && k % 3 === 0) { const r = g.rain(); assert(r === null || !/NaN|undefined|Infinity/.test(r), r); }
        const j = g.jump(); if (j) g.skip(j);
        if (b === 7) { g = Game.load(JSON.parse(JSON.stringify(g.save()))); n = g.innings; } // save and resume mid-innings
        { const s = k => n.bats.reduce((a, x) => a + x[k], 0), q = k => n.bowl.reduce((a, x) => a + x[k], 0); assert.equal(s('r') + n.extras, n.runs, 'batters add up'); assert.equal(s('b'), n.balls); assert.equal(q('r'), n.runs, 'bowlers add up'); assert.equal(q('b'), n.balls); if (n.maxWickets < 99) assert.equal(n.bats.filter(x => x.out).length, n.wickets); if (!n.done) assert(!n.striker.out && !n.partner.out && n.striker !== n.partner); }
        assert(n.wickets <= n.maxWickets && n.balls <= n.maxBalls); assert(g.wear >= 0 && g.wear <= 1);
      }
      assert(n.done, mode + ' innings ends');
      s = g.next(); assert(s.title && !/undefined|NaN/.test(JSON.stringify(s)), JSON.stringify(s));
      if (s.restart) { assert(!g.over); s = g.start(); }
    }
    assert(g.over, mode + ' finishes'); g.card.forEach(c => tot[c.who].push(c.runs));
    const key = g.res === undefined ? 'solo' : g.res === null ? 'draw' : ['loss', 'tie', 'win'][g.res + 1]; tally[key] = (tally[key] || 0) + 1;
    if (k === 0 && pace === 'key') console.log('   ', JSON.stringify(s));
  }
  const av = a => a.length ? Math.round(a.reduce((x, y) => x + y) / a.length) : '-';
  console.log(mode, role, pace, JSON.stringify(tally), 'balls', Math.round(faced / N), 'avg you', av(tot.you), 'foe', av(tot.foe));
}
{ // a wide to open an over must not count as the end of the last one
  const g = new Game('t20', 'club', 'key', 'bat', { youFirst: true }); g.start(); const n = g.innings; for (let i = 0; i < 6; i++) n.add({}); g.skip(g.jump()); n.add({ wide: true }); assert.equal(g.jump(), 0); assert.equal(n.runs, n.bats.reduce((a, x) => a + x.r, 0) + 1);
}
const c = newCareer(); for (let i = 0; i < 40; i++) { const f = fixture(c, 'club'); assert(MODES[f.mode] && f.foe && f.level && f.ground); careerResult(c, { res: i % 4 ? 1 : -1, f: MODES[f.mode], foe: f.foe, played: [{ who: 'you', runs: 30, faced: 20 }, { who: 'foe', runs: 20, wkts: 2, faced: 12 }] }); } assert(c.tier === 2 && c.played === 40); 
console.log('ALL OK');
