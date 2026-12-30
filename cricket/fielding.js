// What the rest of the side does once the ball is hit. One man goes for it (the rules in physics.js say who, and whether he gets there); these are the jobs of the other ten:
// chase as well, dive at one going past, back up, get to the stumps, get in line with the throw, run round the rope, or come in close. Only what you see: none of it changes the score. No graphics in here.
const hyp = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// o: { men: [{ x, z, role, out }], chase, plan, pts, dt, run, field: { cx, cz, r }, pitch, small, clear: [{ x, z }] places to keep out of, busy: the bowler is you }
// Gives back [{ i, x, z, v, wait, then, job, next }]: man i sets off after `wait` seconds for x, z at v metres a second.
export function jobs(o) {
  const { men, chase, plan, pts, dt, run, field, pitch, small = false, clear = [] } = o, out = [], used = new Set([chase]), type = plan.type, at = plan.p || pts[pts.length - 1], E = { x: at.x, z: at.z }, tEnd = plan.t ?? (pts.length - 1) * dt;
  if (!/fielded|four|six|caught/.test(type)) return out;
  const from = pts[0], b0 = pts[Math.max(0, Math.min(pts.length - 1, plan.i ?? pts.length - 1) - 10)], dd = hyp(E.x - b0.x, E.z - b0.z), fd = hyp(E.x - from.x, E.z - from.z) || 1, dir = dd > 0.3 ? { x: (E.x - b0.x) / dd, z: (E.z - b0.z) / dd } : { x: (E.x - from.x) / fd, z: (E.z - from.z) / fd }, side = { x: dir.z, z: -dir.x };
  const inside = (p, m = 2.6) => { const x = p.x - field.cx, z = p.z - field.cz, d = hyp(x, z), k = d > field.r - m ? (field.r - m) / d : 1; return { x: field.cx + x * k, z: field.cz + z * k }; }, away = (a, b) => hyp(a.x - b.x, a.z - b.z), field_ = i => men[i].role === 'field' && !men[i].out;
  const near = (p, max = 99) => { let b = -1, bd = max; men.forEach((m, i) => { if (used.has(i) || !field_(i)) return; const d = away(m, p); if (d < bd) { bd = d; b = i; } }); return b; };
  const crosses = (a, b, c, gap) => { const x = b.x - a.x, z = b.z - a.z, l = x * x + z * z || 1, k = clamp(((c.x - a.x) * x + (c.z - a.z) * z) / l, 0, 1); return hyp(a.x + x * k - c.x, a.z + z * k - c.z) < gap; };
  const send = (i, p, v, wait, job, more = {}) => {
    if (i < 0 || used.has(i)) return false; const q = more.free ? p : inside(p), m = men[i], d = away(m, q); if (d < 0.7) return false;
    for (const j of out) if (hyp(j.x - q.x, j.z - q.z) < 2.6) return false; // two men never end up on one spot
    if (clear.some(c => crosses(m, q, c, c.r || 1.5))) return false; // and never through the middle of you, or the wickets
    used.add(i); out.push({ i, x: q.x, z: q.z, v: Math.max(1.2, v), wait, then: 'idle', job, ...more }); return true;
  };
  const quick = type === 'fielded' && tEnd < 0.8; // straight to a man: there is no time for anything else

  // The ball is going past somebody, and he throws himself at it.
  if (type !== 'caught' && !quick) {
    const tries = []; men.forEach((m, i) => { if (used.has(i) || !field_(i)) return; let best = 9, k = 0; const last = Math.min(pts.length - 1, plan.i ?? 1e9); for (let n = 2; n < last; n++) { const p = pts[n]; if (p.y > 1.1) continue; const d = hyp(p.x - m.x, p.z - m.z); if (d < best) { best = d; k = n; } } const t = k * dt; if (best > 1.5 && best < 5.2 && t > 0.5 && t < tEnd - 0.25) tries.push({ i, best, p: pts[k], t }); });
    tries.sort((a, b) => a.best - b.best).slice(0, 2).forEach(q => { const m = men[q.i], dive = q.best > 2.9, go = q.best - (dive ? 1.75 : 1.05), k = go / q.best, wait = Math.min(0.3, q.t * 0.35), v = go / Math.max(0.2, q.t - wait - 0.02); if (go > 0.45 && v < 7.4) send(q.i, { x: m.x + (q.p.x - m.x) * k, z: m.z + (q.p.z - m.z) * k }, v, wait, 'try', { then: dive ? 'dive' : 'catch', free: true, next: { after: q.t + (dive ? 1.35 : 0.75), x: inside(E).x, z: inside(E).z, v: run * 0.95, part: 0.55 } }); });
  }
  // A second man goes hard after it too.
  const reachy = small ? 12 : 48;
  if (!quick) {
    const p = type === 'four' ? { x: E.x - dir.x * 7 + side.x * 2.8, z: E.z - dir.z * 7 + side.z * 2.8 } : type === 'six' ? { x: inside(E).x + side.x * 6, z: inside(E).z + side.z * 6 } : type === 'caught' ? { x: E.x + side.x * 4 - dir.x, z: E.z + side.z * 4 - dir.z } : { x: E.x + dir.x * 4.5 + side.x, z: E.z + dir.z * 4.5 + side.z };
    const i = near(p, reachy); if (i >= 0) { const d = away(men[i], p); send(i, p, type === 'fielded' || type === 'caught' ? clamp(d / Math.max(0.6, tEnd - 0.1), 3.2, run * 1.08) : run * 1.08, 0.34, 'second'); }
  }
  // Somebody at each set of stumps, on the side the ball is, for the throw.
  const s = E.x < 0 ? -1 : 1; men.forEach((m, i) => {
    if (used.has(i) || m.out || type === 'six' || type === 'caught') return;
    if (m.role === 'keeper' && m.z > 2.6) send(i, { x: s * 0.75, z: 1.95 }, clamp(m.z * 0.62, 2.4, 4.8), 0.4, 'stumps'); else if (m.role === 'bowler' && !o.busy) send(i, { x: s * 0.95, z: -pitch - 0.9 }, 3.4, 0.95, 'stumps', { free: true });
  });
  // One gets in line behind the stumps in case the throw is wild.
  if (type === 'fielded' && !quick && tEnd > 1 && !small) { const z = Math.abs(E.z) < Math.abs(E.z + pitch) ? 0 : -pitch, d = hyp(E.x, E.z - z) || 1, p = { x: -E.x / d * 13, z: z - (E.z - z) / d * 13 }; if (d > 14) send(near(p, 32), p, 4.9, 0.5, 'backup'); }
  // The men on the rope run round it towards the ball, and everybody else comes in a few steps, quicker the nearer they are to it.
  const a0 = Math.atan2(E.x - field.cx, E.z - field.cz); men.forEach((m, i) => {
    if (used.has(i) || !field_(i)) return; const x = m.x - field.cx, z = m.z - field.cz, r = hyp(x, z), a = Math.atan2(x, z); let turn = a0 - a; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (!quick && !small && r > 43 && Math.abs(turn) < 1.35 && type !== 'caught') { const go = clamp(turn * 0.62, -15 / r, 15 / r); if (send(i, { x: field.cx + Math.sin(a + go) * (r + 1), z: field.cz + Math.cos(a + go) * (r + 1) }, 5.2, 0.4 + i % 3 * 0.09, 'round')) return; }
    const d = away(m, E) || 1, step = Math.min(d * 0.4, quick ? 1.6 : d < 30 ? 6.5 : 3.6); send(i, { x: m.x + (E.x - m.x) / d * step, z: m.z + (E.z - m.z) / d * step }, quick ? 1.5 : d < 30 ? 3.5 : 2, 0.45 + i % 4 * 0.11, 'in');
  });
  return out;
}
