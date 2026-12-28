import assert from 'node:assert';
import { Game, MODES, simBall, newCareer, fixture, careerResult, sitOut, upgradeCareer } from './formats.js';
for (const mode of Object.keys(MODES)) for (const role of MODES[mode].solo || MODES[mode].duel ? ['bat'] : ['bat', 'bowl', 'both']) for (const pace of ['all', 'key']) {
  const tally = {}, N = MODES[mode].test || mode === 'odi' ? 40 : 200; let faced = 0; const tot = { you: [], foe: [] };
  for (let k = 0; k < N; k++) {
    let g = new Game(mode, 'pro', pace, role), s = g.start(), guard = 0;
    while (!g.over && guard++ < 80) {
      let n = g.innings, b = 0; assert(g.solo || g.plays(n.who)); assert(g.bowling === (n.who === 'foe' && mode !== 'duel'));
      while (!n.done && b++ < 4000) {
        const x = simBall(MODES[mode].rpb ?? 1.2, MODES[mode].pw ?? 0.05); n.add(Math.random() < 0.03 ? { wide: true } : x < 0 ? { wicket: true } : { runs: x }); faced++;
        if (/nets|pick/.test(mode) && b > 30) n.done = true;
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
{ const c = Object.assign(newCareer(), { tier: 1, form: 10, dropped: true }); sitOut(c, 'Them', 'T20'); assert(!c.dropped && c.match === 1 && c.form === 40); const e = Object.assign(newCareer(), { tier: 1, form: 10, match: 4, dropped: true }); e.form = 10; sitOut(e, 'Them', 'T20'); assert(e.match === 0 && e.season === 2); }
{ const c = upgradeCareer({ v: 2, style: 'leg', runs: 41, pos: 5, wkts: 3, log: ['Beat Them, T10: 41*, 0-39'], goals: [{ k: 'wkts', n: 1 }] }); assert(c.v === 3 && c.runs === 41 && c.pos === 4 && !('wkts' in c) && c.log[0] === 'Beat Them, T10: 41*' && c.goals.every(g => g.k !== 'wkts')); assert.equal(upgradeCareer({ runs: 1 }), null); }
// Careers, for batters of different ability. me: [runs a ball, chance out]
for (const [who, me] of [['poor', [0.6, 0.12]], ['fair', [1.2, 0.05]], ['good', [1.7, 0.025]]]) {
  let tiers = [0, 0, 0], faced = 0, wins = 0, goals = 0, dnb = 0, drops = 0, N = 120, seen = 0, runs = 0;
  for (let k = 0; k < N; k++) {
    let c = newCareer();
    for (let i = 0; i < 12; i++) {
      const f = fixture(c, 'club'); if (c.dropped) { drops++; sitOut(c, f.foe, 'x'); continue; }
      let g = new Game(f.mode, f.level, 'key', 'bat', { foe: f.foe, career: true, player: 'Me', part: { pos: c.pos }, goals: c.goals }), s = g.start(), guard = 0;
      while (!g.over && guard++ < 9) {
        let n = g.innings, b = 0;
        while (!n.done && b++ < 3000) {
          g.wait(); if (n.done) break; assert(n.mine); assert.equal(g.jump(), 0); assert(n.who === 'you' && !g.bowling); assert.equal(n.striker.n, 'Me'); faced++;
          const x = simBall(...me); n.add(Math.random() < 0.02 ? { wide: true } : x < 0 ? { wicket: true, how: 'b' } : { runs: x });
          const q = (l, z) => l.reduce((a, y) => a + y[z], 0); assert.equal(q(n.bats, 'r') + n.extras, n.runs); assert.equal(q(n.bowl, 'r'), n.runs); assert.equal(q(n.bats, 'b'), n.balls); assert.equal(n.bats.filter(y => y.out).length, n.wickets); assert(n.bats.filter(y => y.me).length <= 1);
          if (b === 5) { g = Game.load(JSON.parse(JSON.stringify(g.save()))); n = g.innings; }
        }
        assert(n.done); s = g.next(); assert(!/undefined|NaN/.test(JSON.stringify(s)), JSON.stringify(s));
      }
      assert(g.over); seen++; if (!g.card.some(x => x.who === 'you' && x.bats.some(y => y.me))) dnb++; const l = careerResult(c, g); assert(!/undefined|NaN/.test(l.join())); if (g.res > 0) wins++; c = JSON.parse(JSON.stringify(c)); assert(c.pos >= 0 && c.pos <= 4 && c.goals.length === 2 && fixture(c, 'legend').mode);
      if (k === 0 && i === 1) console.log(l);
    }
    tiers[c.tier]++; goals += c.goalsMet; runs += c.runs / Math.max(1, c.outs); assert(c.outs <= c.inns);
  }
  console.log(who, 'ends at', tiers.join('/'), 'balls faced', (faced / seen).toFixed(0), 'won', (wins / seen).toFixed(2), 'goals', (goals / seen).toFixed(2), 'did not bat', (dnb / seen).toFixed(2), 'dropped', drops, 'average', (runs / N).toFixed(0));
}
{ // three players: an over each in turn, saved and loaded halfway, ties go to another over each
  let ties = 0, short = 0; for (let k = 0; k < 400; k++) {
    let g = new Game('trio', 'club', 'all', 'both', { names: ['Ann', 'Bob', 'Cy'] }), scr = g.start(), order = [], n = 0; const runs = {}, balls = {};
    while (!g.over && n++ < 60) { const who = g.names[g.seat]; if (scr.title.startsWith('Tied')) ties++; order.push(who); if (n === 4) g = Game.load(g.save()); const m = g.innings; while (!m.done) { const w = Math.random() < 0.12, r = w ? 0 : [0, 1, 1, 2, 4, 6][Math.floor(Math.random() * 6)]; m.add({ runs: r, wicket: w, how: 'b' }); runs[who] = (runs[who] || 0) + r; balls[who] = (balls[who] || 0) + 1; } scr = g.next(); }
    const top = Math.max(...Object.values(runs)); if (order.slice(0, 3).join() !== 'Ann,Bob,Cy' || !g.over || !scr.end || runs[scr.title.replace(' wins!', '')] !== top || Object.values(runs).filter(r => r === top).length !== 1) throw Error(JSON.stringify([order, runs, scr])); if (order.length < 6) short++; if (g.card.length !== 3 || g.card.some((c, i) => c.runs !== (runs[g.names[i]] || 0))) throw Error('cards ' + JSON.stringify(runs));
  } console.log('three-way ok, ties', ties, 'finished early', short); if (!ties) throw Error('no ties seen'); }
console.log('ALL OK');
