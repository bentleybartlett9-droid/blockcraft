// The games you can play on a dartboard. Nothing is drawn here, so node can test it.
// Every game is told about each dart with hit(h) and says what happened: { big, small, tone, end: the turn is over, leg, win: who has won (-1 for a draw) }.
import { ORDER, spotOf, worth, words, label } from './board.js';
const BEST = [20, 16, 8, 18, 12, 10, 4, 6, 14, 2, 15, 17, 13, 9, 19, 11, 7, 5, 3, 1], sum = a => a.reduce((x, y) => x + y, 0), rnd = a => a[Math.floor(Math.random() * a.length)];

// ---------- finishing: the nicest way out from a score ----------
const FIRST = []; for (const n of [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]) FIRST.push([n, 1, 1], [n, 3, 2.1 + (20 - n) * 0.03]); FIRST.push([25, 1, 2.6], [25, 2, 3]); for (const n of BEST) FIRST.push([n, 2, 2.6]);
const memo = new Map();
export function route(left, darts = 3, dout = true) { // [[n, m], ...] or null
  const key = left * 10 + darts + (dout ? 5 : 0); if (memo.has(key)) return memo.get(key); let best = null, cost = 1e9;
  const last = () => { if (dout) { if (left === 50) return [[25, 2], 2.4]; return left <= 40 && left % 2 === 0 && left > 0 ? [[left / 2, 2], 0.8 + BEST.indexOf(left / 2) * 0.06] : null; } if (left <= 20 && left > 0) return [[left, 1], 0.4]; if (left === 25) return [[25, 1], 1.3]; if (left === 50) return [[25, 2], 1.5]; if (left % 3 === 0 && left <= 60) return [[left / 3, 3], 1.2]; if (left % 2 === 0 && left <= 40) return [[left / 2, 2], 1.1]; return null; };
  const one = left > 0 ? last() : null; if (one) { best = [one[0]]; cost = one[1]; }
  if (darts > 1 && left > 1 && left <= 60 * (darts - 1) + 60) for (const [n, m, c] of FIRST) { const rest = left - n * m; if (rest < (dout ? 2 : 1)) continue; const q = route(rest, darts - 1, dout); if (!q) continue; const k = c + 0.9 + price(q, rest, dout); if (k < cost) { cost = k; best = [[n, m], ...q]; } }
  memo.set(key, best); return best;
}
const price = (q, left, dout) => { let c = 0; q.forEach(([n, m], i) => { const end = i === q.length - 1; c += end ? (n === 25 ? (m === 2 ? 2.4 : 1.3) : dout ? 0.8 + BEST.indexOf(n) * 0.06 : m === 1 ? 0.4 : m === 2 ? 1.1 : 1.2) : 0.9 + (FIRST.find(f => f[0] === n && f[1] === m)?.[2] ?? 2); }); return c; };
export const bed = ([n, m]) => label({ n, m });

