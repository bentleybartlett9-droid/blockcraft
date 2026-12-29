// Keeping the score at bowls: matches for two to four, and games on your own. Nothing here draws anything.
import * as P from './roll.js';
// A match. bowls: how many each. ends: how many ends. to: first to this many shots wins at once (0: play all the ends)
export class Match {
  constructor(n, { bowls = 2, ends = 3, to = 0, lead = 0 } = {}) { Object.assign(this, { n, bowls, ends, to, lead, end: 1, score: Array(n).fill(0), log: [], used: Array(n).fill(0), i: lead, won: null }); this.touch = Array(n).fill(0); this.near = Array(n).fill(9); this.most = Array(n).fill(0); }
  get left() { return this.used.map(u => this.bowls - u); }
  get endDone() { return this.used.every(u => u >= this.bowls); }
  bowled(W) { const b = W.now; this.used[this.i]++; if (b?.touched) this.touch[this.i]++; if (!this.endDone) do this.i = (this.i + 1) % this.n; while (this.used[this.i] >= this.bowls); return this.endDone; }
  // All the bowls are down: count, and say if that is the match.
  count(W) { const s = P.shots(W); for (const q of s.d) this.near[q.b.own] = Math.min(this.near[q.b.own], q.d); if (s.n) { this.score[s.own] += s.n; this.most[s.own] = Math.max(this.most[s.own], s.n); this.lead = s.own; } this.log.push({ own: s.own, n: s.n }); const top = Math.max(...this.score), who = this.score.filter(v => v === top).length === 1 ? this.score.indexOf(top) : -1; if (who >= 0 && ((this.to && top >= this.to) || this.end >= this.ends)) this.won = who; return s; }
  next() { this.end++; this.used.fill(0); this.i = this.lead; }
  get extra() { return this.end > this.ends; }
  save() { const { n, bowls, ends, to, lead, end, score, log, touch, near, most } = this; return { n, bowls, ends, to, lead, end, score, log, touch, near, most }; }
  static load(o) { const m = new Match(o.n, o); Object.assign(m, structuredClone(o)); m.i = m.lead; m.used = Array(o.n).fill(0); return m; }
}
// Rings on the grass: how far out each one goes, and what it is worth.
export const RINGS = [[0.35, 10], [0.8, 7], [1.35, 5], [2.0, 3], [2.8, 1]];
export const ring = (b, at) => { if (!b.live || b.ditch) return 0; const d = Math.hypot(b.x - at.x, b.z - at.z); return RINGS.find(([r]) => d <= r)?.[1] || 0; };
// On your own: how many bowls, and how each game sets up and scores.
export class Target { constructor(n = 8) { this.n = n; this.used = 0; this.spot = { x: 0, z: -20 }; this.score = 0; this.name = 'Bullseye'; } get left() { return this.n - this.used; } setup(W) { return W; } bowled(W) { this.used++; const was = this.score; this.score = W.all.filter(b => !b.jack).reduce((s, b) => s + ring(b, this.spot), 0); this.last = ring(W.now, this.spot); return this.score - was; } get done() { return this.used >= this.n; } get hint() { return 'Stop your bowls on the rings'; } }
// Through a gate and on to the rings. Every gate is narrower. A gate: { x, z, w }, where a good draw goes past it.
export class Gates {
  constructor(n = 8) { this.n = n; this.used = 0; this.score = 0; this.spot = { x: 0, z: -19 }; this.name = 'Through the gate'; this.through = 0; }
  get left() { return this.n - this.used; } get done() { return this.used >= this.n; }
  setup(W, curl, side = null) { this.side = side ?? (this.used % 2 ? -1 : 1); const from = { x: 0, z: -0.6 }, b = P.draw(from, this.spot, this.side, curl, W.a), z = -11.5, at = P.alone(from, b.yaw, b.v, this.side, curl, W.a, z); this.gate = { x: at.x, z, w: 1.15 - 0.09 * this.used }; this.passed = null; return W; }
  // Call it all the time while the bowl is rolling.
  watch(b) { if (this.passed !== null || b.z > this.gate.z) return null; this.passed = Math.abs(b.x - this.gate.x) < this.gate.w / 2 - P.R; return this.passed; }
  bowled(W) { this.used++; const r = ring(W.now, this.spot); this.last = (this.passed ? 5 : 0) + (this.passed ? r : 0); if (this.passed) this.through++; this.score += this.last; return this.last; } get hint() { return 'Go through the gate, then stop on the rings'; }
}
// Six heads with somebody else's bowls round the jack. One bowl each time: knock them away.
export const HEADS = [[[0, 0.16]], [[-0.1, 0.14], [0.12, 0.2]], [[0, 0.3], [0, 0.16], [0, -0.16]], [[-0.3, 0.1], [0, 0.18], [0.3, 0.1]], [[-0.07, 0.3], [0.07, 0.3], [0, 0.18], [0, -0.2]], [[-0.4, 0], [-0.13, 0.1], [0.13, 0.1], [0.4, 0], [0, 0.32]]];
export class Smash { constructor() { this.n = HEADS.length; this.used = 0; this.score = 0; this.name = 'Smash the head'; } get left() { return this.n - this.used; } get done() { return this.used >= this.n; } get most() { return HEADS.reduce((s, h) => s + h.length, 0); } setup(W) { this.foes = HEADS[Math.min(this.used, HEADS.length - 1)].map(([x, z]) => P.bowlAt(1, { x: W.jack.x + x, z: W.jack.z + z, curl: 0 })); this.was = this.foes.map(b => [b.x, b.z]); W.all.push(...this.foes); return W; }
  bowled(W) { this.used++; const n = this.foes.filter((b, i) => !b.live || b.ditch || Math.hypot(b.x - this.was[i][0], b.z - this.was[i][1]) > 0.5).length; this.last = n; this.clean = n === this.foes.length; this.score += n; void W; return n; } get hint() { return `Bowl hard. Knock ${this.foes?.length === 1 ? 'it' : 'them'} away`; } }
