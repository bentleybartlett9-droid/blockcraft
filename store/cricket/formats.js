// Match formats: who bats when, targets, simulated innings, Tests, tournament, career. No graphics in here.
import { LEVELS, STYLES, mixAttack } from './physics.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

// balls: per innings. day: daylight. white: white clothing and a red ball. bowl: you are the bowler.
export const MODES = {
  t20: { name: 'T20', blurb: '20 overs each, under lights.', balls: 120, rpb: 1.4, pw: 0.05 },
  odi: { name: 'One-day', blurb: '50 overs each, in the sun.', balls: 300, rpb: 0.93, pw: 0.029, day: true },
  test: { name: 'Test match', blurb: 'Two innings each over five days. Red ball.', balls: Infinity, test: true, rpb: 0.55, pw: 0.0155, day: true, white: true },
  t10: { name: 'T10', blurb: '10 overs each.', balls: 60, rpb: 1.75, pw: 0.066 },
  hundred: { name: '100-ball', blurb: '100 balls each, bowled in fives.', balls: 100, set: 5, rpb: 1.45, pw: 0.053 },
  super: { name: 'Super over', blurb: 'One over and two wickets each.', balls: 6, wickets: 2, rpb: 1.9, pw: 0.09, whole: true },
  cup: { name: 'World cup', blurb: 'Win three T10 knockouts to lift the trophy.', balls: 60, rpb: 1.75, pw: 0.066, cup: true },
  five: { name: 'Five-over bash', blurb: 'Five overs each, five wickets, every ball played.', balls: 30, wickets: 5, rpb: 1.9, pw: 0.075, whole: true },
  duel: { name: 'Pass the bat', blurb: 'Two players, one headset. Two overs each.', balls: 12, wickets: 3, rpb: 1.6, pw: 0.08, whole: true, duel: true },
  trio: { name: 'Three-way', blurb: 'Three players, one headset. Two overs each, an over at a time.', balls: 12, wickets: 3, rpb: 1.6, pw: 0.08, whole: true, duel: true, trio: true },
  chase: { name: 'Quick chase', blurb: '18 balls to win the match.', solo: true, balls: 18, wickets: 4, chase: true },
  sixes: { name: 'Six hitting', blurb: '12 balls to hit. How many can you clear?', solo: true, balls: 12 },
  targets: { name: 'Targets', blurb: 'Hit the ball through the glowing gate. 12 balls.', solo: true, balls: 12 },
  survival: { name: 'Survival', blurb: 'One wicket. The bowling keeps getting faster.', solo: true, balls: Infinity, wickets: 1, day: true, white: true },
  death: { name: 'Death overs', blurb: 'Five overs left and a big target. Go for it.', solo: true, balls: 30, wickets: 5, chase: true, hard: 1.3 },
  rearguard: { name: 'Save the Test', blurb: 'Six overs left, three wickets. Just survive.', solo: true, balls: 36, wickets: 3, day: true, white: true },
  boundary: { name: 'Boundaries only', blurb: '18 balls. Only fours and sixes count.', solo: true, balls: 18, wickets: 3 },
  express: { name: 'Express pace', blurb: 'The quickest bowler there is. 18 balls, three wickets.', solo: true, balls: 18, wickets: 3, face: 'pace' },
  spinweb: { name: 'Spin trial', blurb: 'A dusty pitch and big turn. 18 balls, three wickets.', solo: true, balls: 18, wickets: 3, day: true, white: true, face: 'spin' },
  nets: { name: 'Batting nets', blurb: 'Bat for as long as you like.', solo: true, balls: Infinity, day: true },
  pick: { name: 'Pick your ball', blurb: 'You choose the bowler, the speed and the ball.', solo: true, balls: Infinity, day: true },
  round: { name: '360 challenge', blurb: 'Score in all eight parts of the ground. You get 36 balls.', solo: true, balls: 36, day: true },
  slips: { name: 'Slips catching', blurb: 'Edges fly at your hands. Three drops and it is over.', solo: true, balls: Infinity, wickets: 3, day: true, white: true, hands: 'slips' },
  high: { name: 'High catches', blurb: 'Big hits drop out of the sky. Three drops and it is over.', solo: true, balls: Infinity, wickets: 3, hands: 'high' },
  own: { name: 'Set your target', blurb: 'You pick the score, the overs and the wickets. Then chase it.', solo: true, balls: 30, wickets: 5, chase: true, day: true },
  golden: { name: 'Golden wicket', blurb: 'One wicket each. Get out and your innings is over.', balls: 60, wickets: 1, rpb: 1.75, pw: 0.066, whole: true },
  boss: { name: 'Beat Tarrant', blurb: 'The boss. Face three overs from him, then get him out three times.', balls: 18, wickets: 3, rpb: 1.7, pw: 0.08, whole: true, boss: true },
  tour: { name: 'Tournament', blurb: 'Make your own cup or league, on this headset or online.', balls: 12, wickets: 3, rpb: 1.6, pw: 0.08 },
  versus: { name: 'Friend match', blurb: 'You against a friend. Two overs and three wickets each.', balls: 12, wickets: 3, rpb: 1.6, pw: 0.08, whole: true, hidden: true },
  show: { name: 'Showdown', blurb: 'One over. Most runs wins.', solo: true, balls: 6, hidden: true },
  daily: { name: 'Daily 12', blurb: 'The same 12 balls for everyone today.', solo: true, balls: 12, hidden: true },
  campaign: { name: 'Campaign', blurb: 'From the backyard to the final.', solo: true, balls: 12, wickets: 3, chase: true, hidden: true },
  team: { name: 'Bat together', blurb: 'You and a friend chase a total together.', solo: true, balls: 30, wickets: 5, chase: true, hidden: true },
  bowlnets: { name: 'Bowling nets', blurb: 'Bowl for as long as you like.', solo: true, balls: Infinity, day: true, bowl: true, rpb: 1 },
  zones: { name: 'Hit the spot', blurb: 'Land 12 balls in the glowing box. Hit the stumps for more.', solo: true, balls: 12, day: true, bowl: true, rpb: 1 },
  defend: { name: 'Last over', blurb: 'You have the ball. Stop them getting the runs.', solo: true, balls: 6, wickets: 3, bowl: true, rpb: 1.9 },
  allout: { name: 'Bowl them out', blurb: 'Take all ten wickets in as few balls as you can.', solo: true, balls: 90, wickets: 10, bowl: true, rpb: 1.3 },
  wickets: { name: 'Wicket hunt', blurb: 'Bowl 12 balls and take all the wickets you can.', solo: true, balls: 12, bowl: true, rpb: 1.3 },
};
// Lengths you can pick, in overs (0: no limit): the wickets that go with them, and how the computer bats in one.
// The eight parts of the ground, going round from straight on the off side.
export const PARTS = ['Long-off', 'Cover', 'Point', 'Third man', 'Fine leg', 'Square leg', 'Midwicket', 'Long-on'], partOf = (x, z, off) => Math.floor(Math.atan2(x * off, -z) / Math.PI * 4 + 8) % 8;
export const LENGTHS = { 1: [2, 1.9, 0.09], 2: [3, 1.75, 0.085], 5: [5, 1.9, 0.075], 10: [10, 1.75, 0.066], 20: [10, 1.4, 0.05], 50: [10, 0.93, 0.029], 0: [10, 1.2, 0.045] };
export const lengthOf = (overs, gold) => { const [w, rpb, pw] = LENGTHS[overs]; return { balls: overs ? overs * 6 : Infinity, wickets: gold ? 1 : w, rpb, pw }; };
const rules = (mode, opt) => { const f = { ...MODES[mode], ...opt }; f.balls ??= Infinity; return f; }; // opt: your own length for it. A save stores Infinity as null
export const TEAMS = ['Harbour Kings', 'Redback City', 'Northern Comets', 'Desert Foxes', 'Island Storm', 'Highland Bears', 'River Tigers'];
const STR = { rookie: 0.78, club: 0.86, pro: 1, legend: 1.12, insane: 1.25 }, NUMBER = ['first', 'second'];

