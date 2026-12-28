// Ten-pin physics. Real sizes and weights, in metres, kilograms and seconds.
// The lane runs along -z from the foul line at z = 0. x is to the right, y is up, and the lane surface is y = 0.
import RAPIER from './vendor/rapier.es.js';

const IN = 0.0254;
export const LANE_W = 41.5 * IN, HEAD = 60 * 12 * IN, GUT = 9.25 * IN, TAIL = HEAD + 34.19 * IN, KICK = LANE_W / 2 + GUT; // KICK: the side walls by the pins
export const BALL_R = 4.27 * IN, PIN_H = 15 * IN, PIN_M = 1.55, G = 9.81, OIL = 40 * 12 * IN; // the first 40 feet of the lane are oiled
// Height and width of a regulation pin, in inches.
export const PROFILE = [[0, 2.031], [0.75, 2.828], [2.25, 3.906], [3.375, 4.51], [4.5, 4.766], [5.875, 4.563], [7.25, 3.703], [8.625, 2.472], [9.375, 1.965], [10, 1.797], [10.875, 1.87], [11.75, 2.094], [12.625, 2.406], [13.5, 2.547], [14.2, 2.3], [14.65, 1.75], [14.92, 0.85], [15, 0]].map(([h, d]) => [h * IN, d * IN / 2]);
// Pin 1 is nearest. Each row is numbered from the left.
export const SPOTS = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) SPOTS.push([(i - r / 2) * 12 * IN, -HEAD - r * 10.392 * IN]);

