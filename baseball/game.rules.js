// A game of baseball in which you do all the batting for your side. The other side's innings are worked out in one go.
import { runners } from './field.js';
const blank = () => ({ ab: 0, h: 0, d: 0, t: 0, hr: 0, rbi: 0, bb: 0, so: 0 });
export class Game {
  constructor(o = {}) { Object.assign(this, { innings: 3, inning: 1, balls: 0, strikes: 0, outs: 0, on: [null, null, null], runs: [[], []], names: ['You', 'Them'], stats: blank(), over: false, winner: null, seen: 0, target: null, rate: 0.5, hits: [0, 0] }, o); }
  total(i) { return this.runs[i].reduce((a, b) => a + (b ?? 0), 0); }
  // You bat second, so you always know what you need. half() plays their side of the inning.
  half() { let r = 0; for (let outs = 0, on = 0; outs < 3;) { const x = Math.random(), k = this.rate; if (x > 0.17 + k * 0.2) { outs++; continue; } this.hits[1]++; if (x < 0.018 + k * 0.045) { r += on + 1; on = 0; } else if (on >= 2 || (on && Math.random() < 0.35)) { r++; on = Math.max(1, on); } else on++; } this.runs[1].push(r); this.runs[0].push(0); return r; }
  add(n) { this.runs[0][this.runs[0].length - 1] += n; this.stats.rbi += n; }
  newBatter() { this.balls = this.strikes = 0; }
  settle(res) { this.add(res.runs); this.on = res.on; this.outs = res.outs; return this.after(); }
  // A pitch that was not put in play. what: 'ball', 'strike' or 'foul'. Returns 'ball', 'strike', 'foul', 'walk' or 'out'.
  count(what) { this.seen++; if (what === 'ball') { if (++this.balls < 4) return 'ball'; this.stats.bb++; this.walk = runners({ type: 'walk' }, this.on, this.outs); this.newBatter(); this.next = this.settle(this.walk); return 'walk'; } if (what === 'foul' && this.strikes === 2) return 'foul'; if (++this.strikes < 3) return what; this.stats.ab++; this.stats.so++; this.newBatter(); this.outs++; this.next = this.after(); return 'out'; }
  play(o) { this.seen++; const s = this.stats, res = runners(o, this.on, this.outs); if (!(o.type === 'caught' && res.runs)) s.ab++; if (o.type === 'homer' || o.type === 'hit') { s.h++; this.hits[0]++; if (o.type === 'homer') s.hr++; else if (o.bases === 2) s.d++; else if (o.bases === 3) s.t++; } this.newBatter(); this.next = this.settle(res); return res; }
  after() { // what comes next: 'bat', 'inning' or 'over'
    const last = this.inning >= this.innings, a = this.total(0), b = this.total(1); if (last && a > b) return this.end(0); if (this.outs >= 3) { if (last && a < b) return this.end(1); return 'inning'; } return 'bat'; }
  nextInning() { this.inning++; this.outs = 0; this.on = [null, null, null]; this.newBatter(); return this.half(); }
  end(w) { this.over = true; this.winner = w; return 'over'; }
  save() { return JSON.parse(JSON.stringify(this)); }
  static load(o) { return new Game(JSON.parse(JSON.stringify(o))); }
}