// Everyone here is made up.
const SQUAD = {
  you: 'Archie Penrow,Dev Malkani,Tom Hessle,Kai Rowntree,Sol Addery,Nico Vantage,Ravi Dhanwal,Ollie Stroud,Jem Castleton,Zane Okoro,Finn Larkhill',
  away: 'Miles Tarrant,Yusuf Dellar,Cody Brannock,Arlo Whitgift,Theo Zelman,Imran Quelch,Beau Hartigan,Luca Pardoe,Seb Nyland,Otis Greaveley,Rory Fennick',
  'Harbour Kings': 'Dane Mortlock,Gus Ferriby,Lachie Dunmore,Haroon Vasey,Pete Culloden,Eli Marchbank,Vik Sarangan,Bo Trelawn,Hugo Stannard,Mac Oduya,Reg Pinder',
  'Redback City': 'Jarrah Colt,Wes Tillbrook,Noah Garrity,Aman Sidhal,Clem Rusk,Toby Whelan,Ziggy Mbeki-Lane,Dale Corrigan,Rhys Banyard,Kit Osmond,Vince Lomas',
  'Northern Comets': 'Alfie Thornby,Joss Heckmond,Nikhil Barwal,Ewan Skelding,Harry Ostler,Reece Dunford,Tariq Holme,Callum Birtwell,Jude Ackroyd,Sam Whinfell,Ned Garsdale',
  'Desert Foxes': 'Zayd Marwani,Omar Quillan,Bilal Tashkar,Faris Hadlow,Rashid Amberley,Karim Doost,Idris Sallow,Nadeem Farrar,Jalal Voss,Sami Rookwood,Hamza Dunestan',
  'Island Storm': 'Delroy Hamblin,Kemar Fontaine,Andre Whitlock,Jaden St Clare,Marlon Pryce-Bell,Tyrell Augustine,Devon Laroche,Shai Beckles,Romario Finch,Curtis Merrow,Winston Dacre',
  'Highland Bears': 'Angus Strathy,Fergus Mowatt,Callan Dunrae,Struan Keir,Lewis Abernock,Hamish Torrance,Blair Lochley,Gregor Fyvie,Ross Tulloch,Magnus Orrin,Craig Balfron',
  'River Tigers': 'Arjun Tamhane,Sajid Barua,Rohan Mirpuri,Kabir Selwyn,Tanvir Hoque,Pranav Iyengar-Shaw,Nabil Sorker,Ishan Dhole,Mahir Kundal,Vihaan Rupra,Joy Talukar',
};
const ATTACK = ['fast', 'swing', 'off', 'medium', 'leg'];

export class Innings { // one side's batting, ball by ball. who: 'you' or 'foe'
  constructor(o) { Object.assign(this, { who: 'you', runs: 0, wickets: 0, balls: 0, extras: 0, fours: 0, sixes: 0, best: 0, faced: 0, made: 0, lost: 0, over: [], maxBalls: Infinity, maxWickets: 10, target: null, set: 6, done: false, won: false }, o); }
  add({ runs = 0, wicket = false, wide = false, carry = 0, runout = false, how = '', by = 0 }) {
    if (this.done) return;
    if (this.balls % this.set === 0 && this.over.some(x => x !== 'Wd')) this.over = [];
    if (wide) { this.runs++; this.extras++; this.over.push('Wd'); }
    else {
      this.balls++; this.faced++; this.runs += runs; this.made += runs; if (wicket) { this.wickets++; this.lost++; if (runout) this.runouts = (this.runouts || 0) + 1; }
      if (runs === 4) this.fours++; if (runs === 6) { this.sixes++; this.best = Math.max(this.best, carry); }
      this.over.push(wicket ? 'W' : String(runs));
    }
    this.tally(runs, wicket, wide, how || (runout ? 'run out' : ''), by); this.check();
  }
  // ---- the scorecard: who has faced and bowled what ----
  deal(order, attack, me = -1) { // names in batting order, and the bowlers, who take an over each in turn
    this.order = order; this.field = attack; this.meAt = me; const b = attack.bowlers.map((n, i) => { const st = (attack.types || ATTACK)[i % 5]; return { n, st, k: STYLES[st].kind, b: 0, r: 0, w: 0 }; });
    this.bats = []; this.on = [0, 1]; this.in(); this.in(); this.bowl = b; if (attack.turns) { b[0].turns = attack.turns; b[0].o = 0; } this.cur = 0; return this;
  }
  in() { this.bats.push({ n: this.order[this.bats.length % this.order.length], r: 0, b: 0, f: 0, s: 0, out: '', ...(this.bats.length === this.meAt ? { me: true } : {}) }); return this.bats.length - 1; }
  catcher(i) { const a = this.field.names, B = this.bowl[this.cur].n; i %= a.length; return i === 10 ? B : a[i] === B ? a[10] : a[i]; } // who is standing where: the tenth man out there is bowling
  tally(runs, wicket, wide, how, by) {
    if (!this.bats) return; const B = this.bowl[this.cur], s = this.bats[this.on[0]];
    if (wide) { B.r++; return; }
    s.b++; s.r += runs; B.b++; B.r += runs; if (runs === 4) s.f++; if (runs === 6) s.s++;
    if (wicket) {
      if (how !== 'run out') B.w++;
      const c = this.catcher(by ?? 0), text = how === 'run out' ? 'run out' : how === 'c' ? (c === B.n ? `c & b ${B.n}` : `c ${c} b ${B.n}`) : how === 'hw' ? `hit wkt b ${B.n}` : how === 'st' ? `st ${c} b ${B.n}` : how === 'lbw' ? `lbw b ${B.n}` : `b ${B.n}`;
      if (this.maxWickets === Infinity && this.who === 'you') s.outs = (s.outs || 0) + 1; // practice: the same batter carries on
      else { s.out = text; if (this.wickets < this.maxWickets) { this.on[0] = this.in(); if (s.p !== undefined) this.bats[this.on[0]].p = s.p; } }
    } else if (runs % 2) this.on.reverse();
    if (this.balls % this.set === 0) { this.on.reverse(); this.cur = (this.cur + 1) % this.bowl.length; if (B.turns) { B.o = (B.o + 1) % B.turns.length; B.st = B.turns[B.o]; B.k = STYLES[B.st].kind; } }
  }
  sim(x) { // one played-out ball
    if (this.balls % this.set === 0 && this.over.some(q => q !== 'Wd')) this.over = []; this.over.push(x < 0 ? 'W' : String(x));
    this.balls++; if (x < 0) this.wickets++; else { this.runs += x; if (x === 4) this.fours++; if (x === 6) this.sixes++; }
    const u = Math.random(); this.tally(Math.max(0, x), x < 0, false, x < 0 ? (u < 0.6 ? 'c' : u < 0.82 ? 'b' : u < 0.95 ? 'lbw' : 'run out') : '', Math.floor(Math.random() * 11));
  }
  get mine() { return this.who === 'you' && !!this.striker?.me; } // career: you are on strike
  get striker() { return this.bats?.[this.on[0]]; }
  get partner() { return this.bats?.[this.on[1]]; }
  get bowler() { return this.bowl?.[this.cur]; }
  check() {
    if (this.target !== null && this.runs >= this.target) this.done = this.won = true;
    else if (this.balls >= this.maxBalls || this.wickets >= this.maxWickets) this.done = true;
    return this.done;
  }
  get overs() { return this.set === 5 ? `${this.balls}` : `${Math.floor(this.balls / 6)}.${this.balls % 6}`; }
  get atBreak() { return this.balls > 0 && this.balls % this.set === 0 && this.over.at(-1) !== 'Wd'; } // a wide to start an over is not the end of one
}

