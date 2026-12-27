// Cricket physics and rules. No three.js in here, so it can be tested in node.
// Units: metres, seconds. Striker's stumps at z=0, bowler's stumps at z=-20.12, y up.
export const PITCH = 20.12, CREASE = 1.22, BALL_R = 0.036, BALL_M = 0.156;
export const FIELD = { cx: 0, cz: -10, r: 65 };
export const STUMP_H = 0.711, STUMP_HALF_W = 0.114;
const G = 9.81, DRAG = 0.0065;

// Bat space: origin at the bottom hand, blade runs along -Y, hitting face is +Z.
export const BLADE = { x: 0.054, yTop: -0.13, yBot: -0.69, zFront: 0.02, zBack: -0.03, sweet: -0.50 };

const v = (x = 0, y = 0, z = 0) => ({ x, y, z });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const len = a => Math.sqrt(dot(a, a));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const mix = (a, b, t) => a + (b - a) * t;

export function rotate(q, p) {
  const tx = 2 * (q.y * p.z - q.z * p.y), ty = 2 * (q.z * p.x - q.x * p.z), tz = 2 * (q.x * p.y - q.y * p.x);
  return v(p.x + q.w * tx + q.y * tz - q.z * ty, p.y + q.w * ty + q.z * tx - q.x * tz, p.z + q.w * tz + q.x * ty - q.y * tx);
}
const conj = q => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
function nlerp(a, b, t) {
  const s = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1;
  const q = { x: mix(a.x, s * b.x, t), y: mix(a.y, s * b.y, t), z: mix(a.z, s * b.z, t), w: mix(a.w, s * b.w, t) };
  const l = Math.hypot(q.x, q.y, q.z, q.w);
  q.x /= l; q.y /= l; q.z /= l; q.w /= l;
  return q;
}

// ---------- delivery ----------
// b: {p, v, swing, turn, keep, bounced}
export function stepDelivery(b, dt) {
  const s = len(b.v), k = DRAG * s;
  b.v.x += (-k * b.v.x + (b.bounced ? 0 : b.swing)) * dt;
  b.v.y += (-G - k * b.v.y) * dt;
  b.v.z += -k * b.v.z * dt;
  b.p.x += b.v.x * dt; b.p.y += b.v.y * dt; b.p.z += b.v.z * dt;
  if (b.p.y < BALL_R && b.v.y < 0) {
    b.p.y = BALL_R;
    b.v.y *= -0.57;
    if (!b.bounced) { b.bounced = true; b.v.z *= b.keep; b.v.x += b.turn; b.bounceAt = { ...b.p }; }
    return true;
  }
  return false;
}

export const newDelivery = (p, vel, d) =>
  ({ p: { ...p }, v: { ...vel }, swing: d.swing, turn: d.turn, keep: d.keep, bounced: false, bounceAt: null });

function fly(p, vel, d, zEnd) {
  const b = newDelivery(p, vel, d);
  let t = 0;
  while (b.p.z < zEnd && t < 4) { stepDelivery(b, 1 / 400); t += 1 / 400; }
  // A ball that never lands before zEnd is carried on to find where it would land.
  const at = { x: b.p.x, y: b.p.y, t };
  while (!b.bounced && t < 5) { stepDelivery(b, 1 / 400); t += 1 / 400; }
  return { at, bz: b.bounceAt ? b.bounceAt.z : 10 };
}

