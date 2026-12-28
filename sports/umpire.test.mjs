// node sports/umpire.test.mjs  every call the games can make has a recording. Needs tools/commentary.py's list, so run from the repo's top folder.
import assert from 'node:assert'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const src = fs.readFileSync(new URL('./umpire.js', import.meta.url), 'utf8').replace(/^import .*$/m, 'const booth = {}, browser = () => {};'), { lines } = await import('data:text/javascript,' + encodeURIComponent(src)), ix = {};
for (const l of execFileSync('python3', ['tools/commentary.py', 'list'], { encoding: 'utf8' }).split('\n')) { const [g, k, t] = l.split(' | '); if (g && g !== 'cricket') ((ix[g] ??= {})[k] ??= []).push([0, 1, t]); }
const ok = (g, ...ts) => { for (const t of ts) assert.ok(lines(t, ix[g]), `${g}: "${t}"`); };
const { Match } = await import('../tennis/score.js'); const m = new Match({ games: 3, names: ['You', 'Nico'] }); let n = 0; while (!m.over && n++ < 300) { const r = m.point(Math.random() < 0.5 ? 0 : 1); if (r === 'point' && !m.breaker && m.call()) ok('tennis', m.call(), `Out. ${m.call()}`, `Double fault. ${m.call()}`); }
ok('tennis', 'Game, set and match, Nico', 'Game and set, You', 'Game, Viktor', 'Fault', 'Let');
ok('baseball', 'Strike three. Out!', 'Ball four', 'Strike one', 'Strike two', 'Ball', 'Foul', 'Grand slam!', 'Home run!', 'Out!', 'Double play!', 'Single', 'Double', 'Triple', 'Ball game! You win!', 'Ball game.');
const { Match: TT } = await import('../tabletennis/score.js'); for (let k = 0; k < 40; k++) { const t = new TT({ names: ['You', 'Ollie'] }); let i = 0; while (!t.over && i++ < 300) { if (t.point(Math.random() < 0.5 ? 0 : 1) === 'point' && t.call()) ok('tabletennis', t.call()); } } ok('tabletennis', 'Game and match, You', 'Game, Ollie', 'Let');
for (let i = 0; i < 180; i++) ok('darts', String(i)); ok('darts', 'One hundred and eighty!', 'Bust', 'Game shot', 'Game shot, Nico', 'Game shot, you win', "Taz, you're up", 'You win!'); console.log('umpires ok');
