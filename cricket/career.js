// Career: one batter's life in cricket. You start in the village with the worst bat there is, and spend what you earn on your player and your kit.
// Rules only: no graphics in here. The pages are in careerpage.js.
import { LEVELS } from './physics.js';
import { MODES, goalText, goalDone, myMatch } from './formats.js';
import { CLUBS, HOMES, LEAGUES, NATIONS } from './teams.js';
import * as L from './life.js';
import * as E from './epic.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], cap = (v, a, b) => Math.min(b, Math.max(a, v)), s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const TIERS = ['Village league', 'City league', 'State league', 'National team'], FINALS = ['Village final', 'City final', 'State final', 'World final'], SIDES = 9, ROUNDS = SIDES; // ten sides in a season, and you play each of the others once: nine matches, and the final makes ten
const SEASON = [['t10', 't10', 't20', 't10', 't20', 't10', 't20', 't10', 't20'], ['t20', 't10', 't20', 'odi', 't20', 't10', 't20', 't10', 't20'], ['t20', 'odi', 't20', 'test', 't20', 't10', 't20', 'odi', 't20'], ['odi', 't20', 'test', 'odi', 'test', 't20', 'odi', 't20', 'test']];
const VENUES = [ // each league has four grounds of its own (cricket/leagues.js), and the season goes round them
  ['windmill', 'silos', 'jetty', 'showground'], ['railway', 'harbourside', 'watertower', 'clocktower'], ['pineridge', 'dockyard', 'redrock', 'balloon'], ['crown', 'sunburst', 'wattle', 'dome']].map(g => [0, 1, 2, 3, 0, 1, 2, 3, 0, 3].map(i => g[i]));
const modeAt = c => c.bye && !c.bye.played ? c.tests ? 'test' : 't20' : L.leg(c) ? c.trip.urn || (c.tests && !c.trip.cup && !c.trip.money) ? 'test' : 't20' : c.big ? c.big.k === 'save' ? 'test' : 't20' : c.tests ? 'test' : c.match >= ROUNDS ? 't20' : SEASON[c.tier][c.match], placeAt = c => VENUES[c.tier][Math.min(c.match, ROUNDS)];
const HOME = 'Australia', FOES = [...LEAGUES, NATIONS.filter(n => n !== HOME)]; // all 50 clubs, and then the world
const EASY = [['medium', 'off', 'swing', 'leg', 'medium'], null, null, null]; // village bowling is village bowling
const PAR = { t10: 14, t20: 20, odi: 30, test: 50 }, ORDER = [1.15, 1.15, 1.05]; // a fair match in runs, and what is asked of you for going in first, second or third
export const FIRST_POS = 0; // the first batter, who faces the first ball
export const placeOf = () => { const r = Math.random(); return r < 0.7 ? 0 : r < 0.86 ? 1 : 2; }; // mostly that is you. Now and then you go in second or third
export const formWord = f => f >= 80 ? 'On fire' : f >= 60 ? 'In great form' : f >= 45 ? 'Steady' : f >= 28 ? 'Struggling' : 'Out of form';
export const goesIn = i => ['You bat first and face the first ball.', 'You bat second, at the other end.', 'You bat third, when the first wicket falls.'][i], nth = i => ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'][i];

// ---------- your player ----------
export const SKILLS = { power: ['Power', 'The ball goes further'], timing: ['Timing', 'A bigger middle on every bat'], running: ['Running', 'Quicker between the wickets'], eye: ['Eye', 'The ball seems to come slower'] }, TOP = 10;
export const skillCost = lv => 80 + lv * 60 /* a lesson. The nets are free */, stars = lv => Math.min(99, Math.round(45 + lv * 5.4)), overall = c => Math.round(Object.keys(SKILLS).reduce((a, k) => a + stars(c.skill[k]), 0) / 4);
export function train(c, k) { const lv = c.skill[k], p = skillCost(lv); if (lv >= TOP || c.coins < p) return false; c.coins -= p; c.skill[k]++; honours(c); return true; }
// Bats: what each one costs, and how far you have to have come. The Trophy cannot be bought.
export const SHOP = { op: [0, 0], shed: [100, 0], kid: [320, 0], net: [520, 0], club: [710, 0], sunday: [1160, 0], magpie: [1320, 1], river: [1880, 1], dingo: [2120, 1], kelpie: [2380, 1], brumby: [3500, 2], southern: [4380, 3], legendb: [6380, 3], hand: [200, 0], garage: [600, 0], colt: [920, 0], gum: [1480, 1], thunder: [2000, 1], dust: [2500, 2], comet: [4000, 2], ironbark: [5750, 3], rico: [450, 0], classic: [800, 0], taped: [1050, 0], louis: [1250, 1], touch: [1400, 1], long: [1550, 1], night: [1750, 1], reach: [2000, 1], nichols: [2250, 1], slogger: [2750, 2], hannah: [3000, 2], power: [3250, 2], big: [3750, 2], tarrant: [4750, 3], bentley: [7000, 3], trophy: [-1, 0], bentley2: [18000, 3], hartley2: [14000, 3], spot: [6000, 2], hartleyw: [20, 0],
  plastic: [350, 0], paling: [400, 0], thong: [750, 1], snag: [900, 1], scott: [1200, 1], hartley: [1620, 2], billy: [1620, 2], saturday: [2000, 2] };