// Find the release velocity that pitches `length` metres from the stumps and passes the batter at `line`.
export function solveDelivery(release, d) {
  const zEnd = -CREASE - 0.2;
  let vx = 0, vy = 0;
  const mk = (x, y) => v(x, y, Math.sqrt(Math.max(25, d.speed * d.speed - x * x - y * y)));
  for (let i = 0; i < 4; i++) {
    let lo = -14, hi = 9; // more upward speed always lands it closer to the batter
    for (let k = 0; k < 14; k++) {
      vy = (lo + hi) / 2;
      if (fly(release, mk(vx, vy), d, zEnd).bz < -d.length) lo = vy; else hi = vy;
    }
    const at = fly(release, mk(vx, vy), d, zEnd).at;
    vx += (d.line - at.x) / at.t;
  }
  const vel = mk(vx, vy);
  return { vel, arrive: fly(release, vel, d, zEnd).at };
}

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
// pad: extra reach of the bat (m). guide: how much the ball follows your swing. mercy: chance that a ball heading for the stumps is bowled past them instead. early: how early a swing may be (s). carry: how much of a big hit's extra speed survives.
export const LEVELS = {
  rookie: { name: 'Rookie', pace: 0.46, assist: 2.1,  power: 2.05, run: 3.1, react: 0.7, reach: 0.4, hands: 0.08,  rpo: 6, pad: 0.075, guide: 0.45, mercy: 0.95, early: 0.085, carry: 0.6 },
  club:   { name: 'Club',   pace: 0.58, assist: 1.7,  power: 1.95, run: 3.6, react: 0.6, reach: 0.45, hands: 0.55,  rpo: 7, pad: 0.055, guide: 0.35, mercy: 0.85, early: 0.065, carry: 0.55 },
  pro:    { name: 'Pro',    pace: 0.78,  assist: 1.3,  power: 1.65, run: 4.6, react: 0.48, reach: 0.6, hands: 0.72, rpo: 9.5, pad: 0.03, guide: 0.2, mercy: 0.65, early: 0.035, carry: 0.6 },
  legend: { name: 'Legend', pace: 1.0,  assist: 1.0,  power: 1.4,  run: 5.8, react: 0.38, reach: 0.8, hands: 0.9, rpo: 12, pad: 0.012, guide: 0.08, mercy: 0.35, early: 0, carry: 0.68 },
};
export const BOWLERS = { mix: 'Mixed', pace: 'Pace', spin: 'Spin' };

// Every bowler is one of these: their usual balls (repeats are more likely) and how quick they are for their kind.
export const STYLES = {
  fast: { name: 'Fast', kind: 'pace', speed: 1.08, balls: ['good', 'good', 'full', 'yorker', 'bouncer', 'bouncer', 'out'] },
  swing: { name: 'Swing', kind: 'pace', speed: 0.97, balls: ['out', 'out', 'in', 'in', 'full', 'good', 'yorker'] },
  medium: { name: 'Medium', kind: 'pace', speed: 0.86, balls: ['good', 'good', 'full', 'slower', 'slower', 'in', 'yorker'] },
  off: { name: 'Off spin', kind: 'spin', speed: 1.03, balls: ['offbreak', 'offbreak', 'offbreak', 'arm'] },
  leg: { name: 'Leg spin', kind: 'spin', speed: 0.94, balls: ['legbreak', 'legbreak', 'legbreak', 'googly', 'arm'] },
};
// off: +1 when the off side is +x (right-hander), -1 for a left-hander.
export function chooseDelivery(kind, level, off, sixes = false, style = null) {
  const L = LEVELS[level];
  if (kind === 'mix') kind = Math.random() < 0.6 ? 'pace' : 'spin';
  const own = !sixes && STYLES[style]?.kind === kind ? STYLES[style] : null;
  let d;
  if (sixes) {
    d = { name: 'Slot ball', speed: rnd(23, 27), length: rnd(3.5, 5.5), line: off * rnd(-0.02, 0.18), swing: 0, turn: 0 };
    kind = 'pace';
  } else if (kind === 'pace') {
    const type = pick(own?.balls || ['good', 'good', 'good', 'full', 'full', 'out', 'in', 'yorker', 'bouncer', 'slower']);
    d = { name: 'Good length', speed: rnd(35, 39), length: rnd(5.5, 7.5), line: off * rnd(-0.05, 0.3), swing: 0, turn: rnd(-0.4, 0.4) };
    if (type === 'full') Object.assign(d, { name: 'Full ball', length: rnd(3, 4.5) });
    if (type === 'out') Object.assign(d, { name: 'Outswinger', swing: off * 4, length: rnd(4, 6), line: off * rnd(0.05, 0.4) });
    if (type === 'in') Object.assign(d, { name: 'Inswinger', swing: -off * 4, length: rnd(4, 6), line: off * rnd(-0.08, 0.15) });
    if (type === 'yorker') Object.assign(d, { name: 'Yorker', length: rnd(1.7, 2.2), line: off * rnd(-0.08, 0.12) });
    if (type === 'bouncer') Object.assign(d, { name: 'Bouncer', length: rnd(9, 10.5), speed: rnd(36, 40), line: off * rnd(0.05, 0.3) });
    if (type === 'slower') Object.assign(d, { name: 'Slower ball', speed: rnd(27, 30), length: rnd(4, 6) });
  } else {
    const type = pick(own?.balls || ['offbreak', 'offbreak', 'legbreak', 'legbreak', 'googly', 'arm']);
    d = { name: 'Off break', speed: rnd(22, 25), length: rnd(3.5, 5.5), line: off * rnd(-0.08, 0.22), swing: 0, turn: -off * rnd(0.8, 1.8) };
    if (type === 'legbreak') Object.assign(d, { name: 'Leg break', turn: off * rnd(0.9, 2), line: off * rnd(0, 0.35) });
    if (type === 'googly') Object.assign(d, { name: 'Googly', turn: -off * rnd(0.8, 1.6) });
    if (type === 'arm') Object.assign(d, { name: 'Arm ball', turn: 0, speed: rnd(25, 27) });
  }
  d.kind = kind; if (own) d.speed *= own.speed;
  d.keep = kind === 'spin' ? 0.82 : 0.9;
  // Slow spin barely slows further, or it would be unplayably loopy.
  d.speed *= kind === 'spin' ? mix(1, L.pace, 0.45) : L.pace;
  d.swing *= L.pace;
  return d;
}