// ---------- what they all have in common ----------
class Game {
  constructor(n) { this.n = n; this.i = 0; this.round = 1; this.darts = []; this.thrown = Array(n).fill(0); this.high = Array(n).fill(0); this.points = Array(n).fill(0); this.won = null; this.tons = Array(n).fill(0); }
  hit(h) { this.darts.push(h); this.thrown[this.i]++; this.points[this.i] += worth(h); const r = this.on(h) || {}; const t = this.total; if (this.darts.length === 3 && !r.bust) { this.high[this.i] = Math.max(this.high[this.i], t); if (t === 180) this.tons[this.i]++; } if (this.darts.length >= 3) r.end = true; if (r.win !== undefined) { this.won = r.win; r.end = true; } return r; }
  get total() { return sum(this.darts.map(worth)); }
  next() { this.leave?.(); this.darts = []; this.i++; if (this.i >= this.n) { this.i = 0; this.round++; } while (this.gone?.(this.i)) { this.i++; if (this.i >= this.n) { this.i = 0; this.round++; } } this.begin?.(); }
  average(i) { return this.thrown[i] ? this.points[i] / this.thrown[i] * 3 : 0; }
  best(v, low = false) { const b = low ? Math.min(...v) : Math.max(...v), w = v.map((q, i) => i).filter(i => v[i] === b); return w.length > 1 ? -1 : w[0]; }
}
// 501, 301 or 101, down to nothing. dout: you have to finish on a double.
export class X01 extends Game {
  constructor(n, { start = 501, dout = true, need = 1 } = {}) { super(n); Object.assign(this, { start, dout, need, left: Array(n).fill(start), legs: Array(n).fill(0), from: start, first: 0, out: Array(n).fill(0), legDarts: Array(n).fill(0), fewest: Array(n).fill(0) }); }
  begin() { this.from = this.left[this.i]; }
  on(h) { const i = this.i, was = this.left[i], s = was - worth(h); this.legDarts[i]++; if (s < 0 || (this.dout && (s === 1 || (s === 0 && h.m !== 2)))) { this.left[i] = this.from; this.points[i] -= sum(this.darts.map(worth)); return { bust: true, big: 'Bust!', small: `Back to ${this.from}`, tone: 'bad', end: true }; }
    this.left[i] = s; if (s) return {}; this.legs[i]++; this.out[i] = Math.max(this.out[i], this.from); if (!this.fewest[i] || this.legDarts[i] < this.fewest[i]) this.fewest[i] = this.legDarts[i]; if (this.legs[i] >= this.need) return { win: i }; return { leg: true, end: true, big: 'Leg!', small: `${this.legs.join('-')}`, tone: 'good' }; }
  leave() { if (!this.left.includes(0)) return; this.left.fill(this.start); this.legDarts.fill(0); this.first = (this.first + 1) % this.n; this.i = this.first - 1; this.round = 0; }
  get way() { return route(this.left[this.i], 3 - this.darts.length, this.dout); } get lit() { const w = this.way; return w ? [w[0]] : []; }
  aim(k) { const l = this.left[this.i], w = this.way; if (w) return w[0]; const big = k > 2 || Math.random() < 0.8 ? [20, 3] : [19, 3]; if (l - 60 >= (this.dout ? 2 : 1) && l > 62) return big; for (const d of BEST) { const s = l - d * 2; if (s > 0 && s <= 20) return [s, 1]; } return [Math.max(1, Math.min(20, l - (this.dout ? 2 : 0))), 1]; }
  main(i) { return this.left[i]; } sub(i) { return this.need > 1 ? `Legs ${this.legs[i]}` : this.thrown[i] ? `Average ${this.average(i).toFixed(1)}` : ''; } get hint() { const w = this.way; return w ? w.map(bed).join('  ') : ''; } get name() { return `${this.start}${this.need > 1 ? `, first to ${this.need} legs` : ''}`; }
}
// 1 to 20 in order, then the bull. A double moves you on two and a treble three.
export class Clock extends Game {
  constructor(n) { super(n); this.at = Array(n).fill(1); this.name = 'Round the clock'; } on(h) { const i = this.i, a = this.at[i], want = a > 20 ? 25 : a; if (h.n !== want) return {}; if (a > 20) return { win: i }; this.at[i] = Math.min(21, a + h.m); return h.m > 1 ? { big: `On ${h.m}!`, small: `Now the ${this.want(i)}`, tone: 'good' } : { tone: 'good' }; }
  want(i) { return this.at[i] > 20 ? 'bull' : this.at[i]; } aim() { const a = this.at[this.i]; return a > 20 ? [25, 1] : [a, 1]; } get lit() { const a = this.at[this.i]; return [[a > 20 ? 25 : a, 0]]; } main(i) { return this.won === i ? 'Done' : this.at[i] > 20 ? 'Bull' : this.at[i]; } sub(i) { return `${this.thrown[i]} darts`; } get hint() { return `Hit ${this.at[this.i] > 20 ? 'the bull' : `any ${this.at[this.i]}`}`; }
}
// 15 to 20 and the bull. Three of a number and it is yours: score on it until everybody else has three too.
export const CRICKET = [20, 19, 18, 17, 16, 15, 25];
export class Cricket extends Game {
  constructor(n) { super(n); this.marks = Array.from({ length: n }, () => Array(7).fill(0)); this.score = Array(n).fill(0); this.name = 'Cricket darts'; }
  on(h) { const i = this.i, k = CRICKET.indexOf(h.n); if (k < 0) return {}; const M = this.marks[i], was = M[k]; let over = Math.max(0, was + h.m - 3); M[k] = Math.min(3, was + h.m); const open = this.n < 2 ? false : this.marks.some((q, j) => j !== i && q[k] < 3); if (open) this.score[i] += over * h.n; else over = 0; if (M.every(q => q === 3) && this.score.every((s, j) => j === i || s <= this.score[i])) return { win: i }; return M[k] === 3 && was < 3 ? { big: `${h.n === 25 ? 'Bull' : h.n + 's'} closed`, small: over ? `and ${over * h.n} more` : '', tone: 'good' } : over ? { big: `+${over * h.n}`, tone: 'good' } : {}; }
  aim() { const M = this.marks[this.i], mine = this.score[this.i], top = Math.max(0, ...this.score.filter((_, j) => j !== this.i)); if (mine < top) { const k = CRICKET.findIndex((_, j) => M[j] === 3 && this.marks.some((q, p) => p !== this.i && q[j] < 3)); if (k >= 0) return [CRICKET[k], CRICKET[k] === 25 ? 1 : 3]; } const k = M.findIndex(q => q < 3); return k < 0 ? [20, 3] : [CRICKET[k], CRICKET[k] === 25 ? 1 : 3]; }
  get lit() { return CRICKET.filter((n, k) => this.marks[this.i][k] < 3).map(n => [n, 0]); }
  main(i) { return this.score[i]; } sub() { return ''; } get hint() { const L = CRICKET.filter((_, k) => this.marks[this.i][k] < 3).map(n => n === 25 ? 'Bull' : n); return L.length ? `You need ${L.join(', ')}` : 'Score on your numbers'; }
}
// Everybody has a number. Hit your own three times to be a killer, then go after everyone else's.
export class Killer extends Game {
  constructor(n, { lives = 3 } = {}) { super(n); const p = [...ORDER]; this.num = Array.from({ length: n }, () => p.splice(Math.floor(Math.random() * p.length), 1)[0]); this.power = Array(n).fill(0); this.lives = Array(n).fill(lives); this.name = 'Killer'; }
  gone(i) { return this.lives[i] <= 0; }
  on(h) { const i = this.i, j = this.num.indexOf(h.n); if (j < 0) return {}; if (this.power[i] < 3) { if (j !== i) return {}; this.power[i] = Math.min(3, this.power[i] + h.m); return this.power[i] === 3 ? { big: 'Killer!', small: 'Now go for the others', tone: 'good' } : { big: `${this.power[i]} of 3`, tone: 'good' }; } if (j === i || this.lives[j] <= 0) return {}; this.lives[j] = Math.max(0, this.lives[j] - h.m); const on = this.lives.map((l, k) => k).filter(k => this.lives[k] > 0); if (on.length === 1) return { win: i, out: j }; return this.lives[j] ? { big: `-${h.m}`, hurt: j, tone: 'bad' } : { out: j, tone: 'bad' }; }
  aim() { const i = this.i; if (this.power[i] < 3) return [this.num[i], 3 - this.power[i] > 1 ? 3 : 1]; let b = -1; this.lives.forEach((l, j) => { if (j !== i && l > 0 && (b < 0 || this.power[j] + l > this.power[b] + this.lives[b])) b = j; }); return [this.num[b], 3]; }
  get lit() { return this.power[this.i] < 3 ? [[this.num[this.i], 0]] : this.num.filter((_, j) => j !== this.i && this.lives[j] > 0).map(n => [n, 0]); }
  main(i) { return this.num[i]; } sub(i) { return this.lives[i] <= 0 ? 'Out' : this.power[i] < 3 ? `${this.power[i]} of 3, ${this.lives[i]} lives` : `Killer, ${this.lives[i]} ${this.lives[i] === 1 ? 'life' : 'lives'}`; } get hint() { return this.power[this.i] < 3 ? `Hit your own number, ${this.num[this.i]}` : `Hit ${this.num.filter((_, j) => j !== this.i && this.lives[j] > 0).join(', ')}`; }
}
// Highest total wins.
export class High extends Game {
  constructor(n, { rounds = 5 } = {}) { super(n); this.rounds = rounds; this.score = Array(n).fill(0); this.name = 'High score'; } on(h) { this.score[this.i] += worth(h); if (this.darts.length === 3 && this.round === this.rounds && this.i === this.n - 1) return { win: this.n > 1 ? this.best(this.score) : 0 }; return {}; }
  get lit() { return []; } aim() { return [20, 3]; } main(i) { return this.score[i]; } sub(i) { return this.high[i] ? `Best three ${this.high[i]}` : ''; } get hint() { return `Round ${Math.min(this.round, this.rounds)} of ${this.rounds}`; }
}
// A target each round. Miss it with all three and your score is cut in half.
export const HALVE = [15, 16, 'D', 17, 18, 'T', 19, 20, 'B'], HNAME = { D: 'any double', T: 'any treble', B: 'the bull' };
export class Halve extends Game {
  constructor(n) { super(n); this.score = Array(n).fill(40); this.got = 0; this.name = 'Halve it'; } begin() { this.got = 0; } get want() { return HALVE[Math.min(8, this.round - 1)]; }
  good(h) { const w = this.want; return w === 'D' ? h.m === 2 : w === 'T' ? h.m === 3 : w === 'B' ? h.n === 25 : h.n === w; }
  on(h) { const i = this.i, end = this.darts.length === 3, last = end && this.round >= 9 && i === this.n - 1; let r = {}; if (this.good(h)) { this.got++; this.score[i] += worth(h); r = { big: `+${worth(h)}`, tone: 'good' }; } if (end && !this.got) { this.score[i] = Math.floor(this.score[i] / 2); r = { big: 'Halved!', small: `Down to ${this.score[i]}`, tone: 'bad' }; } if (last) r.win = this.n > 1 ? this.best(this.score) : 0; return r; }
  get lit() { const w = this.want; return [w === 'D' ? [0, 2] : w === 'T' ? [0, 3] : w === 'B' ? [25, 0] : [w, 0]]; }
  aim(k) { const w = this.want; return w === 'D' ? [20, 2] : w === 'T' ? [20, 3] : w === 'B' ? [25, 1] : [w, k > 1 ? 3 : 1]; } main(i) { return this.score[i]; } sub() { return ''; } get hint() { return `Round ${Math.min(9, this.round)} of 9: hit ${HNAME[this.want] || `any ${this.want}`}`; }
}
// Shanghai: seven rounds, and only that round's number scores. Hit its single, double and treble in one go and you win there and then.
export class Shanghai extends Game {
  constructor(n, { rounds = 7 } = {}) { super(n); this.rounds = rounds; this.score = Array(n).fill(0); this.name = 'Shanghai'; this.did = false; } get want() { return Math.min(this.round, this.rounds); }
  on(h) { const i = this.i, w = this.want, on = h.n === w, last = this.darts.length === 3 && this.round >= this.rounds && i === this.n - 1; if (on) this.score[i] += worth(h); const got = new Set(this.darts.filter(d => d.n === w).map(d => d.m)); if (got.size === 3) { this.did = true; this.score[i] += 100; return { win: i, big: 'Shanghai!', small: 'Single, double and treble', tone: 'good' }; } const r = on ? { big: `+${worth(h)}`, small: got.size === 2 && this.darts.length < 3 ? `The ${got.has(1) ? got.has(2) ? 'treble' : 'double' : 'single'} wins it` : '', tone: 'good' } : {}; if (last) r.win = this.n > 1 ? this.best(this.score) : 0; return r; }
  get lit() { return [[this.want, 0]]; } aim() { const got = new Set(this.darts.filter(d => d.n === this.want).map(d => d.m)); return [this.want, got.has(3) ? got.has(1) ? 2 : 1 : 3]; }
  main(i) { return this.score[i]; } sub() { return ''; } get hint() { return `Round ${this.want} of ${this.rounds}: only ${this.want}s score`; }
}
// Ten scores to finish, three darts at each.
export const OUTS = [[32, 40, 16, 20, 24, 36, 8, 12, 50, 28], [48, 52, 56, 60, 44, 57, 58, 64, 70, 41], [81, 96, 100, 90, 76, 84, 110, 72, 87, 95], [121, 101, 132, 141, 124, 120, 161, 116, 107, 170]];
export class Outs extends Game {
  constructor(n, { goes = 10, tier = 0 } = {}) { super(1); this.goes = goes; this.tier = tier; this.go = 0; this.score = [0]; this.name = 'Checkouts'; this.pick(); } pick() { this.go++; const T = Math.min(3, this.tier + (this.go > 6 ? 1 : 0)); let w; do { w = rnd(OUTS[T]); } while (w === this.want); this.want = this.left = w; } get way() { return route(this.left, 3 - this.darts.length, true); }
  on(h) { const s = this.left - worth(h), last = this.go >= this.goes; let r = {}; if (s === 0 && h.m === 2) { this.score[0]++; r = { big: 'Finished it!', small: `${this.want} gone`, tone: 'good', end: true }; } else if (s < 2) r = { big: 'Bust!', small: `Needed ${this.left}`, tone: 'bad', end: true }; else { this.left = s; if (this.darts.length === 3) r = { big: 'Not this time', small: `${s} left`, tone: 'bad' }; } if (last && (r.end || this.darts.length === 3)) r.win = 0; return r; }
  get lit() { const w = this.way; return w ? [w[0]] : []; }
  begin() { this.pick(); } aim() { return this.way?.[0] || [20, 1]; } main() { return this.left; } sub() { return `${this.score[0]} finished`; } get hint() { return `${this.go} of ${this.goes}.  ${this.way ? this.way.map(bed).join('  ') : 'Cannot be done now'}`; }
}
// No scores that matter.
export class Free extends Game { constructor() { super(1); this.name = 'Practice'; } on() { return {}; } get lit() { return []; } aim() { return [20, 3]; } main() { return this.total; } sub() { return this.thrown[0] ? `Average ${this.average(0).toFixed(1)}` : ''; } get hint() { return this.high[0] ? `Best three ${this.high[0]}` : 'Throw away'; } }
// Balloons pinned to the wall: as many as you can before the time is up. The game tells it what each dart popped.
export class Pop extends Game { constructor(n, { secs = 45 } = {}) { super(n); this.secs = secs; this.time = secs; this.score = Array(n).fill(0); this.name = 'Balloons'; } hit(h) { this.thrown[this.i]++; this.score[this.i] += h.pop || 0; return {}; } begin() { this.time = this.secs; } up() { return this.i === this.n - 1 ? { end: true, win: this.n > 1 ? this.best(this.score) : 0 } : { end: true }; } get lit() { return []; } aim() { return null; } main(i) { return this.score[i]; } sub(i) { return this.thrown[i] ? `${this.thrown[i]} darts` : ''; } get hint() { return `${Math.ceil(this.time)} seconds`; } }
export { spotOf, words };