// One simulated ball. r: runs wanted per ball, pw: chance of a wicket.
export function simBall(r, pw) {
  const x = Math.random(); if (x < pw) return -1;
  const p6 = 0.03 * r * r, p4 = 0.095 * r, p2 = 0.06 * Math.min(1.2, r), p1 = Math.max(0.05, r - 6 * p6 - 4 * p4 - 2 * p2); let u = (x - pw) / (1 - pw);
  for (const [p, v] of [[p6, 6], [p4, 4], [p2, 2], [p1, 1]]) { if (u < p) return v; u -= p; }
  return 0;
}

const BOSS = ['Tarrant', 'Angry Tarrant', 'Last-stand Tarrant', 'Tarrant', 'Tarrant', 'Tarrant', 'Tarrant', 'Tarrant', 'Tarrant', 'Tarrant', 'Tarrant'];
export const bossLevel = l => ({ rookie: 'club', club: 'pro', pro: 'legend' }[l] || l); // always a step harder than you play
export class Game {
  // pace: 'all', or 'key' (play some overs, simulate the rest). role: 'bat', 'bowl' or 'both'.
  constructor(mode, level, pace, role = 'bat', o = {}) {
    this.mode = mode; this.level = level; this.pace = pace; this.role = role; this.f = rules(mode, o.opt); this.card = []; this.round = 0; this.over = false; this.innings = null; this.ballsLeft = this.f.test ? 2700 : Infinity;
    this.foe = this.f.duel ? 'Player 2' : pick(TEAMS); this.youFirst = this.f.duel || Math.random() < 0.5; this.balls = this.f.balls; if (this.f.boss) { this.foe = 'Tarrant'; this.person = true; this.youFirst = true; } Object.assign(this, o); // o.opt: a length of your own. o.names: who is playing, when it is not simply you. o.person: the other side is a real one
  }
  static load(d) { const g = Object.assign(Object.create(Game.prototype), d); g.f = rules(g.mode, g.opt); g.ballsLeft ??= Infinity; g.balls ??= Infinity; if (g.innings) { for (const k of ['maxBalls', 'maxWickets']) g.innings[k] ??= Infinity; g.innings = Object.assign(Object.create(Innings.prototype), g.innings); if (!g.innings.bats) g.deal(g.innings); } if (g.seats) { g.seats = g.seats.map(n => Object.assign(Object.create(Innings.prototype), n)); g.innings = g.seats[g.seat]; } return g; }
  save() { const { f, ...d } = this; return JSON.parse(JSON.stringify(d)); } // Infinity is stored as null
  get solo() { return !!this.f.solo; }
  get bowling() { return !!this.innings && this.innings.who === 'foe' && !this.f.duel; }
  squad(who) {
    const l = k => SQUAD[k].split(','); if (this.f.trio) { const s = l(who === 'foe' ? 'away' : 'you'); if (who === 'you') s[0] = this.names[this.seat]; return s; } if (this.mode === 'versus') { const h = (who === 'you') === !!this.home, s = l(h ? 'you' : 'away'), n = this.sides?.[h ? 0 : 1]; if (n) s[0] = n; return s; } if (this.pair && who === 'you') { const s = l('you'); s.splice(0, 2, ...this.pair); return s; }
    if (who === 'foe') { const s = l(SQUAD[this.foe] ? this.foe : 'away'); if (this.f.duel && this.names) s[0] = this.names[1]; return s; } const s = l('you'); if (this.f.duel && this.names) s[0] = this.names[0]; if (this.part) { s.splice(this.part.pos, 0, this.player || 'You'); s.length = 11; return s; } if (this.player && !this.f.duel) s[0] = this.player; return s;
  }
  deal(n) {
    if (this.f.boss) return n.deal(n.who === 'foe' ? [...BOSS] : this.squad('you'), n.who === 'you' ? { names: SQUAD['Desert Foxes'].split(','), types: ['fast'], turns: ['fast', 'leg', 'express', 'swing', 'off'], bowlers: ['Tarrant'] } : { names: this.squad('you'), types: mixAttack(), bowlers: [this.player || 'You'] }); // one man against you: he bowls every over, and has three lives with the bat
    const s = this.squad(n.who), a = this.squad(n.who === 'you' ? 'foe' : 'you'), own = n.who === 'foe' && this.player && !this.part && !this.f.duel; if (this.him && n.who === 'you') s.fill(this.him === 'louis' ? 'Louis' : this.him === 'tarrant' ? 'Tarrant' : String(this.him).slice(0, 12)); return n.deal(s, { names: a, types: this.mode === 'versus' ? null : this.types || mixAttack(), bowlers: own ? [a[0], a[9], a[8], a[10], a[7]] : [a[9], a[10], a[7], a[8], a[6]] }, this.part && n.who === 'you' ? this.part.pos : -1); // in a career you are one of the eleven
  }
  get me() { return this.f.duel ? 'Player 1' : 'You'; }
  name(who) { return this.f.trio ? this.names[this.seat] : this.names ? this.names[who === 'you' ? 0 : 1] : who === 'you' ? this.me : this.foe; }
  total(who) { return this.card.filter(c => c.who === who).reduce((s, c) => s + c.runs, 0); }
  get day() { return this.f.test ? Math.min(5, Math.floor((2700 - this.ballsLeft) / 540) + 1) : 1; }
  get wear() { return this.f.test ? Math.min(1, (2700 - this.ballsLeft + (this.innings?.balls || 0)) / 2700) : Math.min(0.35, (this.card.length * 0.15) + (this.innings?.balls || 0) / 1500); }
  get powerplay() { const n = this.innings; return !!n && !this.solo && !this.f.test && !this.f.whole && n.balls < n.maxBalls * 0.3; }
  plays(who) { return this.f.duel || this.role === 'both' || (who === 'you') === (this.role === 'bat'); }

