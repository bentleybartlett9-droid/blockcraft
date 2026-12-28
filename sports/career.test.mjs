import assert from 'node:assert/strict';
import { newCareer, fixture, result, table, place, person } from './career.js';
let s = 7; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
const spec = { tiers: [['Local club', 0, 1], ['League', 1, 2], ['State', 2, 3], ['National', 3, 4]].map(([name, from, to]) => ({ name, from, to, len: 'a', venue: 'x' })).concat({ name: 'World final', cup: true, from: 3, to: 4, venue: 'y' }), final: [['Quarter-final', 'a'], ['Semi-final', 'a'], ['Final', 'b']], make: (r, t, i, tier) => ({ name: person(r, tier), kind: 'umpire', about: '' }), goals: () => [{ k: 'a', n: 1, text: 'a' }, { k: 'b', n: 1, text: 'b' }] };
const sum = c => c.foes.reduce((a, f) => a + f.won, 0) + c.w;
{ // win everything: up a step each season, and champion after 16 league matches and 3 finals
  const c = newCareer(spec, rand); for (let i = 0; i < 19; i++) { const f = fixture(c, spec); assert.ok(f.foe && f.len); assert.equal(f.cup, i >= 16); const l = result(c, spec, true, [true, false], rand); assert.ok(l.length); JSON.parse(JSON.stringify(c)); }
  assert.equal(c.titles, 1); assert.equal(c.tier, 4); assert.equal(c.at, 0); assert.equal(c.foes[0].boost, 1); assert.equal(c.played, 19); }
{ // lose everything: never stuck, never dropped, always another match
  const c = newCareer(spec, rand); for (let i = 0; i < 40; i++) result(c, spec, false, [false, false], rand); assert.equal(c.tier, 0); assert.equal(c.season, 11); }
{ // by the end of a league everybody has played everybody
  const c = newCareer(spec, rand); for (let i = 0; i < 3; i++) result(c, spec, true, [false, false], rand); assert.equal(sum(c), 3 + 4); assert.equal(table(c).length, 5); assert.ok(place(c) <= 2); const names = c.foes.map(f => f.name.split(' ')[1]); assert.equal(new Set(names).size, 4); assert.equal(new Set(c.foes.map(f => f.id)).size, 4); }
{ // how often do you go up? Three wins of four nearly always, two wins about half the time, one win hardly ever
  const go = w => { let up = 0; for (let k = 0; k < 2000; k++) { const c = newCareer(spec, rand); const g = [...Array(4)].map((_, i) => i < w).sort(() => rand() - 0.5); for (const q of g) result(c, spec, q, [rand() < 0.5, rand() < 0.5], rand); up += c.tier; } return up / 2000; }; const o = [1, 2, 3, 4].map(go); console.log('go up with 1, 2, 3, 4 wins:', o.map(v => v.toFixed(2)).join(' ')); assert.ok(o[0] < 0.2 && o[1] > 0.2 && o[2] > 0.8 && o[3] === 1, o.join()); }
console.log('career ok');
