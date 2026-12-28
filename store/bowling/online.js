// Bowling against somebody on another headset. Pins never fall the same way twice, so only the one who throws works it out.
// Their ball and pins are filmed 25 times a second and sent over, and the other headset plays the film on its own lane.
import * as THREE from 'three';
import { BALL_R, HEAD } from './physics.js';
import { num, round } from '../sports/online.js';
const RATE = 1 / 25, HOLD = 0.2, v = new THREE.Vector3(), q = new THREE.Quaternion(), qb = new THREE.Quaternion();
const nums = (a, n, m = 60) => Array.isArray(a) && a.length === n && a.every(x => Number.isFinite(x) && Math.abs(x) <= m), list = (a, n, max) => (Array.isArray(a) ? a.slice(0, max) : []).filter(x => nums(x, n));
const put = b => { const p = b.translation(), r = b.rotation(); return [p.x, p.y, p.z, r.x, r.y, r.z, r.w].map(round); }, set3 = p => { const t = p.body.translation(); return [p.n, round(t.x), round(t.z)]; };

// The one who throws: film it. A frame is [seconds, ball, pins that have moved, knocks, has the ball hit].
export function reel(lane, L, b, xr, send) {
  let t = 0, next = 0, box = [], hits = []; const was = new Map(); const still = (a, c) => a && c.every((x, i) => Math.abs(x - a[i]) < 0.002);
  send({ k: 'throw', b, x: xr ? 1 : 0, L: [L.x, L.y ?? BALL_R, L.z, L.vx, L.vz].map(round), pins: lane.pins.map(set3) }); for (const p of lane.pins) was.set(p.n, put(p.body));
  const shot = () => { if (!lane.ball) return; const moved = []; for (const p of lane.pins) { const c = put(p.body); if (!still(was.get(p.n), c)) { was.set(p.n, c); moved.push([p.n, ...c]); } } box.push([round(t), put(lane.ball.body), moved, hits.splice(0), lane.ball.hit ? 1 : 0]); }, post = () => { if (box.length) send({ k: 'tape', f: box.splice(0) }); };
  return { hit(h) { if (hits.length < 6) hits.push([round(h.J), round(h.x), round(h.z)]); }, film(dt, l) { if (!l.ball) return; t += dt; if (t < next) return; next = Math.max(next + RATE, t - RATE); shot(); if (box.length > 1) post(); }, end(up, gutter) { shot(); post(); send({ k: 'done', up: up.map(p => p.n), gutter: gutter ? 1 : 0 }); } };
}

// The one who watches.
export class Tape {
  constructor(m) { if (!nums(m.L, 5)) throw Error('Bad throw'); const [x, y, z, vx, vz] = m.L; this.b = num(m.b | 0, 0, 5); this.xr = !!m.x; this.L = { x, y, z, vx, vz }; this.pins = list(m.pins, 3, 24); this.f = []; this.t = 0; this.i = 0; this.over = false; this.end = null; this.now = new Map(); }
  add(m) { for (const f of Array.isArray(m.f) ? m.f.slice(0, 40) : []) { if (!Number.isFinite(f?.[0]) || !nums(f[1], 7) || this.f.length > 900) continue; const pins = new Map(this.f.at(-1)?.pins); for (const p of list(f[2], 8, 24)) pins.set(p[0], p.slice(1)); this.f.push({ t: f[0], ball: f[1], pins, hits: list(f[3], 3, 6), hit: !!f[4] }); } }
  stop(m) { this.end = { up: (Array.isArray(m.up) ? m.up : []).filter(n => this.pins.some(p => p[0] === n)), gutter: !!m.gutter }; }
  // Move everything on. It runs a touch slow at first, to fall a fifth of a second behind: then there is always a next frame to move towards.
  play(dt, lane) {
    const b = lane.ball, s = b.ghost, F = this.f, last = F.at(-1); if (!last) { if (this.end) this.over = true; else if (b.t < 0.25) { s.p.x += s.v.x * dt; s.p.z += s.v.z * dt; } return; }
    this.t += dt * (this.end || last.t - this.t > HOLD ? 1 : 0.9); const cap = last.t + (this.end || last.hit ? 0 : 0.2); this.t = Math.min(this.t, cap); while (this.i < F.length - 1 && F[this.i + 1].t <= this.t) { const f = F[++this.i]; for (const [J, x, z] of f.hits) lane.hits.push({ J, ball: false, pins: true, x, z }); }
    const a = F[this.i], c = F[this.i + 1], w = c ? c.ball : a.ball, k = c ? Math.min(1, Math.max(0, (this.t - a.t) / Math.max(0.001, c.t - a.t))) : 0; if (a.hit && !b.hit) b.hit = b.t || 0.01;
    const e = c ? [a, c] : this.i ? [F[this.i - 1], a] : null; if (e) { const h = Math.max(0.01, e[1].t - e[0].t); s.v = { x: (e[1].ball[0] - e[0].ball[0]) / h, y: (e[1].ball[1] - e[0].ball[1]) / h, z: (e[1].ball[2] - e[0].ball[2]) / h }; }
    const on = c ? 0 : Math.max(0, this.t - a.t), mix = i => a.ball[i] + (w[i] - a.ball[i]) * k; s.p = { x: mix(0) + s.v.x * on, y: mix(1), z: mix(2) + (a.ball[2] > -HEAD + 0.4 ? s.v.z * on : 0) }; q.fromArray(a.ball, 3).slerp(qb.fromArray(w, 3), k).normalize(); s.q = { x: q.x, y: q.y, z: q.z, w: q.w };
    for (const p of lane.pins) { const o = a.pins.get(p.n), n = (c || a).pins.get(p.n); if (!n) continue; const from = o || this.home(p); v.fromArray(from).lerp(new THREE.Vector3().fromArray(n), k); q.fromArray(from, 3).slerp(qb.fromArray(n, 3), k).normalize(); p.body.setTranslation(v, true); p.body.setRotation(q, true); }
    if (this.end && this.t >= last.t - 0.001) this.over = true;
  }
  home(p) { let h = this.now.get(p.n); if (!h) this.now.set(p.n, h = put(p.body)); return h; } // where a pin stood before it was touched
}

// How somebody is standing. x: in a headset. h: head, y: which way it faces, a: hand, s: which hand, b: which ball, p: the ball while it is in the hand
export function lookAt({ xr, camera, hand, held, b }) {
  if (!xr) return { x: 0, b }; camera.updateWorldMatrix(true, false); const h = v.setFromMatrixPosition(camera.matrixWorld).toArray().map(round); camera.getWorldDirection(v); const y = round(Math.atan2(v.x, v.z)); let a = null; if (hand?.src && hand.grip.visible) { hand.grip.updateWorldMatrix(true, false); a = v.setFromMatrixPosition(hand.grip.matrixWorld).toArray().map(round); }
  return { x: 1, h, y, a, s: hand?.src?.handedness === 'left' ? 'L' : 'R', b, p: held ? held.position.toArray().map(round) : null };
}
lookAt.read = m => !m ? null : !m.x ? { x: 0, b: m.b } : !nums(m.h, 3, 20) || !Number.isFinite(m.y) ? null : { x: 1, h: m.h, y: m.y, a: nums(m.a, 3, 20) ? m.a : null, s: m.s === 'L' ? 'L' : 'R', p: nums(m.p, 3, 30) ? m.p : null };
