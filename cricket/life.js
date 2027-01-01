// The life around the matches of a career: contracts, team-mates, rivals, the captaincy, awards night, records, tours and the World Cup.
// Rules only: no graphics in here. career.js calls these, and the pages are in lifepage.js.
import { newFaces } from './names.js';
import { HOMES, team } from './teams.js';
import { england, urnOn, moneyOn } from './epic.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], cap = (v, a, b) => Math.min(b, Math.max(a, v)), sum = a => a.reduce((x, y) => x + y, 0), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const DASH = 'Dash Holloway'; // the other young batter everybody talks about. Wherever you go, he turns up too
const HOME = 'Australia', ENOUGH = [15, 20, 30, 40], WANT = [30, 45, 65, 60]; // a poor season, and a very good one
const freshYear = () => ({ m: 0, w: 0, inns: 0, outs: 0, r: 0, b: 0, f: 0, s: 0, hs: 0, no: false, fif: 0, hun: 0 });

export function grow(c) { // everything a career needs that older ones do not have yet
  c.pay ??= makePay(c.tier, 0); c.mates ??= {}; c.vs ??= {}; c.hist ??= []; c.shelf ??= []; c.tours ??= {}; c.wc ??= 0; c.years ??= 0; c.cap ??= false; c.capped ??= c.cap ? 1 : 0; c.spirit ??= 50; c.plan ??= { first: 'bat', bat: 'steady', bowl: 'steady' }; c.trips ??= []; c.clubs ??= c.club ? [c.club] : [];
  c.rec ??= { top: c.inns ? [{ r: c.high, no: c.highNo, foe: '', s: 0 }] : [], six: c.most ? { n: c.most, foe: '' } : null, rate: null, run: 0, best: 0 }; c.yr ??= { ...freshYear(), m: c.match || 0, w: c.me?.w || 0, inns: c.made?.length || 0, outs: c.made?.length || 0, r: sum(c.made || []), hs: Math.max(0, ...(c.made || [])) };
  if (!c.race?.length) { newRace(c); for (let i = 0; i < (c.match || 0); i++) raceOn(c, 't20'); } return c;
}

// ---------- contracts ----------
const WAGE = [6, 9, 13, 17], BONUS = [10, 16, 22, 28];
export const makePay = (tier, kind = 0, k = 1) => kind ? { w: Math.round(WAGE[tier] * 0.9 * k), f: Math.round(BONUS[tier] * 2 * k), y: 2 } : { w: Math.round(WAGE[tier] * 1.3 * k), f: Math.round(BONUS[tier] * k), y: 1 };
export const payText = p => [`${p.w} coins a match`, `${p.f} more for every fifty`, many(p.y, 'season')];
export function joinClub(c, club, pay) { c.pay = pay || makePay(c.tier, 0); c.years = 0; c.cap = false; c.spirit = 50; delete c.talks; delete c.lead; if (club && !c.clubs.includes(club)) c.clubs.push(club); }
export function talks(c, runs) { const k = runs >= WANT[c.tier] ? 1.25 : runs >= ENOUGH[c.tier] + 8 ? 1.1 : 0.95, p = c.pay; c.talks = { w: Math.max(WAGE[c.tier], Math.round(p.w * k)), f: Math.max(BONUS[c.tier], Math.round(p.f * k)), y: 2, runs, said: '' }; }
export const nerve = c => cap((c.talks.runs - ENOUGH[c.tier]) / (WANT[c.tier] * 1.25 - ENOUGH[c.tier]), 0.1, 0.9); // how likely they are to pay more
export function haggle(c) { // once only, and it can go wrong
  const t = c.talks; if (!t || t.said) return; if (Math.random() < nerve(c)) { t.w = Math.round(t.w * 1.25); t.f = Math.round(t.f * 1.25); t.good = true; t.said = pick(['They looked at each other, and then they paid up.', 'The president sighed and found a bigger pen.', '"Fine. But you are bringing the oranges."']); }
  else { t.w = Math.max(5, Math.round(t.w * 0.85)); t.said = pick(['They laughed. Then they took a bit off.', '"We were being kind the first time." The offer went down.', 'Somebody coughed. The number got smaller.']); }
}
export function agree(c) { if (!c.talks) return; const { w, f, y } = c.talks; c.pay = { w, f, y }; delete c.talks; }