  // ---- three players, an over at a time in turn. seats: an innings for each of them, and seat: who is in ----
  trio() {
    this.names ??= ['Player 1', 'Player 2', 'Player 3']; this.seats = this.names.map((_, i) => { this.seat = i; return this.deal(new Innings({ maxBalls: 6, cap: this.balls, maxWickets: this.f.wickets })); }); this.seat = 0; this.innings = this.seats[0];
    return this.turn(`${this.names[0]} bats first. One over, then pass the headset on.`);
  }
  table() { return this.seats.map((n, i) => [this.names[i], n]).sort((a, b) => b[1].runs - a[1].runs); }
  turn(sub, title) { const n = this.innings, who = this.names[this.seat]; return { title: title || `${who} to bat`, sub, lines: [this.seats.map((q, i) => `${this.names[i]} ${this.fmt({ runs: q.runs, wkts: q.wickets })}`).join('     '), n.wickets ? `${who} has ${n.maxWickets - n.wickets} wicket${n.maxWickets - n.wickets === 1 ? '' : 's'} left.` : `${n.maxWickets} wickets each over the whole match.`], go: 'Start batting' }; }
  passOn() {
    const s = this.seats, N = s.length, can = n => n.balls < n.cap && n.wickets < n.maxWickets; let title = '', j = [...Array(N)].map((_, k) => (this.seat + k + 1) % N).find(q => can(s[q]));
    if (j === undefined) {
      const top = Math.max(...s.map(n => n.runs)), tied = s.filter(n => n.runs === top); if (tied.length < 2) return this.trioEnd();
      for (const n of tied) { n.cap = n.balls + 6; n.maxWickets = n.wickets + 2; n.on = n.on.map(i => n.bats[i].out ? n.in() : i); } j = s.indexOf(tied[0]); title = `Tied on ${top}! One more over each`;
    }
    const n = s[j], rest = s.filter(q => q !== n), last = n.balls + 6 >= n.cap && !rest.some(can), best = Math.max(...rest.map(q => q.runs)); if (last && n.runs > best) return this.trioEnd();
    this.seat = j; this.innings = n; n.done = n.won = false; n.maxBalls = Math.min(n.cap, n.balls + 6); n.target = last ? best + 1 : null; const who = this.names[j], need = best + 1 - n.runs;
    return this.turn(last ? `${who} needs ${need} to win from ${n.maxBalls - n.balls} balls.` : title ? `${who} goes first.` : `Pass the headset to ${who}. ${need > 1 ? `${need - 1} behind.` : need === 1 ? 'Level at the top.' : 'In front.'}`, title);
  }
  trioEnd() {
    this.over = true; const T = this.table(), [[w, a], [, b]] = T, d = a.runs - b.runs; this.card = this.seats.map((n, i) => ({ who: 'you', n: this.names[i], runs: n.runs, wkts: n.wickets, balls: n.balls, ...this.sheet(n) }));
    return { title: `${w} wins!`, sub: `By ${d} run${d === 1 ? '' : 's'}.`, lines: T.map(([n, q], i) => `${i + 1}.  ${n}: ${q.runs}/${q.wickets} from ${q.balls} balls. Fours ${q.fours}, sixes ${q.sixes}.`), win: true, end: true };
  }
  // Begin. Returns a screen to show, or null to start at once.
  start() {
    if (this.f.trio) return this.trio();
    if (this.solo) {
      const o = { who: this.f.bowl ? 'foe' : 'you', maxBalls: this.f.balls, maxWickets: this.f.wickets ?? Infinity };
      if (this.f.chase) o.target = Math.round(this.f.balls / 6 * LEVELS[this.level].rpo * (this.f.hard || 1) * rnd(0.85, 1.15)) + 1;
      if (this.goal) o.target = this.goal; if (this.mode === 'defend') o.target = Math.round(rnd(9, 16));
      this.innings = this.deal(new Innings(o)); if (this.pair) this.innings.bats.forEach((b, i) => { b.p = i; }); return null; // batting together: every batter belongs to one of you
    }
    const toss = this.f.duel ? `${this.name(this.youFirst ? 'you' : 'foe')} bats first.` : `${this.f.cup ? ['Quarter-final', 'Semi-final', 'Final'][this.round] + ': y' : 'Y'}ou play ${this.foe}. ${this.youFirst ? 'You' : 'They'} bat first.`;
    return this.advance(toss, []);
  }
  fmt(c) { const w = c.so ? this.f.wickets === 1 ? 1 : 2 : this.f.wickets ?? 10; return `${c.runs}${c.wkts >= w ? (w === 1 ? ' out' : ' all out') : '/' + c.wkts}${c.dec ? ' dec' : ''}`; }
  sum() { return this.card.map(c => `${c.so ? 'Super over, ' : ''}${this.part && c.who === 'you' ? this.side || 'Your team' : this.name(c.who)}: ${this.fmt(c)}`); }
  // Move on to the next innings somebody has to play, simulating any that nobody does.
  advance(sub, extra) {
    for (;;) {
      const e = this.result(extra); if (e) return e;
      const k = this.card.length, who = this.youFirst === (k % 2 === 0) ? 'you' : 'foe', other = who === 'you' ? 'foe' : 'you', last = k === (this.f.test ? 3 : 1);
      const o = { who, maxBalls: this.f.test ? this.ballsLeft : this.balls, maxWickets: this.f.wickets ?? 10, set: this.f.set ?? 6 }; if (last) o.target = this.total(other) - this.total(who) + 1;
      if (!this.plays(who)) { this.simulate(o); continue; }
      this.innings = this.deal(new Innings(o)); this.innings.check(); const n = this.innings, bat = who === 'you';
      const lead = this.total(who) - this.total(other), verb = this.f.duel ? `${this.name(who)} needs` : bat ? 'You need' : `${this.foe} need${this.person ? 's' : ''}`;
      const brief = n.target !== null ? `${verb} ${n.target} to win${this.f.test ? `, with ${Math.floor(this.ballsLeft / 6)} overs left` : n.maxBalls < 1e6 ? ` from ${n.maxBalls} balls` : ''}.`
        : this.f.test && k ? `${bat ? 'You' : 'They'} ${lead === 0 ? 'start level' : lead > 0 ? `lead by ${lead}` : `trail by ${-lead}`}. Day ${this.day}.` : `${this.f.duel || bat ? 'Set a target.' : 'Bowl them out.'}${this.f.test ? '' : n.maxBalls < 1e6 ? ` ${n.maxBalls} balls.` : ' No limit on overs.'}${n.maxWickets === 1 ? ' One wicket.' : ''}`;
      const nth = this.f.test && k > 1 ? ` ${NUMBER[1]} innings` : this.f.test ? ` ${NUMBER[0]} innings` : '';
      return { title: this.f.duel || (this.names && bat) ? `${this.name(who)} to bat` : bat ? `You bat${nth ? ',' + nth : ''}` : `You bowl${nth ? ',' + nth : ''}`, sub: k ? brief : sub, lines: [...(k ? this.sum() : [brief]), ...(this.main || this.card.some(c => c.who === 'you') ? [] : this.goals || []).map(g => `Goal: ${goalText(g)} (${g.coins} coins)`)], go: this.f.duel || bat ? 'Start batting' : 'Start bowling' };
    }
  }
  playOut(who, runs, wkts, balls, max, target, form = 1) { // one ball between players nobody is controlling
    const f = this.f, str = who === 'you' ? 1 : STR[this.level]; let r = f.rpb * str * form;
    if (target !== null) { const need = (target - runs) / (max - balls); r = f.test ? (need < 0.8 ? Math.max(r, need) : r * 0.7) : Math.min(2.6, Math.max(r * 0.75, need * 1.04)); }
    else if (!f.test) r *= 0.82 + 0.4 * balls / max;
    return simBall(r, Math.min(0.3, f.pw * (1 + Math.max(0, wkts - 5) * 0.16) / str * Math.pow(r / f.rpb, 1.25)));
  }
  // Career: play the match on until you are on strike. Returns what happened, or null if it is your turn already.
  wait() {
    const n = this.innings; if (!this.part || n.done || n.mine) return null; const from = [n.runs, n.wickets, n.balls];
    while (!n.done && !n.mine) {
      if (n.balls % n.set === 0 && this.wouldDeclare(n.who, n.who === 'you' ? 'foe' : 'you', n.runs, n.wickets, n.balls, n.target) && !n.on.some(i => n.bats[i].me)) { this.declare(); break; }
      n.sim(this.playOut(n.who, n.runs, n.wickets, n.balls, n.maxBalls, n.target)); n.check();
    }
    return { runs: n.runs - from[0], wickets: n.wickets - from[1], balls: n.balls - from[2] };
  }
  simulate(o) {
    const f = this.f, c = { who: o.who, runs: 0, wkts: 0, balls: 0 }, other = o.who === 'you' ? 'foe' : 'you', target = o.target ?? null, form = rnd(0.88, 1.12), max = o.maxBalls, card = this.deal(new Innings(o));
    while (c.balls < max && c.wkts < o.maxWickets) {
const x = this.playOut(o.who, c.runs, c.wkts, c.balls, max, target, form); c.balls++; card.sim(x);
      if (x < 0) c.wkts++; else c.runs += x;
      if (target !== null && c.runs >= target) break;
      if (this.wouldDeclare(o.who, other, c.runs, c.wkts, c.balls, target)) { c.dec = true; break; }
    }
    if (f.test) this.ballsLeft -= c.balls;
    this.card.push(Object.assign(c, this.sheet(card))); return c;
  }
  sheet(n) { return { bats: n.bats, bowl: n.bowl, on: n.on, extras: n.extras, set: n.set, ...(n.shots?.length ? { shots: n.shots } : {}) }; }
  wouldDeclare(who, other, runs, wkts, balls, target) {
    if (!this.f.test || target !== null) return false; const lead = this.total(who) + runs - this.total(other);
    return (this.card.length < 2 && runs > 480 && wkts > 5) || (this.card.length === 2 && lead > 320 && this.ballsLeft - balls < 800);
  }
  // Between overs in a "key overs" match: play the next overs out from how the innings has been going.
  skip(overs) {
    const n = this.innings, f = this.f, b = (f.rpb || 1) * (n.who === 'foe' ? STR[this.level] : 1), base = f.pw || 0.05, from = n.runs, w = n.wickets, b0 = n.balls, plays = overs * n.set;
    for (let i = 0; i < plays && !n.done; i++) {
      let r = (n.made + b * 24) / (n.faced + 24); const pw = (n.lost + base * 60) / (n.faced + 60);
      if (n.target !== null && n.maxBalls < 1e6 && !f.test) r = Math.max(r, (n.target - n.runs) / (n.maxBalls - n.balls)); // chasing: keep up with the rate
      r = Math.min(b * 1.7, Math.max(b * 0.5, r)); const x = simBall(r, Math.min(base * 2.2, Math.max(base * 0.5, pw)));
      n.sim(x); n.check();
    }
    n.over = []; this.foeDeclares(); return { runs: n.runs - from, wickets: n.wickets - w, overs: Math.round((n.balls - b0) / n.set) };
  }
  foeDeclares() { const n = this.innings; if (this.bowling && !n.done && this.wouldDeclare('foe', 'you', n.runs, n.wickets, n.balls, n.target)) { this.declare(); return true; } return false; }
  // How many overs to simulate after the one just played, so an innings takes about ten overs.
  jump() {
    const n = this.innings; if (this.solo || this.part || this.pace === 'all' || this.f.whole || !n.atBreak || n.done) return 0;
    if (this.f.test) return 7;
    const left = (n.maxBalls - n.balls) / n.set; if (left <= 2) return 0; // always play the finish
    return Math.min(Math.ceil(left - 2), this.balls > 200 ? 7 : this.balls > 80 ? 2 : 1);
  }
  // Rain takes a fifth of the balls away. Returns what to tell the players, or null.
  rain() {
    const n = this.innings; if (this.solo || this.f.whole || this.rained || n.done) return null; this.rained = true;
    if (this.f.test) { const lost = Math.min(90, Math.max(0, Math.floor((this.ballsLeft - n.balls) / 6) * 6 - 60)); this.ballsLeft -= lost; n.maxBalls -= lost; return lost ? `${lost / 6} overs lost` : null; }
    const cut = Math.floor(this.balls * 0.2 / n.set) * n.set; if (n.maxBalls - n.balls <= cut + n.set) return null; n.maxBalls -= cut;
    if (n.target !== null) n.target = Math.max(n.runs + 1, Math.round(n.target * 0.84)); else this.balls -= cut;
    return `${cut / n.set}${n.set === 5 ? ' sets' : ' overs'} lost${n.target !== null ? `. New target ${n.target}` : ''}`;
  }
  declare() { this.innings.done = true; this.innings.dec = true; }
  // The innings being played has ended. Returns the next screen.
  next() {
    const n = this.innings; if (this.f.trio) return this.passOn();
    if (this.solo) { if (this.f.chase && !this.pair && !n.won && n.runs === n.target - 1) return this.oneMore(n); this.over = true; return this.soloEnd(); }
    this.card.push({ who: n.who, runs: n.runs, wkts: n.wickets, balls: n.balls, dec: n.dec, ...this.sheet(n) }); if (this.f.test) this.ballsLeft -= n.balls;
    (this.played ??= []).push({ who: n.who, runs: n.made, wkts: n.lost - (n.runouts || 0), faced: n.faced });
    if (this.part) return this.advance('', [this.mineLine(n)]);
    return this.advance('', [n.who === 'you' || this.f.duel ? `Fours ${n.fours}, sixes ${n.sixes}${n.best ? `, longest ${Math.round(n.best)} m` : ''}.` : `You bowled ${n.faced} balls for ${n.made} runs and ${n.lost - (n.runouts || 0)} wickets.`]);
  }
  mineLine(n) { const b = n.bats.find(x => x.me); return b && (b.b || b.out) ? `You made ${b.r}${b.out ? '' : ' not out'} from ${b.b} balls.` : 'You did not get to bat.'; }
  // Is it over? k innings are complete.
  result(extra) {
    const f = this.f, k = this.card.length, a = this.total('you'), b = this.total('foe'), c = this.card.at(-1); if (!k) return null; const maxW = f.wickets ?? 10, res = a > b ? 1 : a < b ? -1 : 0;
    const beat = w => `${this.name(w)} won`;
    if (!f.test) { if (k < 2) return null; const winner = res > 0 ? 'you' : 'foe'; if (this.main) return this.finish(res, res === 0 ? 'Level again.' : `${beat(winner)} the super over ${a > b ? a : b} to ${a > b ? b : a}.`, extra); return this.finish(res, res === 0 ? 'Scores level.' : c.who === winner ? `${beat(winner)} by ${maxW - c.wkts} wicket${maxW - c.wkts === 1 ? '' : 's'}.` : `${beat(winner)} by ${Math.abs(a - b)} run${Math.abs(a - b) === 1 ? '' : 's'}.`, extra); }
    if (k === 3) { const twice = c.who, one = twice === 'you' ? 'foe' : 'you'; if ((c.wkts >= 10 || c.dec) && this.total(twice) < this.total(one)) return this.finish(one === 'you' ? 1 : -1, `${beat(one)} by an innings and ${Math.abs(a - b)} run${Math.abs(a - b) === 1 ? '' : 's'}.`, extra); }
    if (k === 4) {
      const mine = this.total(c.who), theirs = this.total(c.who === 'you' ? 'foe' : 'you');
      if (mine > theirs) return this.finish(res, `${beat(c.who)} by ${10 - c.wkts} wicket${c.wkts === 9 ? '' : 's'}.`, extra);
      if (c.wkts >= 10) return mine === theirs ? this.finish(0, 'Scores level. A tied Test!', extra) : this.finish(res, `${beat(c.who === 'you' ? 'foe' : 'you')} by ${theirs - mine} run${theirs - mine === 1 ? '' : 's'}.`, extra);
      return this.finish(null, 'Time ran out.', extra);
    }
    return this.ballsLeft <= 0 ? this.finish(null, 'Time ran out.', extra) : null;
  }
  finish(res, how, extra = []) {
    if (res === 0 && !this.f.test && !this.tie) return this.superOver(); // tie: a league, where level is a result of its own
    this.restore(); const f = this.f, lines = this.sum();
    if (f.cup && res > 0 && this.round < 2) {
      this.round++; const old = this.foe; while (this.foe === old) this.foe = pick(TEAMS); this.card = []; this.youFirst = Math.random() < 0.5; this.balls = f.balls; this.rained = false;
      return { title: 'You are through!', sub: how, lines: [...lines, `Next: the ${['', 'semi-final', 'final'][this.round]} against ${this.foe}.`], go: 'Next match', restart: true, win: true };
    }
    this.over = true; this.res = res;
    return { title: res === null ? 'Match drawn' : res === 0 ? 'Match tied' : this.names && res > 0 && !f.duel ? `${this.names[0]} wins!` : f.duel ? `${this.name(res > 0 ? 'you' : 'foe')} wins!` : f.cup ? (res > 0 ? 'World champions!' : 'Knocked out') : f.boss && res > 0 ? 'You beat Tarrant!' : res > 0 ? 'You win!' : `${this.foe} win${this.person ? 's' : ''}`, sub: how, lines: [...lines, ...extra], win: res > 0 || (f.duel && res !== 0), end: true };
  }
  // Level after a match: an over each decides it, with two wickets. Whoever batted second goes in first. Still level: another one.
  superOver() {
    const lines = this.sum(), again = !!this.main; this.main ??= { card: this.card, opt: this.opt, balls: this.balls, pos: this.part?.pos }; this.youFirst = this.card.at(-1).who === 'you'; this.card = [];
    this.opt = { ...this.main.opt, name: 'Super over', balls: 6, wickets: this.f.wickets === 1 ? 1 : 2, set: 6, rpb: 1.9, pw: 0.09, whole: true }; this.f = rules(this.mode, this.opt); this.balls = 6; if (this.part) this.part = { ...this.part, pos: 0 };
    const s = this.advance('', []); return s.end ? { ...s, lines: [...(s.lines || [])] } : { ...s, title: again ? 'Level again! Another super over' : 'Tied! Super over', sub: `${s.title}. ${s.sub || s.lines.at(-1)}`, lines: [...lines, 'One over each, two wickets each. The most runs wins.'].slice(-4) };
  }
  restore() { // the match itself comes back, with the super over added to its scorecard
    const m = this.main; if (!m) return; this.main = null; this.card = [...m.card, ...this.card.map(c => ({ ...c, so: true }))]; this.opt = m.opt; this.balls = m.balls ?? Infinity; this.f = rules(this.mode, this.opt); if (this.part) this.part = { ...this.part, pos: m.pos };
  }
  oneMore(n) { // a chase that ended level: they bat an over, and you go after it
    const c = { runs: 0, wkts: 0, balls: 0 }, r = 1.55 * STR[this.level]; while (c.balls < 6 && c.wkts < 2) { const x = simBall(r, 0.1); c.balls++; if (x < 0) c.wkts++; else c.runs += x; }
    const again = this.first !== undefined; this.first ??= n.runs; this.innings = this.deal(new Innings({ who: 'you', maxBalls: 6, maxWickets: 2, target: c.runs + 1 }));
    return { title: again ? 'Level again! Another super over' : 'Tied! Super over', sub: `They made ${c.runs}/${c.wkts} in their over.`, lines: [`You need ${c.runs + 1} from 6 balls, with 2 wickets.`], go: 'Start batting' };
  }
  soloEnd() {
    const n = this.innings, m = this.mode, sub = `Fours ${n.fours}, sixes ${n.sixes}${n.best ? `, longest ${Math.round(n.best)} m` : ''}.`;
    if (m === 'rearguard') { const ok = n.balls >= n.maxBalls && n.wickets < n.maxWickets; return { title: ok ? 'Test saved!' : 'All out. Test lost', sub: `You lasted ${n.balls} of ${n.maxBalls} balls. ${sub}`, win: ok, end: true }; }
    if (this.first !== undefined) return { title: n.won ? 'You won the super over!' : `Lost the super over by ${n.target - 1 - n.runs}`, sub: `Level on ${this.first}, then ${n.runs}/${n.wickets} in the super over. They made ${n.target - 1}.`, win: n.won, end: true, score: this.first };
    if (this.f.chase) { const d = n.target - 1 - n.runs; return { title: n.won ? this.pair ? 'You chased it down together!' : 'You won the chase!' : d === 0 ? 'It is a tie' : `Lost by ${d} run${d === 1 ? '' : 's'}`, sub: `${n.runs}/${n.wickets}. ${sub}`, win: n.won, end: true, score: n.runs }; }
    if (m === 'defend') { const d = n.target - 1 - n.runs; return { title: n.won ? 'They got home' : d === 0 ? 'It is a tie' : `You won by ${d} run${d === 1 ? '' : 's'}!`, sub: `They made ${n.runs}/${n.wickets}. They needed ${n.target}.`, win: !n.won && d > 0, end: true }; }
    if (m === 'daily' || m === 'show') { const s = Math.max(0, n.runs - 5 * n.wickets); return { title: `${s} point${s === 1 ? '' : 's'}`, sub: `${n.runs} run${n.runs === 1 ? '' : 's'}${n.wickets ? `, less ${n.wickets * 5} for getting out ${n.wickets === 1 ? 'once' : n.wickets === 2 ? 'twice' : n.wickets + ' times'}` : ' and never out'}.`, end: true, score: s }; }
    if (m === 'zones') return { title: `${n.runs} points`, sub: `${n.hits || 0} of ${n.balls} balls in the box.`, end: true, score: n.runs };
    if (m === 'allout') { const all = n.wickets >= 10, s = n.wickets * 10 + (all ? n.maxBalls - n.balls : 0); return { title: all ? `All out in ${n.balls} balls!` : `${n.wickets} of 10 wickets`, sub: `${s} points: 10 a wicket, and 1 for each ball you had left. They made ${n.runs}.`, win: all, end: true, score: s }; }
    if (this.f.bowl) return { title: `${n.wickets} wicket${n.wickets === 1 ? '' : 's'}`, sub: `${n.balls} balls, ${n.runs} runs.`, end: true, score: n.wickets };
    if (m === 'round') { const lit = (n.lit || []).length, left = lit === 8 ? n.maxBalls - n.balls : 0; return { title: lit === 8 ? 'All the way round!' : `${lit} of 8 parts`, sub: `${lit * 10 + left * 2} points: 10 a part${lit === 8 ? `, and 2 for each of the ${left} balls you had left` : ''}. ${n.runs} runs.`, lines: lit < 8 ? [`Still to get: ${PARTS.filter((_, i) => !(n.lit || []).includes(i)).join(', ')}.`] : [], win: lit === 8, end: true, score: lit * 10 + left * 2 }; }
    if (this.f.hands) return { title: `${n.runs} catch${n.runs === 1 ? '' : 'es'}`, sub: n.runs ? `Best run without a drop: ${n.streak || 0}.` : 'Watch the ball all the way into your hands.', win: n.runs >= 20, end: true, score: n.runs };
    if (m === 'targets') return { title: `${n.runs} points`, sub: `${n.hits || 0} gates from ${n.balls} balls.`, end: true, score: n.runs };
    return { title: `You scored ${n.runs}`, sub: m === 'survival' ? `You lasted ${n.balls} balls. ${sub}` : sub, end: true, score: n.runs };
  }
}

