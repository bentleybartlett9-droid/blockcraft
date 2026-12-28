// A game of baseball. You bat for your side, and pitch to theirs, or their half of the inning can be worked out in one go. bat: who is batting, 0 you or 1 them.
import { runners } from './field.js';
const blank = () => ({ ab: 0, h: 0, d: 0, t: 0, hr: 0, rbi: 0, bb: 0, so: 0 });
export class Game {
  constructor(o = {}) { Object.assign(this, { innings: 3, inning: 1, balls: 0, strikes: 0, outs: 0, on: [null, null, null], runs: [[], []], names: ['You', 'Them'], stats: blank(), bat: 0, over: false, winner: null, seen: 0, target: null, rate: 0.5, hits: [0, 0], first: 1 }, o); } // first: who bats at the top of every inning
  total(i) { return this.runs[i].reduce((a, b) => a + (b ?? 0), 0); }
  // You bat second, so you always know what you need. half() plays their side of the inning.
  half() { let r = 0; for (let outs = 0, on = 0; outs < 3;) { const x = Math.random(), k = this.rate; if (x > 0.17 + k * 0.2) { outs++; continue; } this.hits[1]++; if (x < 0.018 + k * 0.045) { r += on + 1; on = 0; } else if (on >= 2 || (on && Math.random() < 0.35)) { r++; on = Math.max(1, on); } else on++; } this.runs[1].push(r); this.runs[0].push(0); return r; }
  clear() { this.outs = 0; this.on = [null, null, null]; this.newBatter(); }
  top() { this.bat = 1; this.runs[1].push(0); this.clear(); } // you pitch
  turn(w) { this.bat = w; this.runs[w].push(0); this.clear(); } // w comes in to bat
  bottom() { this.bat = 0; this.runs[0].push(0); this.clear(); }
  // Let somebody else finish pitching this half of the inning. Returns how many more they got.
  rest() { const f = Object.assign(new Game({ rate: this.rate }), { hits: [0, 0] }); let r = f.half(); if (this.outs) r = Math.round(r * (3 - this.outs) / 3); r += this.on.filter(q => q !== null).length && Math.random() < 0.25 + this.rate * 0.3 ? 1 : 0; this.runs[1][this.runs[1].length - 1] += r; this.hits[1] += Math.max(r, f.hits[1]); this.clear(); return r; }
  add(n) { const r = this.runs[this.bat ? 1 : 0]; r[r.length - 1] += n; if (!this.bat) this.stats.rbi += n; }
  newBatter() { this.balls = this.strikes = 0; }
  settle(res) { this.add(res.runs); this.on = res.on; this.outs = res.outs; return this.after(); }
  // A pitch that was not put in play. what: 'ball', 'strike' or 'foul'. Returns 'ball', 'strike', 'foul', 'walk' or 'out'.
  count(what) { this.seen++; if (what === 'ball') { if (++this.balls < 4) return 'ball'; this.mine().bb++; this.walk = runners({ type: 'walk' }, this.on, this.outs); this.newBatter(); this.next = this.settle(this.walk); return 'walk'; } if (what === 'foul' && this.strikes === 2) return 'foul'; if (++this.strikes < 3) return what; const m = this.mine(); m.ab++; m.so++; this.newBatter(); this.outs++; this.next = this.after(); return 'out'; }
  mine() { return this.bat ? this.arm ??= blank() : this.stats; } // arm: what you gave up as the pitcher
  play(o) { this.seen++; const s = this.mine(), res = runners(o, this.on, this.outs); if (!(o.type === 'caught' && res.runs)) s.ab++; if (o.type === 'homer' || o.type === 'hit') { s.h++; this.hits[this.bat ? 1 : 0]++; if (o.type === 'homer') s.hr++; else if (o.bases === 2) s.d++; else if (o.bases === 3) s.t++; } this.newBatter(); this.next = this.settle(res); return res; }
  after() { // what comes next: 'bat', 'swap' (your turn to bat), 'inning' or 'over'
    const w = this.bat, l = 1 - w; if (w === this.first) return this.outs >= 3 ? 'swap' : 'bat'; const last = this.inning >= this.innings, a = this.total(w), b = this.total(l); if (last && a > b) return this.end(w); if (this.outs >= 3) { if (last && a < b) return this.end(l); return 'inning'; } return 'bat'; }
  nextInning(pitch = false) { this.inning++; this.clear(); if (!pitch) return this.half(); this.top(); return null; }
  end(w) { this.over = true; this.winner = w; return 'over'; }
  save() { return JSON.parse(JSON.stringify(this)); }
  static load(o) { return new Game(JSON.parse(JSON.stringify(o))); }
}