// ---------- bat on ball ----------
// ball moves p0->p1 while the bat moves poseA->poseB ({p,q}); batV/batW are its velocity and spin at the hand.
export function batContact(p0, p1, ballV, poseA, poseB, batV, batW, dt, level, kind = { w: 1, len: 1, power: 1, sweet: 1 }) {
  const near = Math.min(Math.hypot(p0.x - poseB.p.x, p0.y - poseB.p.y, p0.z - poseB.p.z),
    Math.hypot(p1.x - poseB.p.x, p1.y - poseB.p.y, p1.z - poseB.p.z));
  const L = LEVELS[level], power = L.power * kind.power, yBot = BLADE.yBot - (kind.len - 1) * 0.575;
  const travel = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z) + (len(batV) + len(batW) * 0.7) * dt;
  if (near > 1.25 + travel) return null;
  const n = clamp(Math.ceil(travel / 0.012), 2, 160);
  const hx = BLADE.x * L.assist * kind.w, grow = (L.assist - 1) * 0.05 + L.pad * 0.5, skin = BALL_R + L.pad;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const q = nlerp(poseA.q, poseB.q, t);
    const hand = v(mix(poseA.p.x, poseB.p.x, t), mix(poseA.p.y, poseB.p.y, t), mix(poseA.p.z, poseB.p.z, t));
    const w = v(mix(p0.x, p1.x, t), mix(p0.y, p1.y, t), mix(p0.z, p1.z, t));
    const l = rotate(conj(q), v(w.x - hand.x, w.y - hand.y, w.z - hand.z));
    const c = v(clamp(l.x, -hx, hx), clamp(l.y, yBot - grow, BLADE.yTop + grow), clamp(l.z, BLADE.zBack, BLADE.zFront));
    let nl = v(l.x - c.x, l.y - c.y, l.z - c.z);
    const dist = len(nl);
    if (dist > skin) continue;
    if (dist < 1e-5) {
      // Centre is inside the blade: push out of whichever face the ball came at.
      const vl = rotate(conj(q), ballV);
      nl = v(0, 0, vl.z > 0 ? -1 : 1);
    } else nl = v(nl.x / dist, nl.y / dist, nl.z / dist);
    const past = Math.max(Math.abs(l.x) - hx, yBot - grow - l.y, l.y - BLADE.yTop - grow), edge = past > 0.02 + L.pad * 0.6;
    if (edge) { nl.x *= 2; const k = len(nl); nl = v(nl.x / k, nl.y / k, nl.z / k); }
    if (!edge) { // a flat blade: anything that is not a real edge comes off the face, not off a rounded corner
      const side = nl.z >= 0 ? 1 : -1; nl = v(nl.x * 0.25, nl.y * 0.25, side); const k = len(nl); nl = v(nl.x / k, nl.y / k, nl.z / k);
    }
    const nw = rotate(q, nl);
    const r = v(w.x - hand.x, w.y - hand.y, w.z - hand.z);
    const bv = v(batV.x + batW.y * r.z - batW.z * r.y, batV.y + batW.z * r.x - batW.x * r.z, batV.z + batW.x * r.y - batW.y * r.x);
    bv.x *= power; bv.y *= power; bv.z *= power;
    const rel = v(ballV.x - bv.x, ballV.y - bv.y, ballV.z - bv.z);
    const vn = dot(rel, nw);
    if (vn >= 0) continue;
    const offLen = Math.abs(l.y - BLADE.sweet) / (0.3 * kind.sweet), offWid = Math.abs(l.x) / hx / Math.sqrt(kind.sweet);
    const quality = clamp(1 - 0.5 * offLen * offLen - 0.35 * offWid * offWid, edge ? 0 : L.pad * 5, 1);
    const e = mix(0.18, 0.55, quality), massRatio = mix(0.62, 0.89, quality);
    const j = -(1 + e) * massRatio * vn, grip = 0.12;
    const out = v(0, 0, 0);
    for (const a of ['x', 'y', 'z']) out[a] = ballV[a] + j * nw[a] - grip * (rel[a] - vn * nw[a]);
    const swing = Math.hypot(bv.x, bv.z), flat = Math.hypot(out.x, out.z);
    if (!edge && swing > 6 && flat > 1 && out.x * bv.x + out.z * bv.z > 0) { // the ball goes where the swing goes
      const x = mix(out.x / flat, bv.x / swing, L.guide), z = mix(out.z / flat, bv.z / swing, L.guide), k = Math.hypot(x, z) || 1; out.x = x / k * flat; out.z = z / k * flat;
      const low = -flat * mix(0.6, 0.06, Math.min(1, L.guide * 2)); if (out.y < low) out.y = low; // not driven straight into the turf
    }
    // Beating the infield is easy; clearing the rope takes a hard swing out of the middle.
    const s = len(out), fast = 20, most = mix(22, 45, quality * quality) * Math.sqrt(kind.power), want = Math.min(most, s < fast ? s : fast + (s - fast) * L.carry);
    if (s > want) for (const a of ['x', 'y', 'z']) out[a] *= want / s;
    // Friction along the face spins the ball: cutting under it makes it hang, slicing across it makes it curl.
    const rt = v(rel.x - vn * nw.x, rel.y - vn * nw.y, rel.z - vn * nw.z), ks = 2.5 * grip / BALL_R;
    const spin = v(ks * (nw.y * rt.z - nw.z * rt.y), ks * (nw.z * rt.x - nw.x * rt.z), ks * (nw.x * rt.y - nw.y * rt.x)), sl = len(spin); if (sl > 120) for (const a of ['x', 'y', 'z']) spin[a] *= 120 / sl;
    // Start clear of the bat.
    const push = Math.max(0, BALL_R - dist) + 0.002;
    return { p: v(w.x + nw.x * push, Math.max(BALL_R, w.y + nw.y * push), w.z + nw.z * push), v: out, quality, edge, spin, side: clamp(l.x / hx, -1, 1), up: l.y - BLADE.sweet, batSpeed: len(bv) / power, t };
  }
  return null;
}