// ---------- team-mates ----------
export function addMates(c, cards) { // what everybody else did in this match
  for (const k of cards) if (!k.so) { if (k.who === 'you') for (const b of k.bats || []) { if (b.me || !(b.b || b.out)) continue; const q = mate(c, b.n); q.inns++; q.r += b.r; if (!b.out) q.no++; q.hs = Math.max(q.hs, b.r); } else for (const b of k.bowl || []) if (b.b) { const q = mate(c, b.n); q.w += b.w; q.wr += b.r; } }
}
const mate = (c, n) => c.mates[n] ??= { r: 0, inns: 0, no: 0, hs: 0, w: 0, wr: 0 };
export const eleven = (c, name, side, pos) => { const l = newFaces((team(side)?.eleven || '').split(',').filter(Boolean), side + c.season); l.splice(pos, 0, name); l.length = Math.min(11, l.length); return l.map((n, i) => ({ n, me: i === pos, i, ...(i === pos ? { r: c.yr.r, inns: c.yr.inns, no: c.yr.inns - c.yr.outs, hs: c.yr.hs, w: 0, wr: 0 } : c.mates[n] || { r: 0, inns: 0, no: 0, hs: 0, w: 0, wr: 0 }) })); };
export const skipper = (c, side) => (team(side)?.eleven || 'The captain').split(',')[2]; // who leads when you do not

// ---------- the race for the most runs in the league ----------
const BASE = [18, 25, 33, 35];
export function newRace(c) { const l = [...(c.foes || [])].sort(() => Math.random() - 0.5), out = []; if (!l.length) { c.race = []; return; } out.push({ n: DASH, t: l[0].n, k: 1.12, r: 0, s: 0, i: 0 }); for (const f of l.slice(1, 8)) { const q = (team(f.n)?.eleven || 'Somebody').split(','); out.push({ n: pick(q.slice(0, 4)), t: f.n, k: rnd(0.8, 1.15), r: 0, s: 0, i: 0 }); } c.race = out; }
export function raceOn(c, mode) { for (const q of c.race || []) for (let i = 0; i < (mode === 'test' ? 2 : 1); i++) { const r = Math.min(170, Math.round(-Math.log(1 - Math.random() * 0.995) * BASE[c.tier] * q.k)); q.r += r; q.i++; q.s += Math.round(r / 22 * rnd(0.5, 1.5)); q.last = r; } }
export const runTable = (c, name) => [...(c.race || []).map(q => ({ ...q })), { n: name, me: true, r: c.yr.r, s: c.yr.s, i: c.yr.inns }].sort((a, b) => b.r - a.r || (b.me ? 1 : -1));
export const dashAt = c => c.race?.find(q => q.n === DASH);

// ---------- bowlers who remember you ----------
export function meet(c, bowl, club) { // bowl: everyone who bowled to you in this match: { n, st, me: { b, r, w } }
  for (const q of bowl) { if (!q.me?.b) continue; const v = c.vs[q.n] ??= { c: club, st: q.st, b: 0, r: 0, w: 0, m: 0 }; v.c = club; v.st = q.st; v.b += q.me.b; v.r += q.me.r; v.w += q.me.w; v.m++; v.last = [q.me.r, q.me.w]; }
  const all = Object.keys(c.vs); if (all.length > 70) for (const n of all.sort((a, b) => heat(c.vs[a]) - heat(c.vs[b])).slice(0, all.length - 70)) delete c.vs[n];
}
const heat = v => v.w * 22 + v.r * 0.7 + v.m * 2;
export const mood = v => v.w >= 2 && v.r / v.w < 22 ? ['He has your number', -1] : v.r >= 40 && v.r / Math.max(1, v.w) >= 30 ? ['You own him', 1] : v.w > 1 || v.m > 2 ? ['Honours even', 0] : ['Just getting started', 0];
export const rivals = (c, n = 6) => Object.entries(c.vs).map(([k, v]) => ({ n: k, ...v })).sort((a, b) => heat(b) - heat(a)).slice(0, n);
export function remembers(c, n) { // what he has to say when he comes on to bowl, or nothing if he does not know you
  const v = c.vs?.[n]; if (!v) return ''; const [r, w] = v.last || [0, 0];
  if (w) return pick([`He got you last time, for ${r}`, `"Remember me?" He got you out last time`, `He has got you ${v.w === 1 ? 'once' : v.w === 2 ? 'twice' : v.w + ' times'} now, and he wants more`]); if (r >= 15) return pick([`You hit him for ${r} last time. He has not forgotten`, `He still owes you for those ${r} runs`]);
  return v.w ? `He has got you out ${v.w === 1 ? 'once' : v.w === 2 ? 'twice' : v.w + ' times'}` : v.m > 1 ? `You have faced him ${v.m} times. ${v.r} runs, never out` : '';
}
export const edge = (c, n) => { const v = c.vs?.[n]; return !v ? 1 : mood(v)[1] < 0 ? 1.02 : v.last?.[0] >= 15 ? 1.015 : 1; }; // he runs in that bit harder at you
export function follow(c) { // you change leagues, and the one who gets you out most changes with you
  const q = rivals(c, 12).find(v => v.w >= 2 && !c.foes.some(f => f.n === v.c)); c.tail = q && c.foes.length > 3 ? { n: q.n, st: q.st, t: c.foes[3].n } : null; return c.tail;
}

