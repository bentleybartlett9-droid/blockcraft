// How bowls roll. Nothing here draws anything, so node can test it.
// You bowl towards -z from the mat at 0. A bowl is heavier on one side, so it curls that way, and more and more as it slows.
export const R = 0.0625, J = 0.0315, M = 1.5, MJ = 0.26, HALF = 2.7, DITCH = 30.5, TOUCH = 2 * Math.sqrt(R * J); // TOUCH: how far apart the middles are when a bowl touches the jack, seen from above
export const CURL = { small: 0.10, normal: 0.155, big: 0.215 }; // how much they curl. The aim for a perfect draw is half of this, in radians
export const slow = secs => 2 * 27.4 / (secs * secs); // greens are timed: how many seconds a bowl takes to stop 27.4 m away. Longer is quicker
const VMIN = 0.22, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const jackAt = (z, x = 0) => ({ jack: true, x, z, vx: 0, vz: 0, r: J, m: MJ, live: true });
// side: 1 curls to the right (+x), -1 to the left. yaw: which way it is sent, right is more than 0. v: metres a second.
export const bowlAt = (own, o = {}) => ({ own, x: 0, z: -0.6, vx: 0, vz: 0, r: R, m: M, live: true, touched: false, ditch: false, side: 1, curl: CURL.normal, ...o });
export const send = (b, yaw, v) => { b.vx = Math.sin(yaw) * v; b.vz = -Math.cos(yaw) * v; return b; };
export const speed = b => Math.hypot(b.vx, b.vz);
export const moving = W => W.all.some(b => b.live && (b.vx || b.vz));
export const world = (secs = 13, jackZ = null) => { const W = { a: slow(secs), all: [], jack: null, now: null, hits: [], t: 0 }; if (jackZ !== null) { W.jack = jackAt(jackZ); W.all.push(W.jack); } return W; };
export const copy = W => { const all = W.all.filter(b => b.live).map(b => ({ ...b })), at = b => all[W.all.filter(q => q.live).indexOf(b)] || null; return { a: W.a, all, jack: at(W.jack), now: at(W.now), hits: [], t: 0 }; };