// Height of the lowest corner of a bat held at p,q. Below zero, it is in the ground.
export function batLow(p, q, kind = { w: 1, len: 1 }) {
  const yBot = BLADE.yBot - (kind.len - 1) * 0.575; let low = Infinity;
  for (const x of [-BLADE.x * kind.w, BLADE.x * kind.w]) for (const y of [yBot, BLADE.yTop]) for (const z of [BLADE.zBack, BLADE.zFront]) low = Math.min(low, rotate(q, v(x, y, z)).y);
  return Math.min(low, rotate(q, v(0, 0.18, 0)).y) + p.y;
}
// Does this delivery hit the stumps if nobody touches it?
export function onStumps(release, d, vel) {
  const b = newDelivery(release, vel, d); for (let i = 0; i < 1600; i++) { const a = { ...b.p }; stepDelivery(b, 1 / 300); if (hitsStumps(a, b.p)) return true; if (b.p.z > 0.1) return false; } return false;
}

// ---------- after the hit ----------
const inStumps = p => Math.abs(p.x) < STUMP_HALF_W + BALL_R && p.y < STUMP_H + BALL_R;
export const hitsStumps = (a, b) => {
  if (a.z > 0 === b.z > 0 || a.z === b.z) return false;
  const t = a.z / (a.z - b.z);
  return inStumps(v(mix(a.x, b.x, t), mix(a.y, b.y, t), 0));
};
export const radius = p => Math.hypot(p.x - FIELD.cx, p.z - FIELD.cz);
export const PATH_DT = 1 / 90;