// ---------- career: one batter's life in cricket ----------
export const TIERS = ['Village club', 'State side', 'National team'];
const SEASON = [['t10', 't20', 't10', 't20', 'odi'], ['t20', 'odi', 't20', 'test', 't20'], ['odi', 't20', 'test', 'odi', 'test']], VENUES = [['village', 'orroroo', 'brokenhill', 'adelaide', 'arena'], ['gabba', 'adelaide', 'scg', 'hobart', 'mcg'], ['perth', 'lords', 'eden', 'gabba', 'mcg']];
const PAR = { t10: 16, t20: 24, odi: 36, test: 62 }, ORDER = [1.15, 1.15, 1.05, 0.9, 0.75]; // a fair match in runs, and less is asked further down
export const FIRST_POS = 2, LAST_POS = ORDER.length - 1;
export function newCareer() {
  const c = { v: 3, tier: 0, season: 1, match: 0, pos: FIRST_POS, form: 50, coins: 0, dropped: false, played: 0, won: 0, inns: 0, outs: 0, runs: 0, balls: 0, fours: 0, sixes: 0, high: 0, highNo: false, fifties: 0, hundreds: 0, goalsMet: 0, log: [], goals: [] };
  c.goals = newGoals(c); return c;
}
export function upgradeCareer(c) { // the first version had you bowling as well: keep the batting
  if (c?.v === 3) return c; if (c?.v !== 2) return null; const n = newCareer(); for (const k of Object.keys(n)) if (k in c) n[k] = c[k];
  n.v = 3; n.pos = Math.min(LAST_POS, n.pos); n.log = n.log.map(l => l.replace(/, \d+-\d+$/, '')); n.goals = newGoals(n); return n;
}
export function fixture(c, level) { const L = Object.keys(LEVELS); return { mode: SEASON[c.tier][c.match], ground: VENUES[c.tier][c.match], foe: TEAMS[(c.season * 2 + c.match + c.tier * 3) % TEAMS.length], level: L[Math.min(level === 'insane' ? 4 : 3, L.indexOf(level) + c.tier)] }; }
export const formWord = f => f >= 80 ? 'On fire' : f >= 60 ? 'In great form' : f >= 45 ? 'Steady' : f >= 28 ? 'Struggling' : 'Out of form';
export const ordinal = i => ['Opening', 'Opening', 'Number 3', 'Number 4', 'Number 5'][i];
// Two goals a match: one for runs, and one for how you make them.
export function newGoals(c) {
  const mode = SEASON[c.tier][c.match], n = Math.max(10, Math.round(PAR[mode] * ORDER[c.pos] * rnd(0.75, 1.15) / 5) * 5);
  return [{ k: 'runs', n, coins: 60 }, pick([{ k: 'fours', n: Math.max(2, Math.round(n / 10)), coins: 50 }, { k: 'sixes', n: Math.max(1, Math.round(n / 22)), coins: 60 },
    mode === 'test' ? { k: 'balls', n: pick([40, 50, 60]), coins: 60 } : { k: 'rate', n: pick(mode === 'odi' ? [90, 100, 110] : [120, 130, 140]), coins: 50 }])];
}
export const goalText = g => ({ runs: `score ${g.n} runs`, fours: `hit ${g.n} fours`, sixes: `hit ${g.n} six${g.n === 1 ? '' : 'es'}`, balls: `bat for ${g.n} balls`, rate: `strike rate of ${g.n}, from 10 balls or more` })[g.k];
// What you yourself have done in a match, finished innings and the one being played.
export function myMatch(game) {
  const o = { inns: [], runs: 0, balls: 0, fours: 0, sixes: 0 };
  for (const c of [...(game.main?.card || []), ...game.card.filter(c => !c.so && !game.main), ...(game.innings && !game.innings.done && !game.main ? [game.innings] : [])]) { // a super over does not count in your figures
    const b = c.who === 'you' && c.bats?.find(x => x.me); if (!b || !(b.b || b.out)) continue;
    o.inns.push({ r: b.r, b: b.b, out: !!b.out }); o.runs += b.r; o.balls += b.b; o.fours += b.f; o.sixes += b.s;
  }
  return o;
}
export const goalDone = (g, m) => g.k === 'rate' ? (m.balls >= 10 ? Math.round(m.runs / m.balls * 100) : 0) : m[g.k];
export function rating(c, mode, m, won) { // out of ten: your runs against a fair match for where you bat
  const x = m.inns.length ? 2.2 + 3.8 * Math.min(2, m.runs / (PAR[mode] * ORDER[c.pos])) + (m.inns.some(i => !i.out && i.r >= 10) ? 0.5 : 0) : 5;
  return Math.round(Math.min(10, x + (won ? 0.5 : 0)) * 10) / 10;
}
function turnPage(c, out) { // on to the next match, or the end of the season
  c.match++;
  if (c.match >= 5) {
    if (c.form >= 60 && c.tier < 2) { c.tier++; c.pos = FIRST_POS; c.form = 50; out.push(`You are picked for the ${TIERS[c.tier].toLowerCase()}!`); }
    else if (c.form < 28 && c.tier > 0) { c.tier--; c.form = 45; out.push(`You lose your place and go back to the ${TIERS[c.tier].toLowerCase()}.`); }
    else out.push(c.tier === 2 ? 'Season over. You keep your place in the national team.' : `Season over. Finish one in great form to join the ${TIERS[c.tier + 1].toLowerCase()}.`);
    c.season++; c.match = 0; c.dropped = false;
  }
  c.goals = newGoals(c);
}
export function careerResult(c, game) { // returns lines to add to the result screen
  const m = myMatch(game), won = game.res > 0, out = []; let coins = m.runs + (won ? 25 : 0);
  c.played++; if (won) c.won++;
  for (const i of m.inns) { c.inns++; if (i.out) c.outs++; if (i.r > c.high || (i.r === c.high && !i.out)) { c.high = i.r; c.highNo = !i.out; } if (i.r >= 100) c.hundreds++; else if (i.r >= 50) c.fifties++; }
  c.runs += m.runs; c.balls += m.balls; c.fours += m.fours; c.sixes += m.sixes;
  const mark = rating(c, game.mode, m, won); c.form = Math.round(Math.min(100, Math.max(0, c.form * 0.6 + mark * 10 * 0.4)));
  out.push(`You: ${m.inns.length ? m.inns.map(i => `${i.r}${i.out ? '' : '*'} (${i.b})`).join(' and ') : 'did not bat'}. Rated ${mark} out of 10.`);
  for (const g of c.goals) { const ok = goalDone(g, m) >= g.n; if (ok) { coins += g.coins; c.goalsMet++; } out.push(`${ok ? '\u2713' : '\u2717'} Goal: ${goalText(g)}${ok ? `, ${g.coins} coins` : ''}`); }
  c.coins += coins; out.push(`${coins} coins earned. Form: ${formWord(c.form).toLowerCase()}.`);
  c.log = [`${won ? 'Beat' : game.res < 0 ? 'Lost to' : 'Drew with'} ${game.foe}, ${game.f.name}: ${m.inns.length ? m.inns.map(i => `${i.r}${i.out ? '' : '*'}`).join(' and ') : 'did not bat'}`, ...c.log].slice(0, 4);
  const was = c.pos; if (c.form >= 60) c.pos = Math.max(1, c.pos - 1); else if (c.form < 32) c.pos = Math.min(LAST_POS, c.pos + 1); // a run of matches moves you up or down the order
  if (c.pos !== was) out.push(c.pos < was ? c.pos === 1 ? 'You move up to open the batting.' : `You move up the order: ${ordinal(c.pos).toLowerCase()} next.` : `You drop down the order: ${ordinal(c.pos).toLowerCase()} next.`);
  if (c.tier > 0 && c.form < 25 && c.match < 4) { c.dropped = true; out.push('You are dropped for the next match.'); }
  turnPage(c, out); return out;
}
export function sitOut(c, foe, name) { // dropped: the side plays without you
  const won = Math.random() < 0.5; c.log = [`Dropped. The side ${won ? 'beat' : 'lost to'} ${foe}, ${name}`, ...c.log].slice(0, 4); c.dropped = false; c.form = Math.max(c.form, 40); turnPage(c, []); return won;
}

