// The other side learns how you bat. The bowler bowls more of what troubles you and less of what you hit, and the captain moves fielders to where the runs go.
// A book is plain data, so it is kept with your save: how each kind of ball has gone for you (b), and where your runs go (z).
export const LEARN = { // tries: how many balls the bowler thinks of before picking. trust: how much what he has seen sways him. men: fielders the captain will move. after: balls he watches first
  rookie: { tries: 2, trust: 0.35, men: 1, after: 12 }, club: { tries: 2, trust: 0.6, men: 1, after: 9 }, pro: { tries: 3, trust: 0.9, men: 2, after: 6 }, legend: { tries: 4, trust: 1.2, men: 3, after: 6 }, insane: { tries: 5, trust: 1.5, men: 3, after: 5 } };
export const book = o => o && o.b && o.z ? o : { b: {}, z: [], n: 0, seen: 0 };
// A new match: they remember you, but not as well as last time.
export function newMatch(o) { const k = 0.4, q = book(o); for (const i in q.b) q.b[i] = q.b[i].map(v => Math.round(v * k * 100) / 100); q.z = q.z.slice(-30).map(([a, r, w]) => [a, r, Math.round(w * k * 100) / 100]).filter(z => z[2] > 0.15); q.n = 0; return q; }
const LEN = d => d.length < 2.6 ? 'yorker' : d.length < 4.6 ? 'full' : d.length < 7.8 ? 'good' : 'short', LINE = (d, off) => { const x = d.line * off; return x > 0.24 ? 'wide' : x < -0.1 ? 'leg' : 'straight'; };
export const tags = (d, off) => [`${d.kind}:${LEN(d)}`, `line:${LINE(d, off)}`, `ball:${d.name}`]; // the length and line matter more than what it was called
const WEIGHT = [1, 0.6, 0.8];
// After each ball. r: { runs, wicket, missed, a: degrees round from straight, off side positive, far: did it go to the rope }
export function note(q, d, off, r) {
  const good = r.wicket ? 3 : r.missed ? 1 : r.runs >= 4 ? -1.5 : r.runs ? -0.25 * r.runs : 0.3; for (const t of tags(d, off)) { const s = q.b[t] ||= [0, 0]; s[0] = s[0] * 0.93 + 1; s[1] = s[1] * 0.93 + good; }
  if (r.runs > 0 && r.a !== undefined) { q.z.push([Math.round(r.a), r.far ? 1 : 0, r.runs]); if (q.z.length > 40) q.z.shift(); } q.n++; q.seen++;
}
// How much a ball like this has troubled this batter, against how they usually go. Few balls seen, small opinion.
export function trouble(q, d, off) { let v = 0; tags(d, off).forEach((t, i) => { const s = q.b[t]; if (s) v += WEIGHT[i] * s[1] / (s[0] + 4); }); return v; }
// make(): a ball from this bowler's own collection. The best idea is likely, never certain, so you can't be sure what is coming.
export function choose(q, level, off, make, random = Math.random) {
  const L = LEARN[level] || LEARN.club; if (q.seen < L.after) return make(); const all = Array.from({ length: L.tries }, make), w = all.map(d => Math.exp(trouble(q, d, off) * L.trust * 1.6)); let u = random() * w.reduce((a, b) => a + b, 0), i = 0; while (i < w.length - 1 && (u -= w[i]) > 0) i++; return all[i];
}
const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
// Where the runs have been going lately: up to n directions, the most expensive first.
export function hot(q, n = 3) {
  const out = [], z = q.z.map((e, i) => [e[0], e[1], e[2] * Math.pow(0.95, q.z.length - 1 - i)]); let total = z.reduce((s, e) => s + e[2], 0); if (total < 5) return out;
  for (let k = 0; k < n; k++) {
    let best = null; for (const [a] of z) { let s = 0, far = 0, m = 0, c = 0; for (const e of z) { const d = apart(e[0], a); if (d < 26) { const w = e[2] * (1 - d / 40); s += w; far += e[1] ? w : 0; m += w * (((e[0] - a) % 360 + 540) % 360 - 180); c++; } } if (c > 1 && (!best || s > best.s)) best = { a: a + m / s, s, far: far > s * 0.5 }; }
    if (!best || best.s < total * 0.16) break; out.push({ a: ((best.a + 180) % 360 + 360) % 360 - 180, share: best.s / total, far: best.far }); for (const e of z) if (apart(e[0], best.a) < 34) e[2] = 0;
  } return out;
}
// The captain's field: the usual one with a few men moved to where this batter hits it. base: [[degrees round, metres out]]. deep: how many may stand back.
export function field(q, level, base, deep = 9) {
  const L = LEARN[level] || LEARN.club, F = base.map(p => [...p]), moved = []; if (q.seen < L.after * 1.5) return { F, moved };
  const used = new Set(); for (const h of hot(q, L.men + 2)) {
    if (moved.length >= L.men) break;
    if (apart(h.a, 180) < 24) continue; // straight behind is the keeper's
    const back = h.far && deep > 0, r = back ? 61 : 27, there = F.findIndex((p, i) => apart(p[0], h.a) < 9 && Math.abs(p[1] - r) < 9); if (there >= 0) { used.add(there); continue; }
    let pick = -1, cost = Infinity; F.forEach((p, i) => { if (used.has(i)) return; let need = 0; for (const e of q.z) if (apart(e[0], p[0]) < 22) need += e[2]; const c = need * 1.2 + apart(p[0], h.a) * 0.045 + Math.abs(p[1] - r) * 0.02 + (back !== p[1] > 40 ? 1.2 : 0); if (c < cost) { cost = c; pick = i; } }); // the one doing the least good
    if (pick < 0) break; F[pick] = [Math.round(h.a), r]; used.add(pick); moved.push(pick);
  }
  const far = F.map((p, i) => i).filter(i => F[i][1] > 40); for (const i of far.filter(i => !used.has(i)).reverse()) { if (far.length <= deep) break; F[i][1] = 29; far.length--; } return { F, moved };
}
