// Beat the bowl: somebody has left one near the jack. You get one bowl to finish nearer, and each one you beat is closer than the last. Three misses and you are out.
import * as P from './roll.js';
export const gap = n => Math.max(0.24, 2.6 * 0.84 ** n);
export class Beat {
  constructor() { this.used = 0; this.score = 0; this.lives = 3; this.last = 0; this.beat = true; this.name = 'Beat the bowl'; }
  get left() { return this.lives; } get done() { return this.lives <= 0; }
  setup(W) { const d = gap(this.score) + P.TOUCH, side = this.used % 2 ? 1 : -1, a = 0.5 + ((this.used * 7) % 5) * 0.22; this.foe = P.bowlAt(1, { x: W.jack.x + side * Math.cos(a) * d, z: W.jack.z - Math.sin(a) * d, curl: 0 }); W.all.push(this.foe); return W; }
  far(b, W) { return !b || !b.live || b.ditch ? 99 : Math.max(0, Math.hypot(b.x - W.jack.x, b.z - W.jack.z) - P.TOUCH); }
  bowled(W) { this.used++; this.mine = this.far(W.now, W); this.theirs = this.far(this.foe, W); this.beat = this.mine < this.theirs && this.mine < 90; this.last = this.beat ? 1 : 0; if (this.beat) this.score++; else this.lives--; return this.last; }
  get hint() { return this.score ? `Get nearer than theirs. ${Math.round(gap(this.score) * 100)} cm to beat` : 'One bowl. Get nearer the jack than theirs'; }
}