// In a career every bat is a step up on the op shop one, not a leap: each has only part of what it has in the other games. Nothing here changes the bat's shape, so what you see is still what hits the ball.
const WORST = { power: 0.82, sweet: 0.64 }, PART = { power: 0.5, sweet: 0.35 }; export const careerBat = b => ({ power: WORST.power + (b.power - WORST.power) * PART.power, sweet: WORST.sweet + (b.sweet - WORST.sweet) * PART.sweet });
export const BALLS = {
  match: { name: 'Match Ball', blurb: 'The normal red one.', price: 0, tier: 0, col: 0xe0202c, glow: 0x8a0f18 },
  pink: { name: 'Pink Ball', blurb: 'Bright pink. Easy to see.', price: 60, tier: 0, col: 0xff5fa8, glow: 0xb02868 },
  tennis: { name: 'Tennis Ball', blurb: 'Slower to face, but it does not go as far.', price: 90, tier: 0, col: 0xd8f03a, glow: 0x7a8c10, speed: 0.93, power: 0.95 },
  glow: { name: 'Glow Ball', blurb: 'Lights up green all the way to you.', price: 180, tier: 1, col: 0x4dffa0, glow: 0x22d070 },
  fire: { name: 'Fireball', blurb: 'Comes at you quicker, and flies further.', price: 260, tier: 1, col: 0xff7a1a, glow: 0xff3a00, speed: 1.06, power: 1.07 },
  gold: { name: 'Golden Ball', blurb: 'Double coins for every four and six.', price: 450, tier: 2, col: 0xffc93c, glow: 0xa86a00, coins: 2 },
};
// Strengths: you earn them by playing, and use one at a time (two from the state league on).
export const STRENGTHS = {
  quick: { name: 'Quick Start', blurb: 'A bigger middle for your first 10 balls.', how: 'Face 60 balls', at: c => [c.balls, 60] },
  spin: { name: 'Spin Reader', blurb: 'Spin turns a quarter less.', how: 'Hit 15 fours', at: c => [c.fours, 15] },
  brave: { name: 'Fearless', blurb: 'Fast bowling seems slower.', how: 'Win 4 matches', at: c => [c.won, 4] },
  sprint: { name: 'Greyhound', blurb: 'Much quicker between the wickets.', how: 'Meet 6 goals', at: c => [c.goalsMet, 6] },
  finish: { name: 'Finisher', blurb: 'Hits further in the last 30 balls.', how: 'Hit 15 sixes', at: c => [c.sixes, 15] },
  star: { name: 'Crowd Favourite', blurb: '2 extra coins for every four and six.', how: 'Score a fifty', at: c => [c.high, 50] },
  iron: { name: 'Iron Will', blurb: 'A bad match hurts your form half as much.', how: 'Play 12 matches', at: c => [c.played, 12] },
  lucky: { name: 'Lucky', blurb: 'Once a match, they drop your catch.', how: 'Win a final', at: c => [c.titles, 1] },
};
export const has = (c, k) => { const [n, of] = STRENGTHS[k].at(c); return n >= of; }, slots = c => c.top >= 2 ? 2 : 1;
export function wear(c, k) { if (!has(c, k)) return; if (c.use.includes(k)) c.use = c.use.filter(q => q !== k); else c.use = [...c.use, k].slice(-slots(c)); }
export const price = (id, ball) => ball ? [BALLS[id].price, BALLS[id].tier] : SHOP[id];
export function buy(c, id, ball = false) { const own = ball ? c.balls_ : c.bats, [p, t] = price(id, ball); if (own.includes(id)) { c[ball ? 'ball' : 'bat'] = id; return true; } if (p < 0 || c.top < t || c.coins < p) return false; c.coins -= p; own.push(id); c[ball ? 'ball' : 'bat'] = id; honours(c); return true; }
// What all of that does to this ball. o: { faced, left: balls left in the innings, kind: 'pace' or 'spin' }
export function gear(c, o = {}) {
  const old = E.ageAt(c.age || 20), lv = k => cap(c.skill[k] + (c.next[k] || 0) + old[k], -9, TOP + 4), on = k => c.use.includes(k) && has(c, k), b = BALLS[c.ball] || BALLS.match, D = DIFFS[c.diff];
  return { power: (D?.power || 1) * (1 + 0.005 * lv('power')) * (b.power || 1) * (on('finish') && o.left <= 30 ? 1.1 : 1), sweet: (D?.sweet || 1) * (1 + 0.012 * lv('timing')) * (on('quick') && o.faced < 10 ? 1.3 : 1), per: 1 - 0.008 * lv('running') - (on('sprint') ? 0.09 : 0), speed: (1 - 0.003 * lv('eye')) * (b.speed || 1) * (on('brave') && o.kind === 'pace' ? 0.95 : 1), turn: on('spin') ? 0.75 : 1, lucky: on('lucky') };
}

// ---------- trophies ----------
export const HONOURS = [
  ['t0', 'Village Champion', 'Win the village final', c => c.cups[0]], ['t1', 'City Champion', 'Win the city final', c => c.cups[1]], ['t2', 'State Champion', 'Win the state final', c => c.cups[2]], ['t3', 'World Champion', 'Win the world final', c => c.cups[3]],
  ['fifty', 'Half Century', 'Score 50 in an innings', c => c.high >= 50], ['ton', 'Century', 'Score 100 in an innings', c => c.high >= 100], ['six', 'Six Machine', 'Hit five sixes in a match', c => c.most >= 5], ['k', 'Thousand Club', 'Make 1,000 career runs', c => c.runs >= 1000],
  ['cool', 'Ice Cold', 'Be not out when you win a chase', c => c.cool > 0], ['rival', 'Carved Up', 'Make 50 runs off Vince Carver', c => c.rival.runs >= 50], ['season', 'Batter of the Season', 'Be rated 7 out of 10 over a season', c => c.bestSeason >= 7], ['cap', 'The Call-up', 'Play for the national team', c => c.top >= 3],
  ['skip', 'Skipper', 'Be made captain', c => c.capped > 0], ['tie', 'Black Tie', 'Win something at awards night', c => (c.hist || []).some(h => h.aw)], ['dash', 'Faster Than Dash', 'Outscore Dash Holloway in a season', c => c.beat > 0], ['loyal', 'One-Club Legend', 'Three seasons at one club', c => c.years >= 3], ['pass', 'Full Passport', 'Win tours of three countries', c => Object.keys(c.tours || {}).length >= 3], ['wc', 'Top of the World', 'Win the World Cup', c => c.wc > 0],
  ['urn', 'The Burnt Bail', 'Beat England in a series', c => c.urn?.won > 0], ['money', 'Big Dollar', 'Win the Big Dollar League', c => c.money?.won > 0], ['hero', 'Ice in the Veins', 'Pull off three big moments', c => c.bigs?.ok >= 3], ['book', 'In the Book', 'Hold five records at once', c => Object.values(c.book || {}).filter(q => q.me).length >= 5],
  ['vince', 'The Last Ball', 'Finish it with Vince Carver', c => E.friend(c)], ['home', 'Built It', 'Finish your old club\u2019s ground', c => !!c.ground && E.built(c) >= 12], ['pal', 'Best Mates', 'Be best mates with a batting partner', c => Object.values(c.pals || {}).some(p => p.b >= 75)],
  ['kit', 'Full Kit Bag', 'Own eight bats', c => c.bats.length >= 8], ['max', 'Maxed Out', 'Get one skill to the top', c => Object.values(c.skill).some(v => v >= TOP)], ['duck', 'Quack', 'Get out for a duck', c => c.ducks > 0],
];
function honours(c) { const got = HONOURS.filter(([id, , , ok]) => !c.got.includes(id) && ok(c)); for (const [id] of got) { c.got.push(id); c.coins += id[0] === 't' && id.length === 2 ? 150 : id === 'duck' ? 10 : 50; } if (c.titles && !c.bats.includes('trophy')) c.bats.push('trophy'); return got.map(q => q[1]); }

