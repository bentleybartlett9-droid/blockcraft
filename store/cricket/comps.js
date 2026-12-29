// The Middle Stump Cup (sixteen sides, straight knock-out) and a series of five matches against one side. Rules only: no graphics in here.
import { LEVELS } from './physics.js';
import { MODES } from './formats.js';
import { CLUBS, NATIONS, HOMES, team } from './teams.js';
import { newTour, report, roundName, lastRound, settle as settleAgain } from './tour.js';
const pick = a => a[Math.floor(Math.random() * a.length)], mix = l => [...l].map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]), K = Object.keys(LEVELS), up = (l, n) => K[Math.max(0, Math.min(l === 'insane' ? 4 : 3, K.indexOf(l) + n))];
const mode = overs => ({ 5: 'five', 10: 't10', 20: 't20' })[overs];

// ---- the cup ----
export function newCup(o) { // o: { me, level, overs, open(id): is that ground open yet }
  const at = [['village', 'yard', 'orroroo', 'brokenhill'], ['adelaide', 'hobart', 'arena', 'scg'], ['gabba', 'perth', 'scg', 'adelaide'], ['mcg']].map(l => pick(l.filter(o.open)) || 'mcg');
  const T = newTour({ title: 'The Middle Stump Cup', kind: 'cup', size: 16, overs: o.overs, level: o.level, ground: 'mcg', people: [{ n: o.me }] }), twin = T.teams.find(q => q.h === undefined && q.n === o.me); if (twin) twin.n = pick(CLUBS.filter(n => !T.teams.some(q => q.n === n))); T.teams.find(q => q.h === 0).n = o.me; // names people type are kept short, but a club has its whole name
  return { k: 'cup', me: o.me, level: o.level, overs: o.overs, at, T, who: {}, path: [], won: null };
}
const mine = (C, g) => g && [g.a, g.b].some(i => i >= 0 && i !== null && C.T.teams[i].h === 0), foeOf = (C, g) => C.T.teams[C.T.teams[g.a].h === 0 ? g.b : g.a].n;
export function cupNext(C) { // the match you have to play next, or null if you are out or have won it
  const i = C.won === null ? C.T.games.findIndex(g => !g.r && mine(C, g) && g.a !== null && g.b !== null) : -1; if (i < 0) return null; const g = C.T.games[i], last = lastRound(C.T);
  return { i, k: g.k, foe: foeOf(C, g), mode: mode(C.overs), ground: C.at[g.k], level: up(C.level, g.k === last ? 1 : 0), heat: 0.015 * g.k, round: name(roundName(C.T, g.k)), final: g.k === last };
}
const name = r => ({ 'Round 1': 'First round', Final: 'Final', 'Semi-finals': 'Semi-final', 'Quarter-finals': 'Quarter-final' })[r] || r;
export const cupRound = (C, k) => k === 0 ? 'First round' : roundName(C.T, k);
const sideOf = (game, who) => { const c = game.card.filter(q => q.who === who); return [c.reduce((n, q) => n + q.runs, 0), c.filter(q => !q.so).reduce((n, q) => n + q.wkts, 0), c.filter(q => !q.so).reduce((n, q) => n + q.balls, 0)]; };
export function cupDone(C, game) { // returns lines for the result page
  const n = cupNext(C); if (!n) return []; const g = C.T.games[n.i], a = C.T.teams[g.a].h === 0, you = sideOf(game, 'you'), foe = sideOf(game, 'foe'); if (you[0] === foe[0]) you[0]++; // cannot happen: a cup match has a super over
  report(C.T, n.i, a ? { a: you, b: foe } : { a: foe, b: you }); tally(C.who, game, C.me, n.foe); const won = you[0] > foe[0]; C.path.push({ foe: n.foe, won, you: you.slice(0, 2), them: foe.slice(0, 2), round: n.round });
  if (won && n.final) C.won = true; else if (!won) { C.won = false; for (let i = 0; i < 9 && C.T.champ === null; i++) finishRest(C); }
  return C.won ? [`${C.me} win the Middle Stump Cup! Sixteen sides, and you are the last one standing.`] : won ? [`You are through. Next: the ${cupNext(C).round.toLowerCase()} against ${cupNext(C).foe}.`] : [`Out in the ${n.round.toLowerCase()}. ${C.T.champ !== null ? `${C.T.teams[C.T.champ].n} went on to win it.` : ''}`];
}
function finishRest(C) { for (const t of C.T.teams) delete t.h; settleAgain(C.T); } // you are out, so the rest of it plays itself