// ---------- the campaign: one chase at every ground, from the backyard to the final ----------
// k: how steep the chase is. up: levels above the difficulty you picked. types: the bowling you meet there.
export const CAMPAIGN = [
  { ground: 'yard', foe: 'Next door', overs: 2, wickets: 3, k: 0.8, up: 0, day: true, types: ['medium', 'off', 'medium', 'leg', 'flight'], line: 'Beat the neighbours. A soft ball, five fielders, and the hose is the boundary.' },
  { ground: 'village', foe: 'The Village XI', overs: 3, wickets: 4, k: 0.8, up: 0, day: true, white: true, types: ['medium', 'off', 'swing', 'leg', 'seam'], line: 'Your first real match, on a slow and bumpy pitch.' },
  { ground: 'orroroo', foe: 'Orroroo', overs: 3, wickets: 4, k: 0.85, up: 0, day: true, types: ['off', 'leg', 'medium', 'finger', 'flight'], line: 'Dry and dusty. Watch for the spinners.' },
  { ground: 'brokenhill', foe: 'Silver City', overs: 3, wickets: 4, k: 0.9, up: 0, day: true, types: ['fast', 'medium', 'fast', 'cutter', 'off'], line: 'Baked hard, and their quicks love it.' },
  { ground: 'hobart', foe: 'Rivermouth', overs: 4, wickets: 5, k: 0.85, up: 1, day: true, types: ['swing', 'seam', 'leftswing', 'medium', 'off'], line: 'Your first big ground. The ball swings and seams.' },
  { ground: 'adelaide', foe: 'Cathedral City', overs: 4, wickets: 5, k: 0.9, up: 1, types: ['swing', 'fast', 'leftswing', 'leg', 'cutter'], line: 'Under lights, with the new ball moving.' },
  { ground: 'scg', foe: 'Harbour City', overs: 4, wickets: 5, k: 0.95, up: 1, types: ['leg', 'off', 'leftwrist', 'medium', 'mystery'], line: 'It turns, and turns a long way.' },
  { ground: 'gabba', foe: 'Rivertown', overs: 4, wickets: 5, k: 1, up: 1, day: true, types: ['fast', 'leftfast', 'seam', 'fast', 'off'], line: 'Quick, with extra bounce, in front of a full house.' },
  { ground: 'perth', foe: 'Westport', overs: 5, wickets: 5, k: 0.95, up: 1, types: ['express', 'fast', 'leftfast', 'quick', 'seam'], line: 'The fastest pitch of them all.' },
  { ground: 'eden', foe: 'Bay City', overs: 5, wickets: 5, k: 0.9, up: 2, types: ['mystery', 'darts', 'off', 'leftwrist', 'fast'], line: 'Big turn, and the loudest crowd in the world.' },
  { ground: 'lords', foe: 'Old Town', overs: 5, wickets: 5, k: 0.95, up: 2, day: true, types: ['swing', 'seam', 'leftswing', 'cutter', 'flight'], line: 'Swing all day in front of the old pavilion.' },
  { ground: 'mcg', foe: 'Big Smoke', overs: 5, wickets: 5, k: 1.05, up: 2, types: ['express', 'swing', 'leg', 'leftfast', 'death'], line: 'The final. Everyone is watching.' },
];
export const LOCKED = ['hobart', 'perth', 'eden', 'lords']; // these open for every game once the campaign gets you there
export const isOpen = (id, c) => !LOCKED.includes(id) || CAMPAIGN.findIndex(s => s.ground === id) < (c?.open || 1);
export function stage(i, level) { // a match of the campaign, ready to play
  const s = CAMPAIGN[i], L = Object.keys(LEVELS), at = L.indexOf(level), lv = L[Math.min(level === 'insane' ? 4 : 3, at + s.up)], target = Math.round(s.overs * LEVELS[lv].rpo * s.k * rnd(0.95, 1.05)) + 1;
  return new Game('campaign', lv, 'all', 'bat', { stage: i, foe: s.foe, goal: target, types: s.types, ground: s.ground, f: { ...MODES.campaign, balls: s.overs * 6, wickets: s.wickets, day: !!s.day, white: !!s.white } });
}
export const starsFor = n => n.won ? 1 + (n.wickets <= 1) + (n.maxBalls - n.balls >= 6) : 0; // win; lose no more than one wicket; win with an over left
export function stageResult(c, game, result) { // keep the stars, open the next ground, and say so
  const n = game.innings, s = starsFor(n), i = game.stage, was = c.stars[i] || 0, next = CAMPAIGN[i + 1], opens = n.won && next && c.open <= i + 1; if (s > was) c.stars[i] = s; if (opens) c.open = i + 2;
  result.stars = s; result.next = n.won && next ? i + 1 : null;
  result.lines = [`${n.won ? '\u2713' : '\u2717'} Win the match`, `${s && n.wickets <= 1 ? '\u2713' : '\u2717'} Lose no more than one wicket`, `${s && n.maxBalls - n.balls >= 6 ? '\u2713' : '\u2717'} Win with an over to spare`]; if (opens) result.lines.push(LOCKED.includes(next.ground) ? 'You have opened the next match, and a new ground for every game.' : 'You have opened the next match.'); if (n.won && !next) { result.title = 'You won the campaign!'; result.lines.push('From the backyard to the final. What an innings.'); }
}

