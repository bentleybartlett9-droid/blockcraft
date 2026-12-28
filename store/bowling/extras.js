// Lines drawn on the lane, and the slow-motion replay for the second TV.
import * as THREE from 'three';
export class Ribbon { // a soft glowing line along the lane
  constructor(scene, n = 72, width = 0.05) {
    this.n = n; this.w = width; this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 6); this.c = new Float32Array(n * 8); this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); this.g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); const I = []; for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); this.g.setIndex(I);
    this.m = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6 })); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; scene.add(this.m); this.col = new THREE.Color();
  }
  // P: [[x, z], ...] from near to far. dash: broken into pieces that long, metres. shift: how far the pieces have moved
  set(P, { color = '#ffe08a', alpha = 0.8, dash = 0, shift = 0, width = this.w } = {}) {
    if (P.length < 2) { this.m.visible = false; return; } this.col.set(color); const N = this.n; for (let i = 0; i < N; i++) { const f = i / (N - 1) * (P.length - 1), a = Math.min(P.length - 2, Math.floor(f)), k = f - a, x = P[a][0] + (P[a + 1][0] - P[a][0]) * k, z = P[a][1] + (P[a + 1][1] - P[a][1]) * k, on = dash ? (((-z - shift) % dash) + dash) % dash < dash * 0.55 ? 1 : 0.06 : 1, A = alpha * on * Math.min(1, i / 6, (N - 1 - i) / 5 + 0.15), w = width / 2 * (1 + -z * 0.03); // a little wider far away, so it still shows
      this.p.set([x - w, 0.0045, z, x + w, 0.0045, z], i * 6); this.c.set([this.col.r, this.col.g, this.col.b, A, this.col.r, this.col.g, this.col.b, A], i * 8); } this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; this.m.visible = true; this.m.material.opacity = 1;
  }
  hide() { this.m.visible = false; }
}
const STRIDE = 7 * 25;
export class Replay { // the last ball again, slowly
  constructor(max = 260) { this.max = max; this.d = new Float32Array(max * STRIDE); this.t = new Float32Array(max); this.clear(); this.M = new THREE.Matrix4(); this.P = new THREE.Vector3(); this.Q = new THREE.Quaternion(); this.P2 = new THREE.Vector3(); this.Q2 = new THREE.Quaternion(); this.ONE = new THREE.Vector3(1, 1, 1); }
  clear() { this.n = 0; this.on = false; this.hit = 0; }
  snap(time, lane) { if (this.n >= this.max) return; const o = this.n * STRIDE, put = (i, b) => { const p = b.translation(), q = b.rotation(); this.d.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], o + i * 7); }; if (lane.ball) put(0, lane.ball.body); lane.pins.slice(0, 24).forEach((p, i) => put(i + 1, p.body)); this.pins = Math.min(24, lane.pins.length); this.t[this.n++] = time; }
  start(speed = 0.35, wait = 0.5) { if (this.n < 20) return; this.speed = speed; this.at = this.t[0] - wait * speed; this.on = true; }
  tick(dt) { if (this.on && (this.at += dt * this.speed) > this.t[this.n - 1]) this.on = false; }
  // Put the recorded pins and ball in place for one picture, then give everything back.
  show(A, ball, draw) {
    let i = 0; while (i < this.n - 2 && this.t[i + 1] < this.at) i++; const k = Math.min(1, Math.max(0, (this.at - this.t[i]) / Math.max(1e-4, this.t[i + 1] - this.t[i]))), read = (j, m) => { const a = i * STRIDE + j * 7, b = a + STRIDE; this.P.fromArray(this.d, a).lerp(this.P2.fromArray(this.d, b), k); this.Q.fromArray(this.d, a + 3).slerp(this.Q2.fromArray(this.d, b + 3), k); return m.compose(this.P, this.Q, this.ONE); };
    const was = A.pins.instanceMatrix.array.slice(), count = A.pins.count, P0 = ball?.position.clone(), Q0 = ball?.quaternion.clone(), v0 = ball?.visible, sw = A.sweep.visible, dk = A.deck.visible, d2 = A.deck2.visible, flip = ball?.userData.flipBox.visible; for (let j = 0; j < this.pins; j++) A.pins.setMatrixAt(j, read(j + 1, this.M)); A.pins.count = this.pins; A.pins.instanceMatrix.needsUpdate = true; A.sweep.visible = A.deck.visible = A.deck2.visible = false; if (ball) { read(0, this.M); ball.position.copy(this.P); ball.quaternion.copy(this.Q); ball.visible = true; ball.userData.flipBox.visible = false; }
    draw(); A.pins.instanceMatrix.array.set(was); A.pins.count = count; A.pins.instanceMatrix.needsUpdate = true; A.sweep.visible = sw; A.deck.visible = dk; A.deck2.visible = d2; if (ball) { ball.position.copy(P0); ball.quaternion.copy(Q0); ball.visible = v0; ball.userData.flipBox.visible = flip; }
  }
}