// One small step. What happened goes into W.hits: { k: 'knock' | 'jack' | 'ditch' | 'out' | 'jackout', v, b, o }
export function step(W, dt) {
  W.t += dt; const L = W.all;
  for (const b of L) {
    if (!b.live) continue; const s = Math.hypot(b.vx, b.vz); if (!s) continue; const n = s - W.a * (b.jack ? 1.12 : 1) * dt; if (n <= 0.004) { b.vx = b.vz = 0; continue; }
    let a = 0; if (!b.jack && b.curl) a = b.side * b.curl * W.a / Math.max(VMIN, s) * dt; const c = Math.cos(a) * n / s, q = Math.sin(a) * n / s, vx = b.vx * c - b.vz * q, vz = b.vz * c + b.vx * q; b.vx = vx; b.vz = vz; b.x += vx * dt; b.z += vz * dt;
  }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const p = L[i], q = L[j]; if (!p.live || !q.live || p.ditch !== q.ditch && (p.ditch || q.ditch)) continue; if (!p.vx && !p.vz && !q.vx && !q.vz) continue; const near = p.jack || q.jack ? TOUCH : p.r + q.r, dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 >= near * near) continue;
    const d = Math.sqrt(d2) || 1e-6, nx = d2 ? dx / d : 1, nz = d2 ? dz / d : 0, rel = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz, over = near - d, im = 1 / p.m + 1 / q.m; p.x -= nx * over / p.m / im; p.z -= nz * over / p.m / im; q.x += nx * over / q.m / im; q.z += nz * over / q.m / im; if (rel <= 0) continue;
    const e = rel > 0.15 ? 0.78 : 0.3, k = (1 + e) * rel / im; p.vx -= k / p.m * nx; p.vz -= k / p.m * nz; q.vx += k / q.m * nx; q.vz += k / q.m * nz; const jack = p.jack || q.jack, b = p.jack ? q : p; if (jack && b === W.now && !b.touched) { b.touched = true; W.hits.push({ k: 'touch', b }); } for (const o of [p, q]) if (!o.jack && rel > 0.4) o.curl *= 0.6; W.hits.push({ k: jack ? 'jack' : 'knock', v: rel, b: p, o: q });
  }
  for (const b of L) {
    if (!b.live || b.ditch) continue;
    if (b.z < -DITCH) { const v = Math.hypot(b.vx, b.vz); if (b.jack || b.touched) { b.ditch = true; b.z = -DITCH - 0.13; b.vx = b.vz = 0; } else { b.live = false; b.gone = 'ditch'; b.vx = b.vz = 0; } W.hits.push({ k: 'ditch', v, b }); continue; }
    const wide = Math.abs(b.x); if (wide > HALF + 1.6 || (b.z > 1.5 && b.vz > 0)) { b.vx = b.vz = 0; }
    if (!b.vx && !b.vz && wide > HALF) { if (b.jack) { b.x = 0; b.z = -DITCH + 2; for (let k = 0; k < 40 && L.some(q => q !== b && q.live && Math.hypot(q.x - b.x, q.z - b.z) < 0.12); k++) b.z += 0.1; W.hits.push({ k: 'jackout', b }); } else { b.live = false; b.gone = 'side'; W.hits.push({ k: 'out', v: 0, b }); } }
  }
}
// Let everything run until it stops.
export function run(W, dt = 1 / 100, most = 40) { let t = 0; while (moving(W) && t < most) { step(W, dt); t += dt; } return W; }
// Where one bowl on an empty green ends up. until: stop as soon as it gets this far down the green.
export function alone(from, yaw, v, side, curl, a, until = null, dt = 1 / 60) { let { x, z } = from, vx = Math.sin(yaw) * v, vz = -Math.cos(yaw) * v; for (let i = 0; i < 4000; i++) { const s = Math.hypot(vx, vz), n = s - a * dt; if (n <= 0.004) break; const w = side * curl * a / Math.max(VMIN, s) * dt, c = Math.cos(w) * n / s, q = Math.sin(w) * n / s; [vx, vz] = [vx * c - vz * q, vz * c + vx * q]; x += vx * dt; z += vz * dt; if (until !== null && z <= until) break; } return { x, z, v: Math.hypot(vx, vz) }; }
// The way to send it so that it stops at (x, z).
export function draw(from, to, side, curl, a) { const d = Math.max(1, from.z - to.z); let yaw = -side * curl / 2 + (to.x - from.x) / d, v = Math.sqrt(2 * a * d); for (let i = 0; i < 7; i++) { const e = alone(from, yaw, v, side, curl, a), D = Math.max(1, from.z - e.z); yaw -= (e.x - to.x) / D; v *= Math.sqrt(d / D); } return { yaw, v }; }
// The way to send it at a speed so that it goes over (x, z) on its way. null: too slow to get there
export function through(from, to, v, side, curl, a) { const d = Math.max(1, from.z - to.z); if (v * v < 2 * a * d * 1.02) return null; let yaw = (to.x - from.x) / d; for (let i = 0; i < 6; i++) { const e = alone(from, yaw, v, side, curl, a, to.z); yaw -= (e.x - to.x) / d; } return { yaw, v }; }
// The path of a bowl, for the line on the grass.
export function path(from, yaw, v, side, curl, a, n = 60) { const out = [], dt = v / a / n; let { x, z } = from, vx = Math.sin(yaw) * v, vz = -Math.cos(yaw) * v; out.push([x, z]); const k = Math.max(1, Math.ceil(dt * 40)), h = dt / k; for (let i = 0; i < n; i++) { for (let j = 0; j < k; j++) { const s = Math.hypot(vx, vz), q = s - a * h; if (q <= 0.004) return out; const w = side * curl * a / Math.max(VMIN, s) * h, c = Math.cos(w) * q / s, e = Math.sin(w) * q / s; [vx, vz] = [vx * c - vz * e, vz * c + vx * e]; x += vx * h; z += vz * h; } out.push([x, z]); if (z < -DITCH) break; } return out; }

