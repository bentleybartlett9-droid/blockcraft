// Tournaments of your own: a knock-out cup, or a league with a final. No graphics and no network in here, only who plays whom and who won.
import { Game, TEAMS, lengthOf } from './formats.js';

const mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
export const cleanName = n => String(n ?? '').replace(/[^\p{L}\p{N} '\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);

// o: { title, kind: 'cup' | 'league', size, overs, gold, level, ground, people: [{ n, id }], fill, online, code }
// teams: h is the number of the person playing it, and missing for a computer team. games: a and b are teams, null until they are known. r: { a: [runs, wickets, balls], b, w: 0 | 1 | -1 for a tie }
export function newTour(o) {
  const used = new Set(), people = o.people.map((p, h) => { let n = cleanName(p.n) || `Player ${h + 1}`; for (let i = 2; used.has(n.toLowerCase()); i++) n = `${n.replace(/ \d+$/, '').slice(0, 13)} ${i}`; used.add(n.toLowerCase()); return { n, h, ...(p.id ? { id: p.id } : {}) }; });
  const size = o.fill === false ? people.length : Math.max(o.size, people.length), teams = mix([...people, ...mix(TEAMS.filter(n => !used.has(n.toLowerCase()))).slice(0, size - people.length).map(n => ({ n }))]), N = teams.length;
  const T = { id: Math.random().toString(36).slice(2, 10), title: o.title, kind: N < 3 ? 'cup' : o.kind, overs: o.overs, gold: !!o.gold, level: o.level, ground: o.ground, online: !!o.online, code: o.code || '', teams, games: [], champ: null };
  if (T.kind === 'league') { // everyone plays everyone: one team stays put and the rest go round it
    const l = [...teams.keys()]; if (N % 2) l.push(-1); const M = l.length;
    for (let k = 0; k < M - 1; k++) { for (let i = 0; i < M / 2; i++) { const a = l[i], b = l[M - 1 - i]; if (a >= 0 && b >= 0) T.games.push({ k, a, b, r: null }); } l.splice(1, 0, l.pop()); }
  } else {
    let B = 2; while (B < N) B *= 2; const first = B / 2; // people are kept apart in the first round if there are computer teams for them to play
    for (let i = 0; i < first; i++) { const q = teams[i + first]; if (!q || teams[i].h === undefined || q.h === undefined) continue; const j = teams.findIndex((t, x) => t.h === undefined && teams[(x + first) % B]?.h === undefined && x !== i && x !== i + first); if (j >= 0) [teams[i], teams[j]] = [teams[j], teams[i]]; }
    for (let i = 0; i < first; i++) T.games.push({ k: 0, a: i, b: i + first < N ? i + first : -1, r: null });
    for (let k = 1, n = first / 2; n >= 1; k++, n /= 2) for (let i = 0; i < n; i++) T.games.push({ k, a: null, b: null, r: null });
  }
  return settle(T);
}
const human = (T, i) => i >= 0 && i !== null && T.teams[i].h !== undefined, ready = g => !g.r && g.a !== null && g.b !== null;
export const lastRound = T => Math.max(...T.games.map(g => g.k));
export const isFinal = (T, g) => (T.kind === 'cup' ? g.k === lastRound(T) : !!g.final);
export const canTie = (T, g) => T.kind === 'league' && !g.final; // a cup game has to have a winner
export function roundName(T, k) { if (T.kind === 'league') return T.games.some(g => g.k === k && g.final) ? 'Final' : `Round ${k + 1}`; const left = lastRound(T) - k; return ['Final', 'Semi-finals', 'Quarter-finals'][left] || `Round ${k + 1}`; }

// Two computer teams.
export function simGame(T, g) {
  for (;;) {
    const m = new Game('tour', 'pro', 'all', 'bat', { opt: lengthOf(T.overs, T.gold) }), o = { maxBalls: m.f.balls, maxWickets: m.f.wickets, set: 6 }, f = Math.random() < 0.5 ? ['you', 'foe'] : ['foe', 'you'];
    const x = m.simulate({ ...o, who: f[0] }), y = m.simulate({ ...o, who: f[1], target: x.runs + 1 }), you = f[0] === 'you' ? x : y, foe = f[0] === 'you' ? y : x; if (you.runs === foe.runs && !canTie(T, g)) continue;
    return { a: [you.runs, you.wkts, you.balls], b: [foe.runs, foe.wkts, foe.balls], w: you.runs === foe.runs ? -1 : you.runs > foe.runs ? 0 : 1 };
  }
}
// Whatever can happen without a person now does: byes, computer games, winners going through, the final, the trophy.
export function settle(T) {
  for (let again = true; again;) {
    again = false;
    if (T.kind === 'cup') { let at = 0, n = T.games.filter(g => g.k === 0).length; while (n > 1) { for (let i = 0; i < n; i++) { const g = T.games[at + i], up = T.games[at + n + (i >> 1)], s = i % 2 ? 'b' : 'a'; if (g.b === -1 && !g.r) { g.r = { bye: true, w: 0 }; again = true; } if (g.r && up[s] === null) { up[s] = g.r.w ? g.b : g.a; again = true; } } at += n; n /= 2; } }
    const k = T.games.find(g => !g.r)?.k;
    if (k !== undefined) { const now = T.games.filter(g => g.k === k), folk = now.filter(g => !g.r?.bye && (human(T, g.a) || human(T, g.b))); if (now.every(g => g.r || ready(g)) && (!folk.length || folk.some(g => g.r))) for (const g of now) if (!g.r && !folk.includes(g)) { g.r = simGame(T, g); again = true; } }
    else if (T.kind === 'league' && !T.games.some(g => g.final)) { const t = table(T); T.games.push({ k: lastRound(T) + 1, a: t[0].i, b: t[1].i, r: null, final: true }); again = true; }
    else if (T.champ === null) { const g = T.games.at(-1); T.champ = g.r.w ? g.b : g.a; }
  }
  return T;
}
const goodSide = s => Array.isArray(s) && s.length === 3 && s.every(n => Number.isInteger(n) && n >= 0 && n < 5000);
export function report(T, i, r) { // a result is only taken once, and only if it makes sense
  const g = T.games[i]; if (!g || !ready(g) || !r || !goodSide(r.a) || !goodSide(r.b)) return false; const w = r.a[0] === r.b[0] ? -1 : r.a[0] > r.b[0] ? 0 : 1; if (w < 0 && !canTie(T, g)) return false;
  g.r = { a: [...r.a], b: [...r.b], w }; settle(T); return true;
}
// The league so far: two points for a win, one for a tie, then the faster scorers. All out counts as using every over.
export function table(T) {
  const l = T.teams.map((t, i) => ({ i, n: t.n, p: 0, w: 0, l: 0, t: 0, pts: 0, f: 0, fb: 0, a: 0, ab: 0 })), { balls, wickets } = lengthOf(T.overs, T.gold);
  for (const g of T.games) { if (!g.r || g.final || g.r.bye) continue; const x = l[g.a], y = l[g.b], w = g.r.w, len = s => (s[1] >= wickets ? balls : s[2]); for (const [q, us, them, won] of [[x, g.r.a, g.r.b, w === 0], [y, g.r.b, g.r.a, w === 1]]) { q.p++; q.f += us[0]; q.fb += len(us); q.a += them[0]; q.ab += len(them); if (w < 0) { q.t++; q.pts++; } else if (won) { q.w++; q.pts += 2; } else q.l++; } }
  for (const q of l) q.rate = q.p ? (q.f / Math.max(1, q.fb) - q.a / Math.max(1, q.ab)) * 6 : 0; return l.sort((x, y) => y.pts - x.pts || y.rate - x.rate || y.f - x.f || x.i - y.i);
}
// Games waiting for a person to play them. h: only that person's.
export const waiting = (T, h) => T.games.map((g, i) => i).filter(i => { const g = T.games[i]; return ready(g) && (h === undefined ? human(T, g.a) || human(T, g.b) : T.teams[g.a]?.h === h || T.teams[g.b]?.h === h); });

// A tournament that came over the internet: keep only what is understood, and refuse the rest.
export function readTour(d) {
  const int = (n, a, b) => { if (!Number.isInteger(n) || n < a || n > b) throw Error('Bad tournament'); return n; }, N = d.teams.length; int(N, 2, 8); if (d.games.length > 40) throw Error('Bad tournament');
  const res = r => (!r ? null : r.bye ? { bye: true, w: 0 } : goodSide(r.a) && goodSide(r.b) ? { a: [...r.a], b: [...r.b], w: int(r.w, -1, 1) } : null), team = n => (n === null ? null : int(n, -1, N - 1)); lengthOf(d.overs, d.gold);
  return { id: String(d.id).slice(0, 12), title: cleanTitle(d.title), kind: d.kind === 'league' ? 'league' : 'cup', overs: d.overs, gold: !!d.gold, level: String(d.level), ground: String(d.ground), online: true, code: String(d.code).replace(/\D/g, '').slice(0, 5), champ: team(d.champ ?? null),
    teams: d.teams.map(t => ({ n: cleanName(t.n) || 'Player', ...(t.h === undefined ? {} : { h: int(t.h, 0, 7), id: String(t.id).slice(0, 16) }) })), games: d.games.map(g => ({ k: int(g.k, 0, 9), a: team(g.a), b: team(g.b), r: res(g.r), ...(g.final ? { final: true } : {}) })) };
}
export const cleanTitle = n => cleanName(n) || 'Our tournament';
