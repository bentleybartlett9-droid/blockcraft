// Table tennis scoring: games to 11, two clear, and the serve changes every two points. Player 0 is you.
export class Match {
  constructor(o = {}) { Object.assign(this, { to: 11, need: 1, names: ['You', 'Them'], pts: [0, 0], g: [0, 0], done: [], first: 0, over: false, winner: null, points: 0, stats: [{ won: 0, winners: 0, aces: 0, best: 0 }, { won: 0, winners: 0, aces: 0, best: 0 }], run: [0, 0] }, o); }
  get server() { const [a, b] = this.pts, n = a + b, turn = a >= this.to - 1 && b >= this.to - 1 ? n : Math.floor(n / 2); return (this.first + this.done.length + turn) % 2; }
  // Somebody wins the point. Returns what it won them: 'point', 'game' or 'match'.
  point(w) { if (this.over) return ''; const p = this.pts, l = 1 - w; p[w]++; this.points++; this.stats[w].won++; this.run[w]++; this.run[l] = 0; this.stats[w].best = Math.max(this.stats[w].best, this.run[w]); if (p[w] < this.to || p[w] - p[l] < 2) return 'point'; this.g[w]++; this.done.push([...p]); if (this.g[w] >= this.need) { this.over = true; this.winner = w; return 'match'; } this.pts = [0, 0]; return 'game'; }
  call() { const s = this.server, [a, b] = [this.pts[s], this.pts[1 - s]]; return a === b ? a >= this.to - 1 ? 'Deuce' : a ? `${a} all` : '' : a + b >= 2 * this.to - 1 && Math.abs(a - b) === 1 && Math.min(a, b) >= this.to - 1 ? `Advantage ${this.names[a > b ? s : 1 - s]}` : `${a}, ${b || 'love'}`.replace(/^0/, 'Love'); }
  big() { for (const w of [0, 1]) { const r = Match.load(this.save()).point(w); if (r === 'match' || r === 'game') return { w, what: r === 'match' ? 'Match point' : 'Game point' }; } return null; }
  save() { return JSON.parse(JSON.stringify(this)); }
  static load(o) { return new Match(JSON.parse(JSON.stringify(o))); }
}