// ---------- your own arm ----------
// help: how much of a mistake is taken out of the line and the weight. A throw a long way from a draw is left alone, so you can still drive.
export const LEVELS = { easy: { name: 'Lots', yaw: 0.86, v: 0.9 }, club: { name: 'Some', yaw: 0.68, v: 0.76 }, pro: { name: 'A little', yaw: 0.42, v: 0.5 }, real: { name: 'None', yaw: 0, v: 0 } };
const pull = (e, k, w) => { const q = clamp(1 - (e / w) ** 4, 0, 1); return e * (1 - k * q); }; // e: how far out. w: further out than this is on purpose
// yaw, v: as your hand sent it. to: where a good one stops. Gives back what the bowl does.
export function helped(yaw, v, from, to, side, curl, a, level, t = null) { const l0 = LEVELS[level] || LEVELS.club, L = t && l0.yaw ? { yaw: 1 - (1 - l0.yaw) * t.yaw, v: 1 - (1 - l0.v) * t.v } : l0, b = draw(from, to, side, curl, a), e = Math.log(clamp(v, 0.3, 14) / b.v), y = yaw - b.yaw; return { yaw: clamp(b.yaw + pull(y, L.yaw, 0.2), -0.5, 0.5), v: clamp(b.v * Math.exp(pull(e, L.v, 0.62)), 0.6, 11), best: b, off: { yaw: y, v: e } }; }
// How fast and which way the hand was going as it let go. hist: [{ t, x, y, z }], newest last
export function swung(hist) { const n = hist.length; if (n < 5) return null; let best = null; for (let i = Math.max(1, n - 9); i < n; i++) { const a = hist[Math.max(0, i - 4)], b = hist[i], t = b.t - a.t; if (t < 0.012) continue; const vx = (b.x - a.x) / t, vy = (b.y - a.y) / t, vz = (b.z - a.z) / t, f = -vz; if (!best || f > best.f) best = { f, vx, vy, vz }; } if (!best || best.f < 0.75) return null; const v = Math.hypot(best.vx, best.vz); return { yaw: Math.atan2(best.vx, best.f), v: Math.hypot(v, best.vy * 0.5) }; }

// ---------- the computer ----------
export const bell = (rand = Math.random) => (rand() + rand() + rand() + rand() + rand() + rand() - 3) / 0.7071;
// How good the head is for `me`. More is better.
export function worth(W, me) { const s = shots(W), j = W.jack, mine = W.all.filter(b => b.live && !b.jack && b.own === me), near = Math.min(3, ...mine.map(b => Math.hypot(b.x - j.x, b.z - j.z))); return (s.own === me ? s.n : -s.n) - near * 0.22; }
export function shots(W) { const j = W.jack; if (!j) return { own: -1, n: 0, list: [], d: [] }; const L = W.all.filter(b => b.live && !b.jack).map(b => ({ b, d: Math.max(0, Math.hypot(b.x - j.x, b.z - j.z) - TOUCH) })).sort((p, q) => p.d - q.d); if (!L.length) return { own: -1, n: 0, list: [], d: L }; const o = L[0].b.own, other = L.find(q => q.b.own !== o); if (other && other.d - L[0].d < 0.0005) return { own: -1, n: 0, list: [], d: L }; const list = L.filter(q => q.b.own === o && (!other || q.d < other.d)).map(q => q.b); return { own: o, n: list.length, list, d: L }; }
// skill: { v, yaw: how far out they are, brain: 0 draws and hopes, 1 looks at the head, 2 thinks it through }
// A thought at a time, so that nothing stops while they think: for (const x of think(...)); the last one is the choice.
export function* think(W, me, skill, from, curl, rand = Math.random) {
  const j = W.jack, list = []; for (const side of [1, -1]) list.push({ k: 'draw', side, ...draw(from, { x: j.x, z: Math.max(j.z - 0.12, -DITCH + 0.3) }, side, curl, W.a) }); const s = shots(W);
  if (skill.brain > 0 && !j.ditch) { for (const side of [1, -1]) { const over = draw(from, { x: j.x, z: Math.max(j.z - 0.9, -DITCH + 0.2) }, side, curl, W.a); list.push({ k: 'on', side, ...over }); } const top = s.d.find(q => q.b.own !== me)?.b; if (s.own !== me && s.own >= 0 && top) for (const v of [5, 6.6]) for (const side of [1, -1]) { const q = through(from, top, v, side, curl, W.a); if (q) list.push({ k: 'drive', side, ...q }); } }
  let best = null; const n = [1, 3, 5][skill.brain] || 1; for (const c of list) { let sum = 0; for (let i = 0; i < n; i++) { const Q = copy(W), b = bowlAt(me, { ...from, side: c.side, curl }); send(b, c.yaw + (n > 1 ? bell(rand) * skill.yaw : 0), c.v * (1 + (n > 1 ? bell(rand) * skill.v : 0))); Q.all.push(b); Q.now = b; run(Q, 1 / 50, 26); sum += Q.jack ? worth(Q, me) : 0; yield null; } c.w = sum / n + (skill.brain ? 0 : rand()); if (!best || c.w > best.w) best = c; }
  yield { ...best, yaw: best.yaw + bell(rand) * skill.yaw, v: best.v * (1 + bell(rand) * skill.v) };
}
export const choose = (...a) => { let c; for (const x of think(...a)) c = x; return c; };