// Whole flight of a struck ball, up to the rope, rest or 14 s.
const LIFT = 0.00057, TURF = 0.35;
// A struck ball landing: hard landings lose more bounce, and the turf grips or lets it skid depending on angle and spin.
export function turfBounce(vel, w) {
  const down = -vel.y, e = clamp(0.56 - 0.012 * down, 0.3, 0.56), sx = vel.x + w.z * BALL_R, sz = vel.z - w.x * BALL_R, s = Math.hypot(sx, sz);
  if (s > 1e-6) { const j = -Math.min(2 / 7 * s, TURF * (1 + e) * down) / s, jx = j * sx, jz = j * sz; vel.x += jx; vel.z += jz; w.x -= 2.5 / BALL_R * jz; w.z += 2.5 / BALL_R * jx; }
  vel.x *= 0.92; vel.z *= 0.92; vel.y = down * e; // the grass itself
}
export function simulatePath(p, vel, safe = false, spin = null) { // safe: it cannot be dragged on to the stumps
  const w = { x: spin?.x || 0, y: spin?.y || 0, z: spin?.z || 0 };
  const b = { p: { ...p }, v: { ...vel } }, pts = [{ ...b.p, air: true, s: len(vel) }];
  let air = true, rolling = false, carry = null, end = 'rest', t = 0;
  const sub = 3, dt = PATH_DT / sub;
  while (t < 14) {
    const prev = { ...b.p };
    for (let i = 0; i < sub; i++) {
      const s = len(b.v), k = DRAG * s;
      if (rolling) {
        const h = Math.hypot(b.v.x, b.v.z), nh = Math.max(0, h - (2.6 + 0.05 * h) * dt), f = h > 0 ? nh / h : 0;
        b.v.x *= f; b.v.z *= f; b.v.y = 0; b.p.y = BALL_R;
      } else {
        const { x, y, z } = b.v;
        b.v.x += (LIFT * (w.y * z - w.z * y) - k * x) * dt; b.v.y += (LIFT * (w.z * x - w.x * z) - G - k * y) * dt; b.v.z += (LIFT * (w.x * y - w.y * x) - k * z) * dt;
      }
      b.p.x += b.v.x * dt; b.p.y += b.v.y * dt; b.p.z += b.v.z * dt;
      if (!rolling && b.p.y < BALL_R && b.v.y < 0) {
        b.p.y = BALL_R;
        if (air) { air = false; carry = Math.hypot(b.p.x - p.x, b.p.z - p.z); }
        turfBounce(b.v, w);
        if (b.v.y < 0.7) rolling = true;
      }
    }
    t += PATH_DT;
    pts.push({ ...b.p, air, s: len(b.v) });
    if (t < 1.5 && !safe && hitsStumps(prev, b.p)) { end = 'stumps'; break; }
    if (radius(b.p) >= FIELD.r) { end = air ? 'six' : 'four'; break; }
    if (rolling && len(b.v) < 0.05) break;
  }
  if (carry === null) {
    // Over the rope on the full: carry on to the ground for the distance.
    let q = { ...b.p }, w = { ...b.v };
    while (q.y > 0) { const k = DRAG * len(w); w.x -= k * w.x * 0.01; w.y -= (G + k * w.y) * 0.01; w.z -= k * w.z * 0.01; q.x += w.x * 0.01; q.y += w.y * 0.01; q.z += w.z * 0.01; }
    carry = Math.hypot(q.x - p.x, q.z - p.z);
  }
  return { pts, end, carry };
}

