// Ten-pin scoring for one player.
export class Card {
  // rule: 'tap' nine on the first ball is a strike. 'low' the lowest score wins, and hitting nothing counts as everything.
  constructor(name = '', frames = 10, rule = '') { this.name = name; this.n = frames; this.rule = rule; this.rolls = []; }
  // The rolls, sorted into frames. The last frame may hold three.
  get frames() {
    const out = [], R = this.rolls; let i = 0;
    for (let f = 0; f < this.n && i < R.length; f++) { const last = f === this.n - 1, a = R[i], b = R[i + 1]; const take = last ? (a === 10 || (b !== undefined && a + b === 10) ? 3 : 2) : a === 10 ? 1 : 2; out.push({ at: i, rolls: R.slice(i, i + take), full: R.length >= i + take }); i += take; }
    return out;
  }
  get done() { const f = this.frames; return f.length === this.n && f.at(-1).full; }
  get frame() { const f = this.frames; return this.done ? this.n - 1 : f.length && !f.at(-1).full ? f.length - 1 : f.length; } // which frame is being bowled, from 0
  get ball() { const f = this.frames[this.frame]; return f && !f.full ? f.rolls.length : 0; } // which ball of it, from 0
  // How many pins stand before the next ball: ten means a fresh rack.
  get up() { const f = this.frames[this.frame]; if (!f || f.full) return 10; const r = f.rolls; if (this.frame < this.n - 1) return 10 - (r[0] || 0); if (r.length === 1) return r[0] === 10 ? 10 : 10 - r[0]; if (r.length === 2) return r[0] === 10 ? (r[1] === 10 ? 10 : 10 - r[1]) : 10; return 10; }
  add(pins) { if (this.done) return; pins = Math.max(0, Math.min(this.up, pins | 0)); if (this.rule === 'tap' && this.up === 10 && pins >= 9) pins = 10; if (this.rule === 'low' && !pins) pins = this.up; this.rolls.push(pins); return pins; }
  // Running total after each frame, or null until the bonus balls are in.
  get totals() {
    const R = this.rolls, out = []; let t = 0;
    this.frames.forEach((f, k) => { const last = k === this.n - 1, r = f.rolls; if (last) { if (!f.full) return out.push(null); t += r.reduce((a, b) => a + b, 0); return out.push(t); }
      const strike = r[0] === 10, spare = !strike && r.length === 2 && r[0] + r[1] === 10, need = strike || spare ? 3 : 2; if (R.length < f.at + need || out.includes(null)) return out.push(null); for (let i = 0; i < need; i++) t += R[f.at + i]; out.push(t); });
    return out;
  }
  get total() { return this.totals.filter(t => t !== null).at(-1) || 0; }
  get pinfall() { return this.rolls.reduce((a, b) => a + b, 0); }
  // The best this card can still reach, if every ball from here is a strike.
  get best() { const c = new Card('', this.n); c.rolls = [...this.rolls]; while (!c.done) c.add(c.up); return c.total; }
  marks(k) { // what to write in the small boxes: X, /, - or a number
    const f = this.frames[k]; if (!f) return []; const out = []; let up = 10; for (const p of f.rolls) { if (p === up) { out.push(up === 10 ? 'X' : '/'); up = 10; } else { out.push(p ? String(p) : '-'); up -= p; if (out.length === 2 && k < this.n - 1) up = 10; } } return out;
  }
  get strikes() { return this.frames.reduce((s, f, k) => s + this.marks(k).filter(m => m === 'X').length, 0); }
  get spares() { return this.frames.reduce((s, f, k) => s + this.marks(k).filter(m => m === '/').length, 0); }
  get streak() { let n = 0; for (let k = this.frames.length - 1; k >= 0; k--) { const m = this.marks(k); for (let i = m.length - 1; i >= 0; i--) { if (m[i] !== 'X') return n; n++; } } return n; } // strikes in a row, up to now
  save() { return { name: this.name, n: this.n, rolls: [...this.rolls], ...(this.rule ? { rule: this.rule } : {}) }; }
  static load(s) { const c = new Card(s.name, s.n, s.rule || ''); for (const p of s.rolls || []) c.add(p); return c; }
}
// Two pins or more left with a gap between them, and the head pin gone.
const NEXT = { 1: [2, 3, 5], 2: [1, 3, 4, 5, 8], 3: [1, 2, 5, 6, 9], 4: [2, 5, 7, 8], 5: [1, 2, 3, 4, 6, 8, 9], 6: [3, 5, 9, 10], 7: [4, 8], 8: [2, 4, 5, 7, 9], 9: [3, 5, 6, 8, 10], 10: [6, 9] };
export function isSplit(left) { if (left.length < 2 || left.includes(1)) return false; const seen = new Set([left[0]]), todo = [left[0]]; while (todo.length) for (const n of NEXT[todo.pop()]) if (left.includes(n) && !seen.has(n)) { seen.add(n); todo.push(n); } return seen.size < left.length; }
export const RUN = ['', 'Strike!', 'Double!', 'Turkey!', 'Four in a row!', 'Five in a row!', 'Six in a row!', 'Seven in a row!', 'Eight in a row!', 'Nine in a row!', 'Ten in a row!', 'Eleven in a row!', 'Perfect game!'];
