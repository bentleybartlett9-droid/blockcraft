import assert from 'node:assert';
const box = new Map([['middleStump2', JSON.stringify({ name: 'Ben', career: { runs: 41 } })]]); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k) };
let s = await import('./saves.js'); assert.equal(s.load().career.runs, 41); s.store({ ...s.load() }); assert.equal(s.users()[0].name, 'Ben'); // an old save belongs to the first person
const id = s.addUser('Tarrant'); assert.equal(s.users().length, 2); assert.equal(s.users().find(u => u.on).name, 'Ben');
assert(s.pickUser(id)); assert.deepEqual(s.load(), { name: 'Tarrant' }); s.store({ name: 'Tarrant', hand: 'left', career: { runs: 7 } });
s = await import('./saves.js?again'); assert.equal(s.users().find(u => u.on).name, 'Tarrant'); assert.equal(s.load().hand, 'left'); // remembers who was playing
assert(!s.dropUser(id), 'not the one playing'); s.pickUser(''); assert.equal(s.load().career.runs, 41); assert(s.dropUser(id)); assert(![...box.keys()].some(k => k.endsWith(id))); assert(!s.dropUser(''));
for (let i = 0; i < 9; i++) s.addUser('P' + i); assert.equal(s.users().length, s.MAX_USERS);
box.set('middleStumpUsers', '{broken'); s = await import('./saves.js?broken'); assert.equal(s.users().length, 1); assert.equal(s.load().career.runs, 41);
box.set('middleStump2', '[1]'); assert.deepEqual(s.load(), {}); console.log('ALL OK');