// ---------- the captaincy ----------
export const NEED = [22, 32, 48, 45]; // your average over a season, to be asked
export const PLANS = { bat: { attack: ['Go hard', 'More runs, more wickets', 1.14], steady: ['Bat normally', 'No risks, no fuss', 1], block: ['Bat time', 'Slower, but harder to get out', 0.86] }, bowl: { attack: ['Attack', 'More wickets, but it leaks runs', 1.13, 1.1], steady: ['Normal field', 'A bit of both', 1, 1], tight: ['Keep it tight', 'Fewer runs, and fewer wickets', 0.9, 0.9] } };
export function lead(c, yes) { delete c.lead; if (!yes) return; c.cap = true; c.capped++; c.spirit = 55; c.news = { head: 'NEW SKIPPER', sub: 'Our batter gets the armband. The first job is picking who brings the oranges.' }; }
export const spiritWord = v => v >= 75 ? 'They would run through a wall' : v >= 55 ? 'Happy camp' : v >= 35 ? 'A bit quiet' : 'Grumbling';
export function orders(c) { if (!c.cap) return null; const p = c.plan, k = 0.95 + c.spirit / 1000; return { bat: PLANS.bat[p.bat][2] * k, r: PLANS.bowl[p.bowl][2] / k, w: PLANS.bowl[p.bowl][3] * k }; } // for the balls you are not facing yourself
export const toss = c => !c.cap ? undefined : Math.random() < 0.5 ? c.plan.first === 'bat' : Math.random() < 0.5; // win it, and it is your call

// ---------- records ----------
export function noteMatch(c, m, o) { // o: { won, foe, mode, trip }
  const y = c.yr, R = c.rec, s = c.season; if (!o.trip) { y.m++; if (o.won) y.w++; } if (o.big) { y.r += m.runs; y.b += m.balls; y.f += m.fours; y.s += m.sixes; if (c.cap) c.spirit = Math.round(cap(c.spirit + (o.won ? 6 : -5), 0, 100)); return; } // a big moment is only the end of an innings
  for (const i of m.inns) { if (!o.trip) { y.inns++; if (i.out) y.outs++; if (i.r > y.hs || (i.r === y.hs && !i.out)) { y.hs = i.r; y.no = !i.out; } if (i.r >= 100) y.hun++; else if (i.r >= 50) y.fif++; } R.top.push({ r: i.r, no: !i.out, b: i.b, foe: o.foe, s, mode: o.mode }); if (i.b >= 15) { const n = Math.round(i.r / i.b * 100); if (!R.rate || n > R.rate.n) R.rate = { n, r: i.r, b: i.b, foe: o.foe, s }; } }
  if (!o.trip) { y.r += m.runs; y.b += m.balls; y.f += m.fours; y.s += m.sixes; } R.top = R.top.sort((a, b) => b.r - a.r || (b.no ? 1 : 0) - (a.no ? 1 : 0)).slice(0, 5); if (m.sixes && m.sixes > (R.six?.n || 0)) R.six = { n: m.sixes, foe: o.foe, s }; R.run = o.won ? (R.run || 0) + 1 : 0; R.best = Math.max(R.best || 0, R.run);
  if (c.cap) c.spirit = Math.round(cap(c.spirit + (o.won ? 6 : -5), 0, 100));
}

