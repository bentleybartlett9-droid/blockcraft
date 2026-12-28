// Tennis scoring: points, games, tie-breaks and sets. Player 0 is you.
const CALL = ['Love', '15', '30', '40'];
export class Match {
  // games: how many win a set. sets: how many sets win the match. tb: only a tie-break, first to this many
  constructor(o = {}) { Object.assign(this, { games: 3, sets: 1, tb: 0, names: ['You', 'Them'], pts: [0, 0], g: [0, 0], s: [0, 0], done: [], server: 0, first: 0, breaker: false, over: false, winner: null, points: 0, stats: [{ aces: 0, winners: 0, doubles: 0, won: 0 }, { aces: 0, winners: 0, doubles: 0, won: 0 }] }, o); if (this.tb && !this.points) this.breaker = true; }
  get box() { return (this.pts[0] + this.pts[1]) % 2 ? 'ad' : 'deuce'; }
  // Somebody wins the point. Returns what it won them: 'point', 'game', 'set' or 'match'.
  point(w) {
    if (this.over) return ''; this.points++; this.stats[w].won++; const p = this.pts, l = 1 - w; p[w]++;
    if (this.breaker) { const need = this.tb || 7, n = p[0] + p[1]; if (p[w] >= need && p[w] - p[l] >= 2) { this.g[w]++; return this.endSet(w); } if (n % 2) { this.server = 1 - this.server; this.change = false; } this.swap = n % 6 === 0; return 'point'; }
    if (p[w] >= 4 && p[w] - p[l] >= 2) { this.g[w]++; this.pts = [0, 0]; this.server = 1 - this.server; const g = this.g; if (g[w] >= this.games && g[w] - g[l] >= 2) return this.endSet(w); if (g[0] === this.games && g[1] === this.games) { this.breaker = true; this.first = this.server; } return 'game'; }
    if (p[0] === p[1] && p[0] > 3) this.pts = [3, 3]; return 'point';
  }
  endSet(w) {
    this.done.push([...this.g]); this.s[w]++; if (this.breaker && !this.tb) this.server = 1 - this.first; this.breaker = false; this.pts = [0, 0]; if (this.s[w] >= this.sets) { this.over = true; this.winner = w; return 'match'; } this.g = [0, 0]; return 'set';
  }
  // What the umpire says, the server's score first.
  call() {
    const [a, b] = this.server ? [this.pts[1], this.pts[0]] : this.pts; if (this.breaker) return a === b ? `${a} all` : `${a}, ${b}`; if (a >= 3 && b >= 3) return a === b ? 'Deuce' : `Advantage ${this.names[(this.pts[0] > this.pts[1]) ? 0 : 1]}`; if (!a && !b) return ''; return a === b ? `${CALL[a]} all` : `${CALL[a]}, ${CALL[b].toLowerCase()}`;
  }
  show(i) { const [a, b] = [this.pts[i], this.pts[1 - i]]; return this.breaker ? String(a) : a >= 3 && b >= 3 ? (a > b ? 'Ad' : a === b ? '40' : '') : ['0', '15', '30', '40'][a]; }
  // Is this point for the game, set or match, and whose?
  big() { for (const w of [0, 1]) { const c = Match.load(this.save()), r = c.point(w); if (r === 'match' || r === 'set') return { w, what: r === 'match' ? 'Match point' : 'Set point' }; if (r === 'game' && w !== this.server) return { w, what: 'Break point' }; } return null; }
  save() { return JSON.parse(JSON.stringify(this)); }
  static load(o) { return new Match(JSON.parse(JSON.stringify(o))); }
}