// ---------- a season: nine other sides, a match against each, and the top two play the final ----------
export const VINCE = 'Vince Carver'; // a fast bowler for hire. He turns up for whoever pays him, and he always seems to get paid when you are batting
const VSTYLE = ['medium', 'swing', 'fast', 'express'], vinceIn = c => !E.friend(c) && [1, 4, 7, ROUNDS].includes(c.match);
export const clubOf = c => c.tier === 3 ? HOME : c.club || TIERS[c.tier];
// Two clubs want you at the start, and each one throws something in. You take the one you pick all the way up.
export const PERKS = { coins: ['60 coins for signing', c => { c.coins += 60; }], ...Object.fromEntries(Object.entries({ power: 'Power', timing: 'Timing', running: 'Running', eye: 'Eye' }).map(([k, n]) => [k, [`A free lesson in ${n}`, c => { c.skill[k] = Math.min(TOP, c.skill[k] + 1); }]])) };
export function offers(c) {
  if (c.club) return []; if (c.offers) return c.offers; const l = (c.tier ? CLUBS : LEAGUES[0]).filter(n => n !== c.final && !(c.match && c.foes.some(q => q.n === n))), p = Object.keys(PERKS), a = pick(l), x = pick(p);
  return c.offers = [[a, x, c.tier, L.makePay(c.tier, 0)], [pick(l.filter(n => n !== a)), pick(p.filter(k => k !== x)), c.tier, L.makePay(c.tier, 1)]];
}
export function sign(c, i) { const q = offers(c)[i]; if (!q) return false; [c.club] = q; c.old ||= c.club; PERKS[q[1]][1](c); delete c.offers; L.joinClub(c, c.club, q[3]); if (c.foes.some(f => f.n === c.club)) { const l = FOES[c.tier].filter(n => n !== c.club && !c.foes.some(f => f.n === n)); c.foes.find(f => f.n === c.club).n = pick(l); } if (c.foes.length < SIDES && c.match < ROUNDS) join(c); if (!c.played) c.news = { head: 'WHO IS THIS?', sub: `${c.club} sign a batter with a bat from the op shop.` }; honours(c); return true; }
function join(c) { // more sides come into a season that is already going, with as many matches behind them as everyone else
  const l = FOES[c.tier].filter(n => n !== c.club && n !== c.final && !c.foes.some(f => f.n === n)), add = []; while (c.foes.length + add.length < SIDES && l.length) add.push({ n: l.splice(Math.floor(Math.random() * l.length), 1)[0], p: 0, w: 0, pts: 0, k: rnd(-0.6, 0.6) });
  for (let i = 0; i < c.match; i++) for (let j = 0; j + 1 < add.length; j += 2) { const q = Math.random() < 0.5 ? 0 : 1; add[j].p++; add[j + 1].p++; add[j + q].w++; add[j + q].pts += 2; } c.foes.push(...add);
}
// After a season, clubs ring you only if you played well enough: one of them for WANT runs an innings, and two for STARRING. An innings you never got to bat in does not count. In the state league, WANT gets you picked for the country. They come from the league above, or from your new one if your club has just gone up.
export const WANT = [27, 40, 80], STARRING = [36, 58], runsOf = c => c.made?.length ? Math.round(c.made.reduce((a, b) => a + b, 0) / c.made.length * 10) / 10 : 0, meanOf = c => c.marks?.length ? Math.round(c.marks.reduce((a, b) => a + b, 0) / c.marks.length * 10) / 10 : 0;
// Average less than this over a season and you are let go: down a league, or to another club if you are in the village already. It takes three innings before anyone judges you.
export const ENOUGH = [15, 20, 30, 40], shaky = c => (c.made?.length || 0) >= 3 && runsOf(c) < ENOUGH[c.tier];
function letGo(c, out) {
  const was = c.tier, old = clubOf(c), runs = runsOf(c); if (was) c.tier--; if (was < 3) c.club = pick(LEAGUES[c.tier].filter(n => n !== c.club)); c.pos = FIRST_POS; c.form = 45; L.joinClub(c, c.club, L.makePay(c.tier, 0, 0.85));
  c.word = was === 3 ? `Dropped by ${HOME}. You averaged ${runs} runs. Back to ${c.club}.` : `${old} dropped you. You averaged ${runs} runs. ${c.club} took you in.`; out.push(c.word); c.news = { head: 'DROPPED!', sub: was === 3 ? `${HOME} pick somebody else. It is back to ${c.club} for our batter.` : `${old} let their batter go. ${c.club} are giving them another chance.` };
}
function ring(c, runs, was, rose) {
  const at = rose ? c.tier : c.tier + 1; if (runs < WANT[was] || at > 2) return 0; const l = LEAGUES[at].filter(n => n !== c.club), p = Object.keys(PERKS), a = pick(l), x = pick(p);
  c.bids = [[a, x, at, L.makePay(at, 0)]]; if (runs >= STARRING[was]) c.bids.push([pick(l.filter(n => n !== a)), pick(p.filter(k => k !== x)), at, L.makePay(at, 1)]); return c.bids.length;
}
export function answer(c, i) { // i: the one you take, or -1 to stay where you are
  const q = c.bids?.[i], had = !!c.bids; delete c.bids; if (!q) { if (had) stayOn(c); return false; } [c.club] = q; c.word = `${q[0]} have signed you. ${TIERS[q[2]]}, here you come.`; PERKS[q[1]][1](c); const up = q[2] !== c.tier; if (up) { c.tier = q[2]; c.top = Math.max(c.top, c.tier); c.pos = FIRST_POS; c.form = Math.max(50, c.form); } L.joinClub(c, q[0], q[3]); draw(c); if (up) L.follow(c); c.goals = newGoals(c); c.news = { head: 'SIGNED!', sub: `${q[0]} get their batter for season ${c.season}.` }; honours(c); return true;
}
// You are staying where you are: a new contract if the old one has run out, and maybe the armband.
function stayOn(c) { const runs = c.lately || 0; if (c.tier === 3) { if (c.pay.y <= 0) c.pay = L.makePay(3, 1); } else if (c.pay.y <= 0) L.talks(c, runs); if (!c.cap && c.years >= 1 && runs >= L.NEED[c.tier]) c.lead = true; }
function draw(c) { const l = FOES[c.tier].filter(n => n !== c.club); c.foes = []; while (c.foes.length < SIDES) c.foes.push({ n: l.splice(Math.floor(Math.random() * l.length), 1)[0], p: 0, w: 0, pts: 0, k: rnd(-0.6, 0.6) }); c.me = { p: 0, w: 0, pts: 0 }; c.res = []; c.marks = []; c.made = []; c.tail = null; L.newYear(c); }
export const table = c => [{ me: true, n: clubOf(c), ...c.me }, ...c.foes].sort((a, b) => b.pts - a.pts || b.w - a.w || (b.me ? 1 : 0) - (a.me ? 1 : 0)), place = c => table(c).findIndex(q => q.me) + 1;
function round(c, res, mode = 't20') { if (mode) L.raceOn(c, mode); // yours, and the other four matches of the round
  const i = c.match % SIDES, f = c.foes[i], say = (a, r) => { a.p++; if (r > 0) { a.w++; a.pts += 2; } else if (!r) a.pts++; }; say(c.me, res); say(f, -res); c.res.push(res);
  for (let a = 1; a <= (SIDES - 1) / 2; a++) { const A = c.foes[(i + a) % SIDES], B = c.foes[(i - a + SIDES) % SIDES], r = Math.random() < 1 / (1 + Math.exp(B.k - A.k)) ? 1 : -1; say(A, r); say(B, -r); }
}
// How much harder the bowling gets: quicker through the air, and more movement. A little more in every league, as the season goes on, and in a final.
export const HEAT = [0, 0.035, 0.07, 0.04], heatAt = c => HEAT[c.tier] + (c.season > 1 || c.tier ? 0.015 * Math.min(1, c.match / ROUNDS) : 0) + (c.match >= ROUNDS ? 0.015 : 0);
// A career's own difficulty, picked on the match page. flat: no step up as you climb. sweet and power help the bat.
export const DIFFS = [{ name: 'Really easy', level: 'rookie', flat: true, heat: 0, sweet: 1.35, power: 1.1 }, { name: 'Easy', level: 'rookie', sweet: 1.12, power: 1.04 }, { name: 'Medium', level: 'club' }, { name: 'Hard', level: 'pro' }, { name: 'Legend', level: 'legend' }];
export const diffOf = (c, level) => c.diff ?? ({ rookie: 1, club: 2, pro: 3 }[level] ?? 4);
export function fixture(c, level) { const D = DIFFS[c.diff], f = pickMatch(c, D?.level || level, D); if (D?.heat !== undefined && f.heat) f.heat *= D.heat; f.away = isAway(c, f); return f; }
// At their place, so the crowd is theirs: a tour, and every second match of a season.
const isAway = (c, f) => !f.bye && !f.final && !f.homeDay && !f.cup && !f.money && (f.trip || (c.match % 2 === (c.tier === 3 ? 0 : 1)));
// What people make of you, 0 to 100. It moves with how you bat, and big scores move it most.
export const REPS = [[85, 'A legend'], [65, 'A star'], [45, 'Well known'], [25, 'A name around town'], [10, 'A new face'], [0, 'Nobody has heard of you']];
export const repOf = c => c.rep ?? 12, repWord = c => REPS.find(([n]) => repOf(c) >= n)[1];
export const earn = (c, mark, runs) => { c.rep = cap(Math.round(repOf(c) + (mark - 5.5) * 1.4 + (runs >= 100 ? 8 : runs >= 50 ? 4 : runs === 0 ? -2 : 0)), 0, 100); };
function pickMatch(c, level, D) {
  const K = Object.keys(LEVELS), hard = n => K[cap(K.indexOf(level) + (D?.flat ? 0 : n), 0, level === 'insane' ? 4 : 3)], g = L.leg(c);
  const mate = E.friend(c) ? VINCE : null, dash = L.dashAt(c), last = E.lastMatch(c, '', dash && { n: L.DASH, t: dash.t }); if (last) return { ...last, mode: modeAt(c), side: clubOf(c), level: hard(c.tier === 3 ? 1 : 0), heat: HEAT[c.tier], types: null, final: false, what: '' };
  if (g && (c.trip.urn || c.trip.money)) { const m = c.trip.money, end = m && c.trip.at === 4; return { mode: modeAt(c), ground: g.ground, foe: g.foe, trip: true, urn: !!c.trip.urn, money: !!m, final: !!end, what: end ? `${E.MONEY} final` : '', title: g.title, tag: m ? E.MONEY : 'England series', side: m ? c.trip.side : HOME, level: hard(c.tier === 3 ? 1 : 0), heat: HEAT[c.tier] + 0.008 * c.trip.at, types: null, star: null, guest: null, mate }; }
  if (g) { const cup = c.trip.cup, end = cup && c.trip.at === 4; return { mate, tag: cup ? 'World Cup' : `Tour of ${c.trip.land}`, mode: modeAt(c), ground: g.ground, foe: g.foe, trip: true, cup: !!cup, final: end, what: end ? 'World Cup final' : '', title: g.title, side: cup ? HOME : clubOf(c), level: hard(c.tier === 3 ? 1 : 0), heat: HEAT[c.tier] + (cup ? 0.01 * c.trip.at : 0), types: null, star: end && !mate ? { n: VINCE, st: 'express' } : null, guest: null }; }
  const end = c.match >= ROUNDS, foe = end ? c.final : c.foes[c.match % SIDES].n, homeDay = !end && c.match === 5 && (c.tier === 1 || c.tier === 2) && E.built(c) > 0; return { mode: modeAt(c), mate, big: c.big || null, homeDay, ground: homeDay ? 'village' : c.tier === 3 && !end && c.match % 2 === 0 && HOMES[foe] || placeAt(c), foe, // with the national team, every second match is at their place
    final: end, what: end ? FINALS[c.tier] : '', vfinal: end && c.tale?.ch === 4, title: end ? FINALS[c.tier] : `Match ${c.match + 1} of ${ROUNDS}`, side: clubOf(c), level: hard([c.season === 1 && c.match < 3 ? -1 : 0, 0, 0, 1][c.tier]), heat: heatAt(c), guest: dash?.t === foe ? L.DASH : null,
    // your first three matches are gentle
    types: EASY[c.tier], star: vinceIn(c) ? { n: VINCE, st: VSTYLE[c.tier] } : c.tail?.t === foe ? { n: c.tail.n, st: c.tail.st } : null };
}
const grow = c => E.grow(L.grow(c));
export function newCareer(coach) { // coach: somebody from the Hall of Fame
  const c = { v: 4, size: 10, len: ROUNDS, tier: 0, top: 0, season: 1, match: 0, pos: FIRST_POS, form: 50, coins: 0, dropped: false, played: 0, won: 0, inns: 0, outs: 0, runs: 0, balls: 0, fours: 0, sixes: 0, high: 0, highNo: false, fifties: 0, hundreds: 0, goalsMet: 0, log: [], goals: [],
    skill: { power: 0, timing: 0, running: 0, eye: 0 }, next: {}, bats: ['op'], bat: 'op', balls_: ['match'], ball: 'match', use: [], cups: [0, 0, 0, 0], titles: 0, most: 0, cool: 0, ducks: 0, best: 0, bestSeason: 0, stars: 0, got: [], rival: { b: 0, runs: 0, outs: 0 }, deal: null, dare: null, event: null, seen: [], final: '', news: null, last: null };
  draw(c); c.goals = newGoals(c); c.news = { head: 'WHO IS THIS?', sub: coach ? `${coach.n} has found a new batter. The bat is from the op shop.` : 'A new batter turns up with a bat from the op shop.' }; return E.taught(grow(c), coach);
}
// A season used to be 18 matches and a final. Anyone in the final still plays it. Anyone past nine matches has one left, against the side they were about to play.
function shorten(c) {
  c.len = ROUNDS; if (c.match >= 18) { c.match = ROUNDS; return; } if (c.match < ROUNDS) return; const last = ROUNDS - 1, j = c.match % SIDES; [c.foes[j], c.foes[last]] = [c.foes[last], c.foes[j]]; c.res[j] = c.res[last]; c.res = c.res.slice(0, last); c.match = last;
}
export function upgradeCareer(c, saved) { // older careers: keep the runs and the coins, and start this season again
  if (c?.v === 4) { if (!(c.pos <= 2)) c.pos = FIRST_POS; if (!c.size) { c.size = 10; c.len = ROUNDS; if (c.match >= 5) c.match = ROUNDS; else if (c.club) join(c); } else if (!c.len) shorten(c); if (!c.made) c.made = c.log.filter(l => !l.startsWith('Dropped')).slice(0, c.marks?.length || 0).reverse().flatMap(l => /: ([\d* and]+)$/.exec(l)?.[1].split(' and ').map(q => parseInt(q)) || []); /* offers used to go by your rating: count the scores we still have */ return grow(c); } /* a league used to be six sides. Anyone already in a final still plays it */ if (c?.v !== 3 && c?.v !== 2) return null; const n = newCareer(); for (const k of ['tier', 'season', 'pos', 'form', 'coins', 'played', 'won', 'inns', 'outs', 'runs', 'balls', 'fours', 'sixes', 'high', 'highNo', 'fifties', 'hundreds', 'goalsMet', 'log']) if (k in c) n[k] = c[k];
  n.tier = n.top = [0, 2, 3][n.tier] ?? 0; n.pos = FIRST_POS; n.log = n.log.map(l => l.replace(/, \d+-\d+$/, '')); n.bats.push('classic'); n.bat = 'classic'; n.pay = L.makePay(n.tier, 0); draw(n); if (saved?.foe) { const twin = n.foes.find(f => f.n === saved.foe); if (twin) twin.n = n.foes[0].n; n.foes[0].n = saved.foe; n.goals = saved.goals || c.goals; } else n.goals = newGoals(n); if (!n.goals.every(g => goalText(g))) n.goals = newGoals(n);
  n.before = Object.keys(STRENGTHS).filter(k => has(n, k)); n.use = n.before.slice(0, 1);
  honours(n); n.news = { head: 'A NEW SEASON', sub: 'There is a league to win now, and a shop to spend those coins in.' }; return n;
}
// A career can be all Test cricket: two innings each, every match, the final too. You can change your mind between matches. The goals for both kinds are kept, so changing back and forth never gets you easier ones.
export function playTests(c, on) { if (!!c.tests === !!on) return; const was = modeAt(c); c.tests = !!on; if (modeAt(c) !== was) { const back = c.spare, now = c.goals; c.goals = back || newGoals(c, true); c.spare = now; } }
// Two goals a match: one for runs, and one for how you make them.
export function newGoals(c, again) { // again: only the kind of match has changed, so you go in where you were
  if (!again) c.pos = c.bye && !c.bye.played ? FIRST_POS : c.cap && c.plan?.in >= 0 ? c.plan.in : placeOf();
  delete c.spare;
  const mode = modeAt(c), n = Math.max(10, Math.round(PAR[mode] * ORDER[c.pos] * rnd(0.75, 1.15) * (c.tier ? 1 : 0.8) / 5) * 5);
  return [{ k: 'runs', n, coins: 40 }, pick([{ k: 'fours', n: Math.max(2, Math.round(n / 10)), coins: 35 }, { k: 'sixes', n: Math.max(1, Math.round(n / 22)), coins: 40 },
    mode === 'test' ? { k: 'balls', n: pick([40, 50, 60]), coins: 40 } : { k: 'rate', n: pick(mode === 'odi' ? [90, 100, 110] : [120, 130, 140]), coins: 35 }])];
}