const massOf = () => { // centre of mass and spin inertia of a solid pin of this shape
  let V = 0, Y = 0, I = 0, J = 0; const N = 600; const rad = y => { for (let i = 1; i < PROFILE.length; i++) if (y <= PROFILE[i][0]) { const [a, b] = [PROFILE[i - 1], PROFILE[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return 0; };
  for (let i = 0; i < N; i++) { const y = (i + 0.5) / N * PIN_H, r = rad(y), v = r * r; V += v; Y += v * y; } const c = Y / V;
  for (let i = 0; i < N; i++) { const y = (i + 0.5) / N * PIN_H, r = rad(y), v = r * r / V; I += v * (r * r / 4 + (y - c) ** 2); J += v * r * r / 2; }
  return { c, side: I * PIN_M, spin: J * PIN_M };
};
export const PIN = massOf();
const hull = (a, b) => { const p = []; for (const [y, r] of PROFILE.slice(a, b)) { const n = r < 0.002 ? 1 : 14; for (let i = 0; i < n; i++) p.push(Math.sin(i / n * 6.28319) * r, y, Math.cos(i / n * 6.28319) * r); } return new Float32Array(p); };

let ready = null;
export const init = () => ready ??= RAPIER.init();
const BALLS = 0x0001, PINS = 0x0002, WOOD = 0x0004, SLICK = 0x0008, group = (is, hits) => (is << 16) | hits;
// Oil: how slippery the middle is, how much more the sides grip, how far down it goes (m), and how hard the dry boards bite. hook: how far a ball turns on it next to the house shot.
export const OILS = { house: { name: 'House', mid: 0.035, side: 0.05, to: OIL, dry: 0.2, hook: 1, note: 'What most lanes have. A little help from the sides.' }, sport: { name: 'Sport', mid: 0.04, side: 0, to: OIL + 0.4, dry: 0.2, hook: 1.05, note: 'The same all the way across. Misses stay missed.' }, dry: { name: 'Dry', mid: 0.05, side: 0.05, to: 8.4, dry: 0.21, hook: 1.43, note: 'The ball hooks early, and a lot.' }, long: { name: 'Long oil', mid: 0.03, side: 0.03, to: 14.3, dry: 0.2, hook: 0.76, note: 'It slides for ages, then hooks late.' } };
// The big rack: 24 pins, the usual ten with more behind one another in front of them. Then where the bollards slide to and fro.
export const STEP = 10.392 * IN, BIG = (() => { const out = []; let n = 1; for (let r = 0; r < 8; r++) { const k = r < 4 ? r + 1 : r % 2 ? 4 : 3; for (let i = 0; i < k; i++) out.push([n++, (i - (k - 1) / 2) * 12 * IN, -HEAD + (4 - r) * STEP]); } return out; })();
export const POST_R = 0.06, POSTS = [{ z: -7, reach: 0.38, w: 1.1, p: 0 }, { z: -13.8, reach: 0.4, w: 1.6, p: 2 }, { z: -10.6, reach: 0.4, w: 1.35, p: 4 }];
export const AGAIN = 4.3, NEW = 3.25; // how long the pin machine takes, in seconds
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

export class Lane {
  constructor() {
    const W = this.world = new RAPIER.World({ x: 0, y: -G, z: 0 }); this.events = new RAPIER.EventQueue(true); this.hits = []; this.names = new Map(); this.time = 0; this.pins = []; this.ball = null; this.bumpers = []; this.job = null; this.oil = 'house'; this.worn = 0; this.front = 0; this.rush = 1; this.posts = [];
    const box = (hx, hy, hz, x, y, z, mu, e, g, q) => { const d = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(mu).setRestitution(e).setCollisionGroups(g); if (q) d.setRotation(q); return W.createCollider(d); };
    const all = group(WOOD, BALLS | PINS), L = TAIL + 6, mid = 6 - L / 2;
    // The lane twice over: smooth for the ball, whose grip is worked out by hand from the oil, and ordinary wood for the pins.
    const slick = box(LANE_W / 2, 0.1, L / 2, 0, -0.1, mid, 0, 0.12, group(SLICK, BALLS)); slick.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min); slick.setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min); this.wood = box(LANE_W / 2, 0.1, L / 2, 0, -0.1, mid, 0.3, 0.3, group(WOOD, PINS)); this.slick = slick;
    for (const s of [-1, 1]) {
      box(0.6, 0.1, 3, s * (LANE_W / 2 + 0.6), -0.1, 3, 0.2, 0.1, all); // the approach either side
      box(GUT / 2, 0.05, TAIL / 2, s * (LANE_W / 2 + GUT / 2), -0.115, -TAIL / 2, 0.12, 0.05, all); // gutter
      box(0.05, 0.5, TAIL / 2, s * (KICK + 0.05), 0.3, -TAIL / 2, 0.05, 0.1, all); // keeps a wild ball on its own lane
      box(0.05, 0.6, 1.5, s * (KICK + 0.02), 0.45, -HEAD - 0.75, 0.25, 0.55, all); // kickbacks beside the pins
      const b = box(0.04, 0.1, TAIL / 2 - 0.55, s * (LANE_W / 2 + 0.045), 0.09, -TAIL / 2 + 0.55, 0.05, 0.55, group(WOOD, BALLS)); b.setEnabled(false); this.bumpers.push(b);
    }
    box(1, 0.1, 0.7, 0, -0.38, -TAIL - 0.7, 0.9, 0, all); // pit
    box(1, 0.9, 0.1, 0, 0.5, -TAIL - 1.15, 0.8, 0.02, all); // the heavy curtain at the back
    box(1, 0.1, 1.6, 0, 1.25, -HEAD - 0.6, 0.3, 0.1, all);
    // The bar that sweeps fallen pins away.
    this.sweep = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 1, -HEAD + 0.5)); W.createCollider(RAPIER.ColliderDesc.cuboid(LANE_W / 2 + GUT * 0.8, 0.09, 0.02).setFriction(0.2).setRestitution(0).setCollisionGroups(group(WOOD, PINS | BALLS)), this.sweep);
  }
  // Bollards that slide across the lane. The ball knocks them down, and pays for it.
  setPosts(on) { if ((on | 0) === this.posts.length) { for (const o of this.posts) o.down = 0; return; } for (const p of this.posts) this.world.removeRigidBody(p.body); this.posts = !on ? [] : POSTS.slice(0, on).map(o => { const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(Math.sin(o.p) * o.reach, 0.2, o.z)); this.world.createCollider(RAPIER.ColliderDesc.cylinder(0.2, POST_R).setFriction(0.05).setRestitution(0.15).setCollisionGroups(group(WOOD, BALLS)), body); return { ...o, body, down: 0 }; }); }
  // Would a ball thrown this many seconds from now run into one of them?
  blocked(wait, { x, vx, vz }) { return this.posts.some(o => { const t = o.z / vz; return Math.abs(x + vx * t - Math.sin((this.time + wait + t) * o.w + o.p) * o.reach) < BALL_R + POST_R + 0.03; }); }
  slide(dt) { const b = this.ball?.body.translation(); for (const o of this.posts) { const x = Math.sin(this.time * o.w + o.p) * o.reach, p = o.body.translation(); if (b && !o.down && Math.hypot(b.x - p.x, b.z - p.z) < BALL_R + POST_R + 0.012) { o.down = 0.001; this.hits.push({ J: 3, ball: true, pins: false, post: true, x: p.x, z: p.z }); } if (o.down) o.down += dt; o.body.setNextKinematicTranslation({ x: o.down ? p.x : x, y: 0.2 - 0.62 * smooth((o.down - 0.03) / 0.16), z: o.z }); } }
  setBumpers(on) { this.bumpers.forEach(b => b.setEnabled(!!on)); this.bumpersUp = !!on; }
  clear() { this.told = null; for (const p of this.pins) this.world.removeRigidBody(p.body); this.pins = []; this.names.clear(); }
  // Stand pins up. which: pin numbers 1 to 10, or [number, x, z] for one that has slid off its spot.
  rack(which = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) { this.clear(); for (const w of which) { const [n, x, z] = Array.isArray(w) ? w : [w, ...SPOTS[w - 1]]; this.stand(n, x, z); } }
  stand(n, x, z) {
    const W = this.world, b = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 0.0005, z).setLinearDamping(0.12).setAngularDamping(0.35).setCcdEnabled(true).setAdditionalMassProperties(PIN_M, { x: 0, y: PIN.c, z: 0 }, { x: PIN.side, y: PIN.spin, z: PIN.side }, { x: 0, y: 0, z: 0, w: 1 }));
    for (const [a, e] of [[0, 8], [7, PROFILE.length]]) { const c = W.createCollider(RAPIER.ColliderDesc.convexHull(hull(a, e)).setDensity(0).setFriction(0.28).setRestitution(0.62).setCollisionGroups(group(PINS, WOOD | PINS | BALLS)).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(60), b); this.names.set(c.handle, n); }
    const pin = { n, body: b, x0: x, z0: z, down: false, held: false }; this.pins.push(pin); return pin;
  }
  // Let go of a ball. at, v: where and how fast. roll: spin about the x axis (forwards is negative), side: spin that makes it hook, + to the left. kg: its weight.
  throwBall({ x = 0, y = BALL_R, z = -0.1, vx = 0, vy = 0, vz = -8, roll = null, side = 0, up = 0, kg = 6.35 }) {
    this.dropBall(); const W = this.world, b = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, Math.max(BALL_R + 0.001, y), z).setLinvel(vx, vy, vz).setAngvel({ x: roll ?? vz / BALL_R * 0.35, y: up, z: side }).setCcdEnabled(true).setCanSleep(false));
    const I = 0.4 * kg * BALL_R ** 2 * 0.92, c = W.createCollider(RAPIER.ColliderDesc.ball(BALL_R).setDensity(0).setFriction(0.14).setRestitution(0.6).setCollisionGroups(group(BALLS, WOOD | PINS | SLICK)), b); b.setAdditionalMassProperties(kg, { x: 0, y: 0, z: 0 }, { x: I, y: I, z: I }, { x: 0, y: 0, z: 0, w: 1 }, true); this.names.set(c.handle, 'ball');
    this.ball = { body: b, kg, t: 0, gutter: 0, reached: 0, hit: 0, collider: c }; this.first = 0; return this.ball;
  }
  // Somebody else's throw, on the other headset: nothing is worked out here, the ball and the pins are put where they say (see online.js).
  ghost({ x = 0, y = BALL_R, z = 0, vx = 0, vz = -6, kg = 6.35 }) {
    this.dropBall(); const s = { p: { x, y, z }, q: { x: 0, y: 0, z: 0, w: 1 }, v: { x: vx, y: 0, z: vz } }; this.ball = { ghost: s, body: { translation: () => s.p, rotation: () => s.q, linvel: () => s.v }, kg, t: 0, gutter: 0, reached: 0, hit: 0 };
    for (const p of this.pins) { p.still = true; p.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); } this.told = null; return this.ball;
  }
  tell(up) { this.told = new Set(up); return this.standing(); } // which pins they say are left. Everything stays put until the pin machine comes down
  dropBall() { if (this.ball?.ghost) this.ball = null; if (this.ball) { this.names.delete(this.ball.collider.handle); this.world.removeRigidBody(this.ball.body); this.ball = null; } }
  // Oil makes the front of the lane slippery, more so in the middle. Beyond it the ball bites and the hook begins.
  grip(x, z) { const o = OILS[this.oil] || OILS.house, d = -z - o.to + this.worn + 0.9, edge = smooth((Math.abs(x) - 0.3) / 0.2), k = smooth(d / 1.8); return (o.mid + o.side * edge) * (1 - k) + o.dry * k; }
  step(dt) {
    if (this.posts.length) this.slide(dt); const b = this.ball; if (b?.ghost) { const p = b.ghost.p; b.t += dt; if (!b.gutter && p.y < BALL_R - 0.03 && p.z > -TAIL && Math.abs(p.x) > LANE_W / 2 - 0.02) b.gutter = b.t; if (!b.reached && p.z < -HEAD + 0.25) b.reached = b.t; } else if (b) {
      const p = b.body.translation(), v = b.body.linvel(), w = b.body.angvel(); b.t += dt;
      if (p.y < BALL_R + 0.006 && p.y > BALL_R - 0.02 && Math.abs(p.x) < LANE_W / 2 && p.z > -TAIL) { // sliding and rolling on the lane
        const sx = v.x + w.z * BALL_R, sz = v.z - w.x * BALL_R, s = Math.hypot(sx, sz); // how fast the bottom of the ball skids
        if (s > 1e-4) { const f = this.grip(p.x, p.z) * b.kg * G * Math.min(1, s / 0.06) * dt, fx = -f * sx / s, fz = -f * sz / s; b.body.applyImpulse({ x: fx, y: 0, z: fz }, true); b.body.applyTorqueImpulse({ x: -BALL_R * fz, y: 0, z: BALL_R * fx }, true); }
      }
      if (!b.gutter && p.y < BALL_R - 0.03 && p.z > -TAIL && Math.abs(p.x) > LANE_W / 2 - 0.02) b.gutter = b.t; if (!b.reached && p.z < -HEAD + 0.25) b.reached = b.t;
      if (b.gutter && p.z > -TAIL) { const mid = Math.sign(p.x) * (LANE_W / 2 + GUT / 2); b.body.setLinvel({ x: (mid - p.x) * 6, y: Math.min(v.y, 0), z: v.z }, true); } // the gutter is round: a ball stays in it
      if (b.gutter && p.z > -TAIL && v.z > -2.2) b.body.applyImpulse({ x: 0, y: 0, z: -b.kg * 2 * dt }, true); // gutters slope away
      if (!b.gutter && b.t > 1 && p.z > -TAIL && Math.hypot(v.x, v.z) < 0.9) b.body.applyImpulse({ x: 0, y: 0, z: -b.kg * 0.8 * dt }, true); // never stops half way
    }
    this.world.timestep = dt; this.world.step(this.events); this.time += dt;
    this.events.drainContactForceEvents(e => { const a = this.names.get(e.collider1()), c = this.names.get(e.collider2()), J = e.totalForceMagnitude() * dt; if (J < 0.25) return; const n = typeof a === 'number' ? a : c, pin = this.pins.find(q => q.n === n); const ball = a === 'ball' || c === 'ball'; if (ball && this.ball && !this.ball.hit) this.ball.hit = this.ball.t; const p = pin?.body.translation(); this.hits.push({ J, ball, pins: typeof a === 'number' && typeof c === 'number', x: p?.x || 0, z: p?.z || -HEAD }); });
  }
  // Run real time forward in small equal steps: finer once the ball is near the pins. Nothing is left over, so the ball moves smoothly at any frame rate.
  update(dt) { dt = Math.min(dt, 0.05); const near = this.ball && this.ball.body.translation().z < -HEAD + 1.4 + this.front, n = Math.max(1, Math.ceil(dt * (near ? this.pins.length > 12 ? 150 : 240 : 120) - 0.05)); if (this.job) this.run(dt * this.rush); for (let i = 0; i < n; i++) this.step(dt / n); }
  // The pin machine. 'again' lifts what is standing, sweeps and puts it back. 'new' sweeps everything and sets ten. which: a different set to put down.
  cycle(kind, which) {
    const up = kind === 'again' ? this.standing() : [], keep = new Set(up); this.job = { kind, t: 0, which, up: up.map(p => ({ p, x: p.body.translation().x, z: p.body.translation().z })), set: false, deck: 1 };
    for (const p of this.pins) { p.down = !keep.has(p); if (p.still) { p.still = false; p.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); } } this.told = null; this.dropBall(); return kind === 'again' ? AGAIN : NEW;
  }
  run(dt) {
    const j = this.job, was = j.t, t = j.t += dt, again = j.kind === 'again', at = s => was < s && t >= s, F = -HEAD + 0.42 + this.front, B = -TAIL - 0.12, S = again ? 1.75 : 0.45, k = smooth((t - S) / 0.75) - smooth((t - S - 0.85) / 0.6), end = again ? AGAIN : NEW;
    this.sweep.setNextKinematicTranslation({ x: 0, y: 1 - 0.885 * (smooth(t / 0.35) - smooth((t - end + 0.4) / 0.4)), z: F + (B - F) * k });
    const move = y => { for (const u of j.up) u.p.body.setNextKinematicTranslation({ x: u.x, y, z: u.z }); };
    if (again) {
      j.deck = 1 - smooth((t - 0.45) / 0.45) + smooth((t - 1.05) / 0.6) - smooth((t - 3.05) / 0.6) + smooth((t - 3.85) / 0.4);
      if (at(0.95)) for (const u of j.up) { u.p.held = true; u.p.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); u.p.body.setNextKinematicRotation({ x: 0, y: 0, z: 0, w: 1 }); }
      if (t > 0.95 && !j.set) move(0.0005 + 0.8 * (smooth((t - 1.05) / 0.6) - smooth((t - 3.05) / 0.6)));
      if (at(3)) this.tidy(p => p.held); if (at(3.75)) { j.set = true; const w = j.up.map(u => [u.p.n, u.x, u.z]); this.clear(); for (const q of w) this.stand(...q); }
    } else {
      j.deck = 1 - smooth((t - 1.95) / 0.65) + smooth((t - 2.8) / 0.4); if (at(1.9)) { this.clear(); for (const w of j.which || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) { const [n, sx, sz] = Array.isArray(w) ? w : [w, ...SPOTS[w - 1]], p = this.stand(n, sx, sz); p.held = true; p.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); j.up.push({ p, x: p.x0, z: p.z0 }); p.body.setTranslation({ x: p.x0, y: 0.8, z: p.z0 }, true); } }
      if (t > 1.9 && !j.set) move(0.0005 + 0.8 * (1 - smooth((t - 1.95) / 0.65))); if (at(2.72)) { j.set = true; const w = j.up.map(u => [u.p.n, u.x, u.z]); this.clear(); for (const q of w) this.stand(...q); }
    }
    if (t >= end) this.job = null;
  }
  tidy(keep) { this.pins = this.pins.filter(p => keep(p) || (p.body.collider(0) && this.world.removeRigidBody(p.body), false)); }
  lean(p) { const q = p.body.rotation(); return 1 - 2 * (q.x * q.x + q.z * q.z); } // how upright: 1 is straight up
  isUp(p) { const t = p.body.translation(); return this.lean(p) > 0.94 && t.y > -0.02 && t.y < 0.06 && Math.abs(t.x) < LANE_W / 2 && t.z > -TAIL; }
  standing() { return this.pins.filter(p => this.told ? this.told.has(p.n) : this.isUp(p)); }
  // True once nothing that matters is still moving.
  settled() {
    for (const p of this.pins) { if (p.held || p.body.isSleeping()) continue; const v = p.body.linvel(), w = p.body.angvel(), y = p.body.translation().y, up = this.lean(p) > 0.8; if (y < -0.1) continue; if (up ? Math.hypot(w.x, w.z) > 0.12 || Math.hypot(v.x, v.z) > 0.03 : Math.hypot(v.x, v.y, v.z) > 0.25) return false; } return true;
  }
}
// One throw from start to finish, for tests, the computer's planning and the other lanes. Gives the pins knocked down and, if asked, a recording at 60 a second.
export function rollOut(throwing, { pins, bumpers, record, lane = new Lane() } = {}) {
  lane.setBumpers(bumpers); lane.rack(pins); for (let i = 0; i < 24; i++) lane.step(1 / 120); const before = lane.pins.length, tape = []; lane.throwBall(throwing); let quiet = 0, t = 0;
  while (t < 14) { lane.update(1 / 60); t += 1 / 60; if (record) tape.push(frame(lane)); const b = lane.ball, past = b.body.translation().z < -TAIL || b.gutter && b.body.translation().z < -HEAD - 0.6; if (past) { quiet += 1 / 60; if (quiet > 1.1 && lane.settled() || quiet > 5) break; } }
  const up = lane.standing(), out = { down: before - up.length, left: up.map(p => p.n), t, gutter: !!lane.ball.gutter, hits: lane.hits.splice(0), tape }; lane.dropBall(); return out;
}
export function frame(lane) { // positions and turns of the ball and every pin, as plain numbers
  const f = [], put = b => { const p = b.translation(), q = b.rotation(); f.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w); }; if (lane.ball) put(lane.ball.body); else f.push(0, -5, 0, 0, 0, 0, 1); for (const p of lane.pins) put(p.body); return Float32Array.from(f);
}