// Who gets to the ball first? fielders: [{x,z,role}]
// Runs are simply how long it takes them to get the ball: one for every `per` seconds, three at most.
export const RUN_TIME = 2, RUN_TIME_AI = 2.5;
export function planFielding(path, fielders, level, random = Math.random, per = RUN_TIME) {
  const L = LEVELS[level], { pts } = path;
  let found = null;
  for (let i = 1; i < pts.length && !found; i++) {
    const p = pts[i], t = i * PATH_DT;
    if (p.y > 2.4) continue;
    let best = Infinity;
    fielders.forEach((f, idx) => {
      const react = f.role === 'keeper' ? 0.14 : f.role === 'bowler' ? L.react + 0.2 : L.react;
      const reach = f.role === 'keeper' ? 1.0 : L.reach;
      if (t < react * 0.8) return;
      const d = Math.hypot(p.x - f.x, p.z - f.z), slack = d - reach - L.run * Math.max(0, t - react);
      if (slack <= 0 && slack < best) { best = slack; found = { fielder: idx, i, t, p, stretch: d / (reach + L.run * Math.max(0, t - react)) }; }
    });
  }
  if (!found) {
    if (path.end !== 'rest') return { type: path.end, runs: path.end === 'six' ? 6 : path.end === 'four' ? 4 : 0, i: pts.length - 1, t: (pts.length - 1) * PATH_DT };
    // Ball stopped dead: the nearest man walks over to it.
    const p = pts[pts.length - 1], d = fielders.map(f => Math.hypot(p.x - f.x, p.z - f.z)), idx = d.indexOf(Math.min(...d));
    found = { fielder: idx, i: pts.length - 1, t: Math.max(pts.length * PATH_DT, 0.4 + d[idx] / L.run), p, stretch: 0 };
  }
  if (found.p.air) {
    let chance = L.hands;
    if (found.p.s > 24) chance -= (found.p.s - 24) * 0.03;
    if (found.stretch > 0.85) chance -= 0.2;
    if (fielders[found.fielder].role === 'bowler') chance -= 0.25;
    if (random() < chance) return { ...found, type: 'caught', runs: 0 };
    found.dropped = true;
  }
  return { ...found, type: 'fielded', per, home: found.t + (found.dropped ? 1.4 : 0), runs: clamp(Math.floor((found.t + (found.dropped ? 1.4 : 0)) / per), 0, 3) };
}

export function shotName(vel, height, off, edge) {
  const a = Math.atan2(vel.x * off, -vel.z) * 180 / Math.PI;
  const s = len(vel), up = Math.asin(clamp(vel.y / s, -1, 1)) * 180 / Math.PI, high = up > 18;
  if (edge) return Math.abs(a) > 110 ? 'Edged behind' : 'Off the edge';
  if (s < 12) return 'Defended';
  if (Math.abs(a) <= 15) return high ? 'Lofted straight drive' : 'Straight drive';
  if (a > 0) {
    if (a < 35) return high ? 'Lofted off drive' : 'Off drive';
    if (a < 75) return height > 1 ? 'Back-foot punch' : high ? 'Lofted cover drive' : 'Cover drive';
    if (a < 125) return height > 0.6 ? 'Cut shot' : 'Square drive';
    return high ? 'Upper cut' : 'Late cut';
  }
  if (a > -35) return high ? 'Lofted on drive' : 'On drive';
  if (a > -75) return height > 0.9 ? 'Pull shot' : high ? 'Slog over midwicket' : 'Flick';
  if (a > -125) return height > 1.2 ? 'Hook shot' : height > 0.8 ? 'Pull shot' : 'Sweep';
  return 'Leg glance';
}