// ---------- between matches: something always comes up ----------
// Each choice: [what the button says, what happens (c) => what to tell you]
const form = (c, n) => { c.form = cap(c.form + n, 0, 100); }, up = (c, k, n) => { c.next[k] = (c.next[k] || 0) + n; }, spirit = (c, n) => { c.spirit = cap(c.spirit + n, 0, 100); }, SKIP = ['late', 'talk', 'kidin'];
export const EVENTS = {
  sponsor: ['A sponsor wants you', 'The pie shop will pay you all season. How do you want it?', ['4 coins for every four', c => { c.deal = { k: 'fours', n: 4 }; return 'Done. 4 coins for every four this season, and all the pies you can eat.'; }], ['8 coins for every six', c => { c.deal = { k: 'sixes', n: 8 }; return 'Done. 8 coins for every six this season. Swing hard.'; }]],
  night: ['Your mates want a big night out', 'It is the night before the match.', ['Go out', c => { if (Math.random() < 0.5) { form(c, 9); return 'Best night ever. You turn up laughing and in great form.'; } up(c, 'eye', -1); form(c, -5); return 'You slept in the car. The ball will look a bit quick tomorrow.'; }], ['Early night', c => { up(c, 'eye', 1); return 'Ten hours of sleep. You will see it like a beach ball.'; }]],
  dawn: ['Nets at six in the morning', 'The coach is already there, and he brought cones.', ['Drag yourself out', c => { up(c, 'timing', 2); return 'Cold, dark, and very good for you. Timing up for the next match.'; }], ['Pretend to be asleep', c => { form(c, 4); return 'He knocked for ten minutes. You feel fantastic.'; }]],
  paper: ['The paper wants a quote', '"Will you make runs this week?"', ['"I will make a fifty"', c => { c.dare = { n: 50, win: 120, lose: 30 }; return 'It is on the front page. 120 coins if you do it. 30 to pay if you do not.'; }], ['"I will do my best"', c => { form(c, 3); return 'Page nine, next to the lawnmower ads. No pressure at all.'; }]],
  rico: ['Rico has your glove', 'He is on the far side of the oval, and he is not giving it back.', ['Chase him', c => { up(c, 'running', 2); return 'Four laps. You did not get it, but your legs are ready for anything.'; }], ['Let him keep it', c => { form(c, 5); return 'He is very proud. You are in a good mood all week.'; }]],
  louis: ['Louis is asleep on your kit bag', 'He is snoring, and he looks heavy.', ['Lift him off', c => { up(c, 'power', 2); return 'Like lifting a fridge. Your arms are ready to hit sixes.'; }], ['Join him', c => { form(c, 5); return 'A two-hour nap with a French bulldog. Perfect.'; }]],
  kid: ['A kid asks for your spare gloves', 'They have come to every match.', ['Give them (25 coins)', c => { c.coins = Math.max(0, c.coins - 25); form(c, 12); return 'They have not stopped smiling. Neither have you.'; }], ['Sign a hat instead', c => { form(c, 3); return 'They wear it all week. It is far too big.'; }]],
  legend: ['An old legend offers you a lesson', 'Forty years in the game, and one good knee.', ['Learn to hit it (90 coins)', c => learn(c, 'power')], ['Learn to time it (90 coins)', c => learn(c, 'timing')]],
  captain: ['The captain has an idea', '"You open for us, so how should we start?"', ['Go after them', c => { up(c, 'power', 1); return 'He likes it. You spend the week hitting over the top.'; }], ['See off the new ball', c => { up(c, 'timing', 1); return 'Fair enough. You spend the week getting really good at it.'; }]],
  bbq: ['Barbecue at the club', 'There is a lot of food left.', ['One more snag', c => { form(c, 7); up(c, 'running', -1); return 'Worth it. You may be a little slower between the wickets.'; }], ['Salad, thanks', c => { up(c, 'running', 1); return 'Everyone stares. But you feel quick.'; }]],
  rain: ['It rains all week', 'No training. What will you do?', ['Watch bowlers on video', c => { up(c, 'eye', 2); return 'You know what every one of them had for breakfast.'; }], ['Table tennis in the shed', c => { up(c, 'timing', 1); form(c, 2); return 'You beat everyone. Good for the hands, too.'; }]],
  pal: ['Your batting partner has the sulks', '"You never call for the easy ones."', ['Buy him a pie (15 coins)', c => { c.coins = Math.max(0, c.coins - 15); const n = E.topPal(c, clubOf(c)); if (n) c.pals[n].b = Math.min(100, c.pals[n].b + 15); return 'He had sauce on his chin and a tear in his eye. You are mates again.'; }], ['Tell him to run faster', c => { const n = E.topPal(c, clubOf(c)); if (n) c.pals[n].b = Math.max(0, c.pals[n].b - 8); up(c, 'running', 2); return 'He did not like it. But you were both very quick at training.'; }]],
  coach: ['Your coach wants a word', '"I made all of these mistakes before you did."', ['Work on your eye', c => { up(c, 'eye', 2); return 'An hour of short balls, and a story about each one.'; }], ['Ask for the old stories', c => { form(c, 8); return 'You laughed until the kettle boiled dry. You feel ready for anything.'; }]],
  legs: ['Your knees made a noise', 'The physio says you are not 25 any more. Your legs will get slower from here, but your eye keeps getting better.', ['Stretch every morning', c => { up(c, 'running', 2); return 'It takes 40 minutes to touch your toes. You can call it a day whenever you like, on the Player page.'; }], ['Hit more fours, run less', c => { up(c, 'power', 1); return 'That is experience talking. You can call it a day whenever you like, on the Player page.'; }]],
  // Vince Carver's story, one part at a time
  v1: ['A note under your windscreen wiper', '"Nice bat. Shame about the batter. V. Carver"', ['Keep it for later', c => { form(c, 5); return 'You stick it on the fridge. You will answer it with runs.'; }], ['Write back', c => { up(c, 'timing', 1); return '"Nice bowling. Shame about the haircut." He is going to hate that.'; }]],
  v2: ['Vince wants a bet', '"Fifteen runs off me next time, and I pay you 90. If not, you owe me 40."', ['You are on', c => { c.tale.bet = 15; return 'He spat on his hand to shake on it. So now you have that as well.'; }], ['No bets', c => { form(c, 3); return '"Chicken," he said, and did the noise. He did it all the way to his car.'; }]],
  v3: ['Vince is in the nets by himself', 'It is getting dark. He tells you your old club dropped him when he was 17, and he has bowled angry ever since.', ['Bat against him for an hour', c => { up(c, 'eye', 2); up(c, 'timing', 1); return 'Nobody said much. He bowled fast, and you hit a few. It was the best net you ever had.'; }], ['Say sorry for them', c => { form(c, 8); return 'He looked at his boots for a while. "I will still knock your stumps over," he said.'; }]],
  v4: ['Vince has one season left in him', '"My shoulder is gone. I want one more final, and I want you in it. Then we are square."', ['"See you there"', c => { form(c, 6); return 'Win a final without Vince getting you out, and it is finished. He will be waiting in every one.'; }], ['"Bring your best ball"', c => { up(c, 'eye', 1); return 'He smiled for the first time ever. Win a final without him getting you out, and it is finished.'; }]],
  v5: ['Vince walks over with the ball', '"Here. You earned it." He puts it in your hand. It is for your trophy room.', ['Shake his hand', c => { form(c, 10); return 'Then he asks if your side needs a fast bowler. From now on he plays for you.'; }], ['Give him a hug', c => { form(c, 10); return 'He went stiff as a board, then he hugged back. From now on he plays for you.'; }]],
  // these four are for the captain
  arm: ['The captain has hurt a knee', 'He holds out the armband. "Somebody has to."', ['Take it', c => { L.lead(c, true); return 'You are captain now. The toss, the plan and the blame are all yours.'; }], ['Not me', c => { form(c, 4); return 'He gives it to the wicketkeeper instead. You go back to your pie.'; }]],
  late: ['Your best bowler turns up late', 'Third time this month. He says there was a goat.', ['Leave him out of training', c => { spirit(c, 7); return 'The others were glad you said something. So was the goat.'; }], ['Let it go', c => { spirit(c, -5); form(c, 6); return 'He owes you one. A few of the others roll their eyes.'; }]],
  talk: ['The team looks flat', 'Everyone is staring at their boots. Say something.', ['A loud speech', c => { const ok = Math.random() < 0.6; spirit(c, ok ? 14 : -6); return ok ? 'You did not even know you knew that poem. The whole room is up.' : 'Your voice cracked on the big line. Somebody giggled.'; }], ['A quiet word with each of them', c => { spirit(c, 6); return 'It takes two hours. It was worth it.'; }]],
  kidin: ['Pick a side: the kid or the old hand', 'One spot left. One is 17. The other has a bad back.', ['The kid', c => { spirit(c, 4); up(c, 'running', 1); return 'You have never seen anyone run so hard for a ball going the other way.'; }], ['The old hand', c => { spirit(c, 4); up(c, 'eye', 1); return 'He tells you what every bowler does before they do it.'; }]],
  roof: ['The clubroom roof is leaking', 'They are passing a bucket round. For money, not water.', ['Pay for it (40 coins)', c => { c.coins = Math.max(0, c.coins - 40); form(c, 14); return 'They name a chair after you. The whole club is behind you.'; }], ['Hold the ladder', c => { up(c, 'power', 1); return 'Six hours up and down with tiles. Strong arms now.'; }]],
};
function learn(c, k) { if (c.coins < 90) { up(c, k, 1); return 'You cannot pay, so he shows you one trick for free. Good for the next match.'; } c.coins -= 90; c.skill[k] = Math.min(TOP, c.skill[k] + 1); honours(c); return `${SKILLS[k][0]} goes up for good. He was worth every coin.`; }
const STORY = /^(v\d|legs)$/;
function comesUp(c) { c.next = {}; c.dare = null; if (c.match === 1 && !c.deal) { c.event = { id: 'sponsor' }; return; } if (c.tale?.due) { c.tale.due = false; c.event = { id: `v${c.tale.ch}` }; return; } if (c.age >= 33 && !c.told) { c.told = true; c.event = { id: 'legs' }; return; } let l = Object.keys(EVENTS).filter(k => k !== 'sponsor' && !STORY.test(k) && !(k === 'coach' && !c.coach) && !(k === 'pal' && !(c.pals && E.topPal(c, clubOf(c)))) && !c.seen.includes(k) && !(k === 'captain' && (c.pos <= 1 || c.cap)) && !(SKIP.includes(k) && !c.cap) && k !== 'arm'); if (!c.cap && c.match >= 5 && c.match < ROUNDS && c.runs && runsOf(c) >= L.NEED[c.tier] && !c.seen.includes('arm')) l = ['arm'];  if (!l.length) { c.seen = []; l = ['dawn', 'rain', 'bbq']; } const id = pick(l); c.seen = [...c.seen, id].slice(-8); c.event = { id }; }
export function choose(c, i) { if (!c.event || c.event.said) return; c.event.said = EVENTS[c.event.id][2 + i][1](c); }