// ---------- the daily challenge: the same 12 balls for everyone, and a code to compare scores with ----------
export const today = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export function seeded(seed, fn) { // run fn with chance that always falls the same way for the same seed
  const old = Math.random; let a = Math.imul(seed + 1, 2654435761) >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { Math.random = old; }
}
const PLACES = ['mcg', 'yard', 'scg', 'orroroo', 'perth', 'village', 'lords', 'gabba', 'brokenhill', 'eden', 'adelaide', 'hobart', 'arena'];
export const dailyPlan = day => seeded(day * 97, () => ({ ground: PLACES[(day * 5) % PLACES.length], light: Math.random() < 0.6, types: mixAttack() }));
export function dailyGame(day) { const p = dailyPlan(day); return new Game('daily', 'club', 'all', 'bat', { dayNo: day, types: p.types, ground: p.ground, f: { ...MODES.daily, day: p.light } }); }
// Showdown: one over each. Both players get the same ground and the same six balls.
export function showGame(seed, level) { const day = seed % 9000 + 100, p = dailyPlan(day); return new Game('show', level, 'all', 'bat', { dayNo: day, types: p.types, ground: p.ground, f: { ...MODES.show, day: p.light } }); }
const two = n => String(n).padStart(2, '0'), check = (day, score) => (day * 7919 + score * 613 + 4271) % 97;
export const dailyCode = (day, score) => two(day % 90 + 10) + two(score) + two(check(day, score));
export function readCode(code, day) { // what a friend's code says: their score, or why it cannot be used
  if (!/^\d{6}$/.test(code)) return { bad: 'That code is not finished.' }; const d = +code.slice(0, 2), s = +code.slice(2, 4), c = +code.slice(4);
  if (d === day % 90 + 10) return c === check(day, s) ? { score: s } : { bad: 'That code is not right. Check the numbers.' };
  for (let k = 1; k < 30; k++) for (const q of [day - k, day + k]) if (d === q % 90 + 10 && c === check(q, s)) return { bad: 'That code is from a different day.' }; return { bad: 'That code is not right. Check the numbers.' };
}
export function dailyDone(was, day, score) { // your first go each day is the one that counts
  if (was?.day === day) return was; return { day, score, streak: was?.day === day - 1 ? was.streak + 1 : 1, best: Math.max(score, was?.best || 0) };
}