// ---- a five-match series ----
const HOMEG = ['mcg', 'scg', 'gabba', 'adelaide', 'perth', 'hobart', 'arena'], BUSH = ['village', 'orroroo', 'brokenhill', 'yard'];
export function newSeries(o) { // o: { me, side, foe, mode, level, open }
  const foe = o.foe && o.foe !== '*' ? o.foe : pick((o.foe === '*' || NATIONS.includes(o.side) ? NATIONS : CLUBS).filter(n => n !== o.side)), land = HOMES[foe], base = mix([...HOMEG, ...(land ? [] : BUSH)].filter(o.open)), at = [0, 1, 2, 3, 4].map(i => land && i % 2 ? land : base[i % base.length]);
  return { k: 'series', me: o.me, foe, mode: o.mode, level: o.level, at, sky: at.map((_, i) => i && Math.random() < 0.3 ? 'cloud' : 'sun'), res: [], who: {}, first: Math.random() < 0.5 };
}
export const tallyOf = S => [S.res.filter(r => r.w > 0).length, S.res.filter(r => r.w < 0).length], over = S => S.res.length >= 5;
export function seriesNext(S) { if (over(S)) return null; const i = S.res.length, [a, b] = tallyOf(S); return { i, foe: S.foe, mode: S.mode, ground: S.at[i], sky: S.sky[i], level: S.level, heat: 0.012 * a, youFirst: undefined, line: i === 4 && a === b ? 'It all comes down to this one' : a >= 3 || b >= 3 ? 'The series is won, but there is pride to play for' : a === 2 && b < 2 || a - b === 2 ? 'Win this and the series is yours' : b === 2 && a < 2 || b - a === 2 ? 'Lose this and the series is gone' : i ? a === b ? 'All square' : a > b ? 'You are in front' : 'You are behind' : 'The first of five' }; }
function tally(who, game, me, foe) { // what everybody did, for the tables
  for (const c of game.card) { if (c.so) continue; for (const b of c.bats || []) if (b.b || b.out) { const q = get(who, b.n, c.who === 'you' ? me : foe, c.who === 'you'); q.r += b.r; q.i++; if (b.r > q.hs) q.hs = b.r; } for (const b of c.bowl || []) if (b.b) { const q = get(who, b.n, c.who === 'you' ? foe : me, c.who !== 'you'); q.w += b.w; q.rc += b.r; } }
}
const get = (who, n, t, us) => who[(us ? '1' : '0') + n] ??= { n, t, us, r: 0, i: 0, hs: 0, w: 0, rc: 0 };
export const bestBats = who => Object.values(who).filter(q => q.i).sort((a, b) => b.r - a.r || a.i - b.i), bestBowls = who => Object.values(who).filter(q => q.w).sort((a, b) => b.w - a.w || a.rc - b.rc);
const value = q => q.r + q.w * 22;
export const starOf = who => Object.values(who).sort((a, b) => value(b) - value(a))[0];
export function starIn(game, me, foe) { const w = {}; tally(w, game, me, foe); const s = starOf(w); return s ? { n: s.n, us: s.us, t: [s.r ? `${s.r} runs` : '', s.w ? `${s.w} wicket${s.w === 1 ? '' : 's'}` : ''].filter(Boolean).join(', ') } : null; }
export function seriesDone(S, game) {
  if (over(S)) return []; tally(S.who, game, S.me, S.foe); const w = Math.sign(game.res || 0), pom = starIn(game, S.me, S.foe); S.res.push({ w, you: sideOf(game, 'you').slice(0, 2), them: sideOf(game, 'foe').slice(0, 2), pom }); const [a, b] = tallyOf(S), out = [];
  if (pom) out.push(`Player of the match: ${pom.n}, ${pom.t}.`); if (over(S)) { const s = starOf(S.who); out.push(a > b ? `You win the series ${a}-${b}!` : a < b ? `${S.foe} win the series ${b}-${a}.` : `The series ends level, ${a}-${b}.`, s ? `Player of the series: ${s.n}, ${s.r} runs${s.w ? ` and ${s.w} wickets` : ''}.` : ''); S.won = Math.sign(a - b); } else out.push(a === b ? `${a}-${b} after ${S.res.length}. All square.` : a > b ? `You lead the series ${a}-${b}.` : `${S.foe} lead the series ${b}-${a}.`); return out.filter(Boolean);
}
export const trophyName = S => { const short = n => team(n)?.land ? n : String(n).split(' ').at(-1); return `The ${short(S.me)} and ${short(S.foe)} Shield`; };
export const SERIES_MODES = ['t20', 't10', 'five', 'odi', 'test'].filter(k => MODES[k]);