// ---------- the end of a season: a line in the history book, and a night out in a bow tie ----------
const SILLY = [['Best Afternoon Tea', 'four plates of sandwiches'], ['Loudest Appeal', 'heard in the next town'], ['Worst Haircut', 'cut it on the bus'], ['Sleepiest Fielder', 'missed two overs'], ['Best Excuse', '"the sun was in my ear"'], ['Muddiest Trousers', 'had to be hosed down'], ['Longest Shower', 'the hot water ran out in March']];
export function closeYear(c, o) { // o: { club, name, place, champ, cut }
  const y = c.yr, T = runTable(c, o.name), avg = c.made?.length ? Math.round(sum(c.made) / c.made.length * 10) / 10 : 0, got = [], items = [];
  const add = (id, title, l, unit, coins) => { const top = l.slice(0, 3), you = !!top[0]?.me; if (!top.length) return; items.push({ id, title, noms: top.map(q => [q.n, `${q.v} ${unit}`, q.t || '', !!q.me]), you, coins }); if (you) { got.push(title); c.shelf.push({ id, t: title, s: c.season, tier: c.tier }); } };
  add('runs', 'Most Runs in the League', T.map(q => ({ ...q, v: q.r })), 'runs', 60);
  add('sixes', 'Biggest Hitter', [...T].sort((a, b) => b.s - a.s || (b.me ? 1 : -1)).map(q => ({ ...q, v: q.s })), 'sixes', 30);
  add('club', `${o.club} Player of the Year`, [{ n: o.name, me: true, v: y.r }, ...Object.entries(c.mates).map(([n, q]) => ({ n, v: q.r + q.w * 15 }))].sort((a, b) => b.v - a.v), 'points', 40);
  if (c.cap) { const rest = [...c.foes].sort((a, b) => b.pts - a.pts).slice(0, 2).map(f => ({ n: skipper(c, f.n), t: f.n, v: f.w })); add('captain', 'Captain of the Year', [{ n: o.name, me: true, v: c.me.w + (o.champ ? 1 : 0) }, ...rest].sort((a, b) => b.v - a.v || (b.me ? 1 : -1)), 'wins', 40); }
  const l = (team(o.club)?.eleven || 'Somebody').split(','), [t, why] = pick(SILLY), who = pick(l); items.push({ id: 'silly', title: t, noms: [[who, why, '', false]], you: false, coins: 0 });
  c.night = { s: c.season, tier: c.tier, club: o.club, items, at: 0, shown: false }; c.beat = (c.beat || 0) + (y.r > (dashAt(c)?.r || 0) ? 1 : 0);
  c.hist.push({ s: c.season, club: o.club, t: c.tier, m: y.m, w: y.w, i: y.inns, o: y.outs, r: y.r, hs: y.hs, no: y.no, fif: y.fif, hun: y.hun, six: y.s, avg, p: o.place, champ: !!o.champ, cap: c.cap, aw: got.length }); if (c.hist.length > 40) c.hist.shift(); if (y.r > (c.rec.year?.r || 0)) c.rec.year = { r: y.r, s: c.season, club: o.club };
}
export const SPEECH = [['Thank the team', c => { c.spirit = Math.min(100, c.spirit + 8); c.form = Math.min(100, c.form + 4); return 'Short and kind. Somebody at the back cried into a sausage roll.'; }], ['Thank yourself', c => { c.form = Math.min(100, c.form + 8); c.spirit = Math.max(0, c.spirit - 6); return 'Eleven minutes. You thanked your left elbow twice. You feel wonderful.'; }]];
export function nightOn(c, i) { // open the envelope, then the next award, and a few words at the end if you won something
  const n = c.night; if (!n) return; const q = n.items[n.at]; if (n.done) { delete c.night; return; }
  if (!n.shown) { n.shown = true; if (q.you) c.coins += q.coins; return; } if (n.at < n.items.length - 1) { n.at++; n.shown = false; return; }
  if (n.items.some(z => z.you) && i !== undefined) n.said = SPEECH[i][1](c); n.done = true;
}