// ---------- after a match ----------
export function rating(c, mode, m, won) { // out of ten: your runs against a fair match for where you bat. A fair one is 4.5, twice that is about 6, and a ten takes more than four times as many
  const k = m.runs / (PAR[mode] * ORDER[c.pos] * (c.tier ? 1 : 0.8)), x = m.inns.length ? 2 + 2.5 * Math.min(1, k) + 1.65 * cap(k - 1, 0, 3.4) + (m.inns.some(i => !i.out && i.r >= 10) ? 0.5 : 0) : 5;
  return Math.round(Math.min(10, x + (won ? 0.5 : 0)) * 10) / 10;
}
function press(c, f, m, won, mark, off, over) { // the paper the next morning
  const top = m.inns.reduce((a, b) => b.r > a.r ? b : a, { r: -1 }), n = `${top.r}${top.out ? '' : ' not out'}`, foe = f.foe, duck = m.inns.some(i => i.out && !i.r), V = VINCE.split(' ')[1];
  if (f.final) return won ? { head: 'CHAMPIONS!', sub: `${foe} beaten in the ${f.what.replace(/^[A-Z](?=[a-z]+ final)/, q => q === 'W' ? q : q.toLowerCase())}. ${top.r >= 0 ? `Our star made ${n}.` : 'The bar runs dry by nine.'}` } : { head: 'SO CLOSE', sub: `${foe} take the ${f.what.replace(/^[A-Z](?=[a-z]+ final)/, q => q === 'W' ? q : q.toLowerCase())}. There is always next season.` };
  if (top.r >= 100) return { head: pick(['TON OF FUN', 'HUNDRED UP!', 'UNSTOPPABLE']), sub: `${n} against ${foe}. They are still looking for the ball.` };
  if (duck && off.w) return { head: pick([`${V.toUpperCase()} CARVES UP`, 'QUACK QUACK']), sub: `${VINCE} gets our batter for nothing. He laughed the whole way home.` }; if (duck) return { head: pick(['QUACK', 'DUCK FOR DINNER', 'BLINK AND YOU MISSED IT']), sub: `Out for nothing against ${foe}. The walk back was the longest part.` };
  if (off.r >= 15) return { head: `${V.toUpperCase()} GETS CARVED`, sub: `${off.r} off ${VINCE}. He wants his money back, and so does ${foe}.` }; if (top.r >= 50) return { head: pick(['FIFTY AND LOVING IT', 'HALF A HUNDRED', 'WHAT A KNOCK']), sub: `${n} against ${foe}. ${won ? 'And they won it too.' : 'Nobody else turned up.'}` };
  if (m.sixes >= 3) return { head: pick(['CARS DENTED', 'LOOK OUT BELOW']), sub: `${s(m.sixes, 'six').replace('sixs', 'sixes')} against ${foe}. Please park further away.` }; if (!m.inns.length) return { head: 'PADS ON, PADS OFF', sub: `Did not get a bat against ${foe}. Ate four sandwiches.` };
  if (mark >= 6.5) return { head: pick(['SOLID WORK', 'GOOD HANDS']), sub: `${n} against ${foe}. The coach nearly smiled.` }; if (won) return { head: 'WE WILL TAKE IT', sub: `${foe} beaten. ${n} from our batter.` }; return { head: pick(['ROUGH DAY', 'BACK TO THE NETS']), sub: `${n}, and a loss to ${foe}. The dog looked disappointed.` };
}
function endSeason(c, out, champ) {
  const mean = meanOf(c), runs = runsOf(c), was = c.tier, cut = shaky(c), wins = c.me.w; L.closeYear(c, { club: clubOf(c), name: c.name || 'You', place: place(c), champ, cut }); c.lately = runs; c.years++; c.pay.y--; c.bestSeason = Math.max(c.bestSeason, mean); let rose = false;
  if (champ) { c.cups[c.tier]++; c.titles++; } else if (!out.some(l => /final/.test(l))) out.push(`You finish the season ${nth(place(c))}.`);
  if (cut) letGo(c, out);
  else if ((champ || c.final || (c.tier === 2 && runs >= WANT[2])) && c.tier < 3) { rose = true; c.tier++; c.pos = FIRST_POS; c.form = 55; if (c.tier === 3) L.joinClub(c, HOME, L.makePay(3, 1)); else { const p = L.makePay(c.tier, 0, 0.9); c.pay = { w: Math.max(c.pay.w, p.w), f: Math.max(c.pay.f, p.f), y: c.pay.y }; } out.push(c.tier === 3 ? `You are picked to play for ${HOME}!` : `${clubOf(c)} go up to the ${TIERS[c.tier].toLowerCase()}!`); }
  else if (c.tier === 3) out.push(champ ? 'World champions! Now go and defend it.' : 'You keep your place in the national team.');
  c.top = Math.max(c.top, c.tier); c.season++; c.age = (c.age || 17) + E.YEARS; c.match = 0; c.dropped = false; c.deal = null; c.final = ''; const n = !cut && was < 3 && c.tier < 3 && c.tier >= was ? ring(c, runs, was, rose) : 0; draw(c); if (c.tier !== was) L.follow(c);
  if (!cut) { if (c.cap && wins < 3) { c.cap = false; out.push('Not enough wins. Somebody else gets the captaincy.'); } if (!n) stayOn(c); L.invite(c, runs, was); }
  if (!cut) c.word = n ? '' : c.tier === 3 ? '' : was > 1 ? `You averaged ${runs} runs. You need ${WANT[2]} to play for ${HOME}.` : `No offers. You averaged ${runs} runs. Clubs want ${WANT[was]}.`; if (!cut && c.tier < 3) out.push(n ? `You averaged ${runs} runs. ${n > 1 ? 'Two clubs want' : 'A club wants'} to sign you!` : c.word); return c.tier - was;
}
function turnPage(c, out, won) { // on to the next match, the final, or a new season
  let move = 0; if (c.match >= ROUNDS) move = endSeason(c, out, won); else { c.match++; E.moneyCalls(c, 5); if (c.match >= ROUNDS) { const at = place(c); if (at <= 2) { c.final = table(c).find((q, i) => i < 2 && !q.me).n; c.dropped = false; out.push(`You finish ${nth(at)} and play ${c.final} in the ${FINALS[c.tier].toLowerCase()}!`); } else move = endSeason(c, out, false); } }
  c.nets = E.sessions(c); E.comesTo(c, ROUNDS); c.goals = newGoals(c); comesUp(c); return move;
}
export const coinsFor = c => 16 + c.tier * 5; // for a win
export function careerResult(c, game) { // returns lines to add to the result screen, and keeps the same in c.last
  const m = myMatch(game), res = Math.sign(game.res || 0), f = fixture(c, 'club'), won = res > 0 || (f.final && !f.trip && !res && place(c) === 1), out = [] /* a drawn final goes to the side that came top */, off = { b: 0, r: 0, w: 0 }, b = BALLS[c.ball] || BALLS.match, pay = [], big = f.big && game.moment ? { ...f.big, ok: E.bigDone(f.big, res) } : null, cards = game.main?.card || game.card; f.foe = game.foe;
  for (const q of [...(game.main?.card || []), ...(game.main ? [] : game.card)]) for (const w of q.bowl || []) if (w.me && w.n === VINCE) for (const k in off) off[k] += w.me[k];
  c.rival.b += off.b; c.rival.runs += off.r; c.rival.outs += off.w; const give = (n, why) => { if (n) { c.coins += n; pay.push([why, n]); } };
  c.played++; if (won) c.won++; let firsts = [];
  for (const i of m.inns) { if (!big || i.out) c.inns++; if (i.out) { c.outs++; if (!i.r) c.ducks++; } if (i.r > c.high || (i.r === c.high && !i.out)) { c.high = i.r; c.highNo = !i.out; } if (i.r >= 100) c.hundreds++; else if (i.r >= 50) c.fifties++; }
  c.runs += m.runs; c.balls += m.balls; c.fours += m.fours; c.sixes += m.sixes; c.most = Math.max(c.most, m.sixes); if (won && game.innings?.who === 'you' && game.innings.target !== null && m.inns.length && !m.inns.at(-1).out && m.inns.at(-1).b) c.cool++;
  const mark = big ? big.ok ? 9 : Math.round((3 + 2 * Math.min(1, m.runs / Math.max(1, big.need || 10))) * 10) / 10 : rating(c, game.mode, m, won), was = c.form, star = mark >= 8.5; earn(c, mark, m.runs); const bowled = []; for (const q of [...(game.main?.card || []), ...(game.main ? [] : game.card)]) if (q.who === 'you') bowled.push(...(q.bowl || []).filter(w => w.n !== VINCE)); L.meet(c, bowled, game.foe); if (!f.trip || !f.cup) L.addMates(c, game.main?.card || game.card); L.noteMatch(c, m, { won, foe: game.foe, mode: game.mode, trip: f.trip, big: !!big }); E.stood(c, cards); const broke = E.inBook(c, m, cards, game.ground || f.ground); if (!f.trip) { c.marks.push(mark); if (!big) c.made.push(...m.inns.map(i => i.r)); } if (big) { c.bigs.n++; if (big.ok) c.bigs.ok++; } c.best = Math.max(c.best, mark); let nf = c.form * 0.6 + mark * 10 * 0.4; if (nf < was && c.use.includes('iron') && has(c, 'iron')) nf = (nf + was) / 2; c.form = Math.round(cap(nf, 0, 100));
  give(m.runs, 'Runs'); give(c.pay.w, 'Wages'); { const n = m.inns.filter(i => i.r >= 50).length; give(c.pay.f * n, n > 1 ? 'Contract: two fifties' : 'Contract: a fifty'); } if (c.cap && !f.cup) give(4 + 2 * c.tier, 'Captain'); give(won ? coinsFor(c) * (f.final ? 3 : 1) : 0, f.final ? 'Winning the final' : 'The win'); if (star) { c.stars++; give(30, 'Player of the match'); }
  give(((b.coins || 1) - 1) * (m.fours * 4 + m.sixes * 6), 'Golden ball'); if (c.use.includes('star') && has(c, 'star')) give(2 * (m.fours + m.sixes), 'Crowd favourite'); if (c.deal) give(c.deal.n * m[c.deal.k], 'Your sponsor');
  give(E.gate(c), `The gate at ${c.old}`); give(60 * broke.length, broke.length > 1 ? 'New records' : 'A new record'); if (off.b && !f.bye) E.vinceMet(c, off, f.final && !f.trip, won, pay);
  if (big && big.ok) give(big.coins, 'The big moment'); const goals = big ? [{ t: E.bigText(big)[2], ok: big.ok, coins: big.coins }] : c.goals.map(g => { const ok = goalDone(g, m) >= g.n; if (ok) { c.goalsMet++; give(g.coins, 'Goal met'); } return { t: goalText(g), ok, coins: g.coins }; });
  if (c.dare) { const ok = m.inns.some(i => i.r >= c.dare.n); if (ok) give(c.dare.win, 'You said it in the paper'); else { const n = Math.min(c.coins, c.dare.lose); c.coins -= n; if (n) pay.push(['You said it in the paper', -n]); } }
  const score = m.inns.length ? m.inns.map(i => `${i.r}${i.out ? '' : '*'} (${i.b})`).join(' and ') : 'did not bat'; c.news = f.bye ? { head: 'GOODBYE, CHAMP', sub: `${m.inns.length ? `${c.bye.at === 'mcg' ? 'One last walk off the big ground' : 'One last walk off at the old club'}, with ${m.inns.map(i => i.r).join(' and ')}.` : 'One last wave from the pavilion.'} Nobody wanted to go home.` } : big ? big.ok ? { head: pick(['ICE COLD', 'NERVES? WHAT NERVES?', 'LAST-GASP HERO']), sub: big.k === 'save' ? `${game.foe} threw everything at us. Our batter threw nothing back.` : `${big.need} from ${big.balls} balls, and ${game.foe} are still looking at the scoreboard.` } : { head: 'SO NEAR', sub: big.k === 'save' ? `${game.foe} got the last wicket. The whole town heard the groan.` : `It was all there to be won. ${game.foe} held on.` } : broke.length ? { head: pick(['INTO THE BOOKS', 'RECORD SMASHED']), sub: E.newsOf(broke[0]) } : press(c, f, m, won, mark, off); if (broke.length || big?.ok || (f.final && won) || m.inns.some(i => i.r >= 50) || (m.runs && !c.clips?.length && c.played > 2)) c.clips = [{ ...c.news }, ...(c.clips || [])].slice(0, 6); // cut out and kept
  c.log = [`${res > 0 ? 'Beat' : res < 0 ? 'Lost to' : 'Drew with'} ${game.foe}, ${f.final ? f.what : f.trip ? f.tag : big ? E.bigText(big)[0] : game.f.name}: ${m.inns.length ? m.inns.map(i => `${i.r}${i.out ? '' : '*'}`).join(' and ') : 'did not bat'}`, ...c.log].slice(0, 6);
  if (f.final && won && !res) out.push('A draw, so the trophy goes to the side that came top. That is you!'); if (!f.final && !f.trip) round(c, res, big ? null : game.mode); const had = Object.keys(STRENGTHS).filter(k => c.before?.includes(k)); if (!f.trip && (c.tier > 0 || c.season > 1) && c.form < 30 && c.match < ROUNDS - 1) { c.dropped = true; out.push('You are out of form, and dropped for the next match.'); }
  for (const q of broke) out.push(`A new record! ${E.newsOf(q)}`);
  let move = 0; if (f.bye) E.wave(c, m, won, out); else if (f.trip) { L.tripOn(c, res, out); c.goals = newGoals(c); c.next = {}; c.nets = E.sessions(c); if (c.trip === null && f.cup && f.final && won) c.titles++; } else move = turnPage(c, out, won); const first = honours(c), now = Object.keys(STRENGTHS).filter(k => has(c, k)); firsts = now.filter(k => !had.includes(k)); c.before = now; if (firsts.length && c.use.length < slots(c)) c.use = [...c.use, firsts[0]];
  const total = pay.reduce((a, q) => a + q[1], 0); c.last = { score, mark, star, won, res, foe: game.foe, goals, pay, total, form: [was, c.form], out, trophies: first, strengths: firsts.map(k => STRENGTHS[k].name), vince: off.b ? { ...off } : null, move, final: f.final, what: f.what, trip: f.trip, cup: !!f.cup, bye: !!f.bye, big: big && { ok: big.ok, t: E.bigText(big)[0] }, news: c.news };
  return [`You: ${score}. Rated ${mark} out of 10.`, ...goals.map(g => `${g.ok ? '\u2713' : '\u2717'} Goal: ${g.t}`), `${s(total, 'coin')} earned. Form: ${formWord(c.form).toLowerCase()}.`, ...out];
}
export function sitOut(c, foe, name) { // dropped: the side plays without you
  const won = Math.random() < 0.5; c.log = [`Dropped. The side ${won ? 'beat' : 'lost to'} ${foe}, ${name}`, ...c.log].slice(0, 6); c.dropped = false; c.form = Math.max(c.form, 40); round(c, won ? 1 : -1); const out = []; turnPage(c, out, false); c.news = { head: 'WHERE WERE YOU?', sub: `The side ${won ? 'won' : 'lost'} without you. You are back in for the next one.` }; return won;
}
// Everything a match needs to know about your career.
export function matchFor(c, f, name) {
  const b = f.big, [title, sub] = b ? E.bigText(b) : []; return { foe: f.foe, career: true, year: c.season, player: name, side: f.side, part: { pos: b ? b.down + 1 : c.pos }, goals: b ? [] : c.goals, heat: f.heat, pals: E.moods(c, f.side), ...(f.guest ? { guest: f.guest } : {}), ...(c.cap && !f.cup && !f.money && !b ? { lead: L.orders(c), youFirst: L.toss(c) } : {}), ...(f.types ? { types: f.types } : {}), ...(f.star ? { star: f.star } : {}), ...(f.mate ? { mate: f.mate } : {}), ...(b ? { moment: { ...b, title, sub } } : {}) };
}
export { MODES, E };