// ---------- tours, and the World Cup ----------
export const LANDS = Object.keys(HOMES).filter(n => n !== HOME); // a tour is three matches, all at their place
const NEAR = [['Ireland', 'New Zealand', 'Zimbabwe'], ['Bangladesh', 'Ireland', 'New Zealand', 'Sri Lanka', 'Zimbabwe'], null, null], GROUNDS = ['mcg', 'eden', 'lords', 'table', 'lahore', 'scg', 'palm', 'alps'];
export function invite(c, runs, was) { // between two seasons. ask: you have not said yes yet
  const S = c.season, last = c.hist.at(-1); if (S % 2 === 1 && (c.tier === 3 || (was >= 1 && runs >= WANT[was]))) { // season 2, 4, 6 has just ended
    const l = [...LANDS].sort(() => Math.random() - 0.5), g = [...GROUNDS].sort(() => Math.random() - 0.5); c.trip = { ask: true, cup: true, call: c.tier < 3, side: HOME, at: 0, w: 0, res: [], ms: l.slice(0, 5).map((foe, i) => ({ foe, ground: i === 4 ? 'mcg' : g[i], title: i < 3 ? `World Cup, match ${i + 1} of 3` : i === 3 ? 'World Cup semi-final' : 'World Cup final' })) }; return;
  }
  if (c.tier < 3 && S % 2 === 1) return; if (c.tier === 3 && c.urn && S - (c.urn.last ?? -9) >= 4) { c.urn.last = S; england(c); return; } const land = pick((NEAR[c.tier] || LANDS).filter(n => n !== c.trips.at(-1)?.land)); c.trip = { ask: true, land, at: 0, w: 0, res: [], ms: [1, 2, 3].map(i => ({ foe: land, ground: HOMES[land], title: `Tour of ${land}, match ${i} of 3` })) };
}
export const away = c => !!c.trip && !c.trip.ask, leg = c => away(c) ? c.trip.ms[c.trip.at] : null;
export function go(c, yes) { if (!c.trip) return; if (yes) { c.trip.ask = false; return; } c.trip = null; }
export function tripOn(c, res, out) { // another match of it has been played
  const t = c.trip; t.res.push(res); if (res > 0) t.w++; t.at++; let over = false, won = false;
  if (t.urn || t.money) { const q = (t.urn ? urnOn : moneyOn)(c, t, res, out); if (q) { over = true; won = q.won; } }
  else if (t.cup) {
    if (t.at === 3) { if (t.w >= 2) out.push(`${many(t.w, 'win')} from three. You are in the World Cup semi-final!`); else if (t.w === 1 && Math.random() < 0.4) out.push('One win, but you squeeze through on run rate. Into the semi-final!'); else { over = true; out.push('Not enough wins. The World Cup goes on without you.'); } }
    else if (t.at > 3) { if (res <= 0) { over = true; out.push(t.at === 4 ? 'Beaten in the World Cup semi-final. So close.' : 'Beaten in the World Cup final. Second best in the world.'); } else if (t.at === 5) { over = won = true; } else out.push('You are in the World Cup final!'); }
    if (won) { c.wc++; c.shelf.push({ id: 'wc', t: 'World Cup', s: c.season - 1, tier: 3 }); out.push('You have won the World Cup!'); }
  } else if (t.at >= 3) { over = true; won = t.w >= 2; const l = t.res.filter(r => r < 0).length; out.push(won ? `You win the tour of ${t.land}, ${t.w}-${l}!` : t.w === l ? `The tour of ${t.land} ends level.` : `You lose the tour of ${t.land}, ${l}-${t.w}.`); if (won) { c.tours[t.land] = (c.tours[t.land] || 0) + 1; c.shelf.push({ id: 'tour', t: `Tour of ${t.land}`, s: c.season - 1, tier: c.tier, land: t.land }); } }
  if (over) { c.trips.push({ cup: !!t.cup, ...(t.urn ? { urn: 1 } : t.money ? { money: t.side } : {}), land: t.land || '', won, w: t.w, n: t.res.length, s: c.season - 1 }); c.trip = null; } return { over, won };
}
export const newYear = c => { c.yr = freshYear(); c.mates = {}; newRace(c); };
