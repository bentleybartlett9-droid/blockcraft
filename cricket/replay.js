// Slow-motion replays: the last ball is written down as it happens, then shown again as television would.
// On a flat screen you see it through the television cameras. In a headset your view is left alone, and it plays on a big screen in front of you.
import * as THREE from 'three';
import { Player } from './players.js';
import { Trail } from './trail.js';

const HZ = 1 / 30, SLOWS = 460, QUICKS = 1500, Q0 = 19, STUMP = 7; // people are noted 30 times a second, the ball and the bat every frame
const clamp = (n, a, b) => Math.min(b, Math.max(a, n)), Y = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), one = new THREE.Vector3();

// Your own body, which you never see while you play: a batter standing where your head was, with both hands really on your bat. Friends online are drawn the same way.
export class Body {
  constructor(squad, kit, kind = 'batter') {
    const p = this.p = new Player(squad, 3, { kind, role: 'you', x: 0, z: 0, kit }), stance = /bat/.test(kind) ? 'stance' : 'idle'; p.show(false); p.rest = stance; p.setMode(stance); p.settle();
    this.b = {}; p.root.traverse(n => { const k = /^Bip01_(.+)$/.exec(n.name.replace(/ /g, '_')); if (k) this.b[k[1]] = n; }); if (!/bat/.test(kind)) { p.root.updateMatrixWorld(true); this.rest = {}; for (const k in this.b) this.rest[k] = this.b[k].quaternion.clone(); return; }
    // How the hands sit on the bat this model came with, so they can hold yours the same way.
    const bat = p.meshes.find(m => m.userData.slot === 'Bat'); p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); p.now.time = 0; p.mixer.update(0); p.root.updateMatrixWorld(true); const inv = bat.matrixWorld.clone().invert(); // the same origin as our bats: where your hand goes
    this.holds = { L: inv.clone().multiply(this.b.L_Hand.matrixWorld), R: inv.clone().multiply(this.b.R_Hand.matrixWorld) }; bat.visible = false;
    this.rest = {}; for (const k in this.b) this.rest[k] = this.b[k].quaternion.clone(); this.at = {}; for (const k of ['L_Hand', 'R_Hand', 'Spine2', 'Head']) this.at[k] = new THREE.Vector3().setFromMatrixPosition(this.b[k].matrixWorld);
    this.scale = p.root.scale.y;
  }
  model(n, out) { out.identity(); for (; n && n !== this.p.root; n = n.parent) out.premultiply(n.quaternion); return out; } // how a bone is turned, seen from the body
  spot(n, out) { n.updateWorldMatrix(true, false); return out.setFromMatrixPosition(M2.multiplyMatrices(this.inv, n.matrixWorld)); }
  keep(n) { const p = this.p, seen = this.seen ??= new Set(); if (seen.has(n)) return; seen.add(n); if (p?.held && !Object.values(p.joints || {}).some(j => j.b === n)) p.held.push({ b: n, raw: n.quaternion.clone() }); }
  turn(n, r) { this.keep(n); this.model(n.parent, qc); n.quaternion.premultiply(qc).premultiply(r).premultiply(qc.invert()); } // r: a turn as the body sees it
  arm(s, to, tq) { // shoulder and elbow bend so that the hand arrives
    const U = this.b[s + '_UpperArm'], F = this.b[s + '_Forearm'], H = this.b[s + '_Hand'], a = this.spot(U, new THREE.Vector3()), e = this.spot(F, new THREE.Vector3()), w = this.spot(H, new THREE.Vector3()), l1 = e.distanceTo(a), l2 = w.distanceTo(e), dir = to.clone().sub(a), d = clamp(dir.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004); dir.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), pole = e.clone().sub(a).normalize().multiplyScalar(0.5).add(C.set(s === 'L' ? 0.25 : -0.45, -0.8, 0)); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const elbow = a.clone().addScaledVector(dir, x).addScaledVector(pole, h), hand = a.clone().addScaledVector(dir, d);
    this.turn(U, qa.setFromUnitVectors(A.copy(e).sub(a).normalize(), B.copy(elbow).sub(a).normalize())); const e2 = this.spot(F, new THREE.Vector3()), w2 = this.spot(H, new THREE.Vector3());
    this.turn(F, qa.setFromUnitVectors(A.copy(w2).sub(e2).normalize(), B.copy(hand).sub(e2).normalize())); if (tq) { this.keep(H); this.model(F, qc); H.quaternion.copy(qc.invert().multiply(tq)); }
  }
  reachFor(head, hand, yaw) { // a bowler: only where the head and the ball in the hand are is known
    const R = this.p.root; for (const k in this.rest) this.b[k].quaternion.copy(this.rest[k]); R.rotation.set(0, yaw, 0); R.position.set(head.x, 0, head.z); R.updateMatrixWorld(true); this.inv = (this.inv || new THREE.Matrix4()).copy(R.matrixWorld).invert(); this.arm('R', hand.clone().applyMatrix4(this.inv), null); R.updateMatrixWorld(true);
  }
  pose(head, bat, left, ball, back = 1) { // back: -1 at the bowler's end, looking the other way. // head: where yours was. bat: the bat, already in place
    const p = this.p, R = p.root; if (left !== this.left) { this.left = left; p.mirror(left); } for (const k in this.rest) this.b[k].quaternion.copy(this.rest[k]);
    R.rotation.set(0, back > 0 ? Math.PI : 0, 0); const side = left ? -1 : 1, hx = this.at.Head.x * side * back, hz = this.at.Head.z * back; R.position.set(head.x + hx, 0, head.z + hz); R.updateMatrixWorld(true); bat.updateMatrixWorld(true);
    const flip = M.makeScale(side, 1, 1), grab = () => { this.inv = (this.inv || new THREE.Matrix4()).copy(R.matrixWorld).invert(); return new THREE.Matrix4().multiplyMatrices(this.inv, bat.matrixWorld).multiply(flip); };
    let F = grab(); const aim = () => [new THREE.Matrix4().multiplyMatrices(F, this.holds.L), new THREE.Matrix4().multiplyMatrices(F, this.holds.R)], mid = ([l, r]) => N.setFromMatrixPosition(l).add(B.setFromMatrixPosition(r)).multiplyScalar(0.5);
    // Step towards a bat that is out of reach, and turn the chest to face it.
    const m = mid(aim()), c = this.at.Spine2, dx = m.x - c.x, dz = m.z - c.z, flat = Math.hypot(dx, dz), reach = Math.sqrt(Math.max(0.02, 0.27 - Math.min(0.25, (m.y - c.y) ** 2 * 0.8)));
    if (flat > reach) { const k = Math.min(0.9, flat - reach) / flat; R.position.x -= dx * k * side * back; R.position.z -= dz * k * back; R.updateMatrixWorld(true); F = grab(); }
    const m2 = mid(aim()), h0 = B.copy(this.at.L_Hand).add(this.at.R_Hand).multiplyScalar(0.5).sub(c), a0 = Math.atan2(h0.x, h0.z), a1 = Math.atan2(m2.x - c.x, m2.z - c.z); let t = (a1 - a0) % (Math.PI * 2); if (t > Math.PI) t -= Math.PI * 2; if (t < -Math.PI) t += Math.PI * 2; if (Math.hypot(m2.x - c.x, m2.z - c.z) < 0.12) t = 0;
    t = clamp(t * 0.8, -1.7, 1.7); this.twist = t; for (const k of ['Spine', 'Spine1', 'Spine2']) this.turn(this.b[k], qb.setFromAxisAngle(Y, t / 3)); let look = 0; if (ball) { A.copy(ball).applyMatrix4(this.inv); if (A.z > -2) look = clamp(Math.atan2(A.x, Math.max(0.4, A.z)), -0.9, 0.9); } for (const k of ['Neck', 'Head']) this.turn(this.b[k], qb.setFromAxisAngle(Y, (look - t) / 2));
    R.updateMatrixWorld(true); const [l, r] = aim(); for (const [s, T] of [['L', l], ['R', r]]) { const to = new THREE.Vector3(), tq = new THREE.Quaternion(); T.decompose(to, tq, one); this.arm(s, to, tq); } R.updateMatrixWorld(true);
  }
}

// o: { scene, renderer, squad, players, world, ball, bat, kit, tex, sound() }
export function buildReplay({ scene, renderer, squad, players, world, ball, bat, kit, tex, sound }) {
  const bones = players.map(p => { const l = []; p.root.traverse(n => { if (n.isBone && !/Finger/.test(n.name)) l.push(n); }); return l; }), size = bones.reduce((s, l) => s + l.length * 4 + 12, 0), stumps = world.stumps[0], FAST = Q0 + stumps.parts.length * STUMP;
  const slow = new Float32Array(SLOWS * size), slowT = new Float32Array(SLOWS), quick = new Float32Array(QUICKS * FAST), quickT = new Float32Array(QUICKS);
  let you = null, nS = 0, nQ = 0, t = 0, rolling = false, on = false, marks = {}, line = [], seg = 0, at = 0, rate = 1, info = null, left = false, heard = false, said = '';
  const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 420), look = new THREE.Vector3(), self = new Body(squad, kit), base = new THREE.Vector3(), pq = new THREE.Vector3();
  const bodies = {}; you = self;
  // The words across the bottom of the picture, and the big screen for a headset.
  const tagTex = tex(1280, 128, () => {}), tag = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1), new THREE.MeshBasicMaterial({ map: tagTex, transparent: true, depthTest: false, toneMapped: false })); tag.renderOrder = 20; tag.visible = false; tag.frustumCulled = false; scene.add(tag);
  const tail = new Trail(scene, { width: 0.04 }), came = new Trail(scene, { width: 0.032, near: 0x6ea0ff, far: 0x2f6bff }), lines = Array.from({ length: 700 }, () => new THREE.Vector3()); // where the ball went, and in blue how it got to the bat
  function tracer() {
    const r = marks.release ?? 0, h = marks.hit ?? 9e9, far = cam.position.distanceTo(ball.position), k = Math.tan(cam.fov * Math.PI / 360) * 2; ball.scale.setScalar(Math.max(1, far * k * 0.0075 / 0.036));
    const part = (T, a, b, from) => { const l = []; if (!ball.visible || b - a < 0.01) { T.mesh.visible = false; return from; } let i = frameAt(quickT, nQ, a)[1], e = frameAt(quickT, nQ, b)[0]; const step = Math.max(1, Math.ceil((e - i + 1) / 330)); l.push(ballAt(a, lines[from++])); for (; i <= e; i += step) if (quickT[i] > a) l.push(lines[from++].set(get(i, 0), get(i, 1), get(i, 2))); l.push(ballAt(b, lines[from++])); T.u.thin.value = k * 0.0036; T.draw(l, null, 0.95); return from; };
    part(tail, h, at, part(came, r, Math.min(at, h), 0));
  }
  let rt = null; const screen = new THREE.Group(); screen.visible = false; scene.add(screen); const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4 * 9 / 16), new THREE.ShaderMaterial({ uniforms: { map: { value: null }, dark: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;uniform float dark;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;gl_FragColor=vec4(mix(c,pow(c,vec3(.4545)),dark),1.);}' })); { const f = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 3.4 * 9 / 16 + 0.12), new THREE.MeshBasicMaterial({ color: 0x0b1536, toneMapped: false })); f.position.z = -0.012; screen.add(f, glass); }
  function words(big, small, skip) {
    const { g } = tagTex.userData, F = 'system-ui,"Segoe UI",sans-serif'; g.clearRect(0, 0, 1280, 128); g.fillStyle = 'rgba(8,14,44,.88)'; g.beginPath(); g.roundRect(0, 14, 1280, 100, 16); g.fill(); g.fillStyle = '#e0303e'; g.beginPath(); g.roundRect(0, 14, 250, 100, 16); g.fill(); g.textBaseline = 'middle';
    const w = (s, x, size, c, a, m, k = 800) => { g.font = `${k} ${size}px ${F}`; g.fillStyle = c; g.textAlign = a; g.fillText(s, x, 66, m); }; w('REPLAY', 125, 46, '#fff', 'center', 220, 900); w(big, 276, 46, '#ffc93c', 'left', 260, 900); g.font = `900 46px ${F}`; const x = 276 + Math.min(260, g.measureText(big).width) + 24; w(small, x, 34, '#fff', 'left', 990 - x, 600); w(skip, 1256, 28, '#9fb0e2', 'right', 250, 600); tagTex.needsUpdate = true;
  }
  const frameAt = (T, n, s) => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= s) a = m; else b = m; } return [a, b, b > a ? clamp((s - T[a]) / (T[b] - T[a] || 1), 0, 1) : 0]; };
  const get = (o, i) => quick[o * FAST + i];
  function ballAt(s, out) { const [a, b, k] = frameAt(quickT, nQ, s); return out.set(get(a, 0) + (get(b, 0) - get(a, 0)) * k, get(a, 1) + (get(b, 1) - get(a, 1)) * k, get(a, 2) + (get(b, 2) - get(a, 2)) * k); }
  function noteQuick(p, T = t) {
    if (nQ >= QUICKS) return; const o = nQ * FAST, h = R.head(); quickT[nQ++] = T; const q = quick; q[o] = p.x; q[o + 1] = p.y; q[o + 2] = p.z; q[o + 3] = ball.visible ? 1 : 0; const b = R.bat(); b.p.toArray(q, o + 4); b.q.toArray(q, o + 7); q[o + 11] = b.on ? 1 : 0; q[o + 12] = h.x; q[o + 13] = h.y; q[o + 14] = h.z; q[o + 15] = stumps.down ? 1 : 0;
    stumps.parts.forEach((s, i) => { const k = o + Q0 + i * STUMP; s.position.toArray(q, k); s.quaternion.toArray(q, k + 3); });
  }
  function noteSlow() {
    if (nS >= SLOWS) return; let o = nS * size; slowT[nS++] = t;
    players.forEach((p, i) => { const r = p.root; r.position.toArray(slow, o); r.quaternion.toArray(slow, o + 3); slow[o + 7] = p.hidden ? 0 : 1; slow[o + 8] = r.scale.x; bones[i][0].position.toArray(slow, o + 9); o += 12; for (const b of bones[i]) { b.quaternion.toArray(slow, o); o += 4; } });
  }
  function showPeople(s) {
    const [a, b, k] = frameAt(slowT, nS, s); let i = a * size, j = b * size;
    players.forEach((p, n) => { const r = p.root; r.position.fromArray(slow, i).lerp(A.fromArray(slow, j), k); r.quaternion.fromArray(slow, i + 3).slerp(qa.fromArray(slow, j + 3), k); r.visible = !!slow[i + 7]; r.scale.x = slow[i + 8]; squad.blobs.setMatrixAt(n, M.makeTranslation(r.position.x, r.visible ? 0.022 : -5, r.position.z)); bones[n][0].position.fromArray(slow, i + 9).lerp(A.fromArray(slow, j + 9), k); i += 12; j += 12; for (const q of bones[n]) { q.quaternion.fromArray(slow, i).slerp(qa.fromArray(slow, j), k); i += 4; j += 4; } });
    squad.blobs.count = players.length; squad.blobs.instanceMatrix.needsUpdate = true;
  }
  function showThings(s) {
    ballAt(s, ball.position); const [a, b, k] = frameAt(quickT, nQ, s); ball.visible = !!get(a, 3); stumps.glow(!!get(a, 15));
    stumps.parts.forEach((p, i) => { const x = a * FAST + Q0 + i * STUMP, y = b * FAST + Q0 + i * STUMP; p.position.fromArray(quick, x).lerp(A.fromArray(quick, y), k); p.quaternion.fromArray(quick, x + 3).slerp(qa.fromArray(quick, y + 3), k); });
  }
  // ---- the director: which camera, from when to when, and how slow ----
  function plan() {
    const { release: r = 0, hit: h, down: w, end: e } = marks, k = info.kind, S = left ? -1 : 1, first = info.bowling ? ['side', 'low'] : ['arm', 'side', 'low'], pick = l => l[Math.floor(Math.random() * l.length)]; let a = pick(first); if (a === said) a = pick(first.filter(x => x !== a)); said = a; line = [];
    if (h === undefined) { const m = w ?? e - 0.6; line.push({ cam: a, from: Math.max(0, r - 0.5), to: Math.min(e, m + 0.9), slow: [m - 0.22, m + 0.35] }, { cam: 'back', from: Math.max(0, m - 0.4), to: Math.min(e, m + 0.85), slow: [m - 0.3, m + 0.75] }); }
    else {
      const cut = Math.min(e, h + (k === 'out' && e - h < 1.2 ? 9 : 0.4)); line.push({ cam: a, from: Math.max(0, r - 0.5), to: cut, slow: [h - 0.24, h + 0.16] });
      if (cut < e) { ballAt(marks.done ?? e, pq); if (k === 'out' && marks.done - cut > 1.6) line.push({ cam: 'follow', from: cut - 0.1, to: marks.done - 0.9, slow: null }, { cam: 'man', from: marks.done - 0.9, to: e, slow: [marks.done - 0.35, marks.done + 0.3] }); else line.push({ cam: k === 'out' ? 'man' : Math.random() < 0.4 ? 'rope' : 'follow', from: cut - 0.1, to: e, slow: k === 'out' ? [marks.done - 0.35, marks.done + 0.3] : null }); }
    }
    line.forEach(l => { l.S = S; });
  }
  function aimCam(l, s, dt, cut) {
    const S = l.S, b = ball.position; let fov = 40; const to = A;
    if (l.cam === 'arm') { cam.position.set(S * 0.9, 8.4, -52); to.set(0, 1.2, -4.2); fov = 11; }
    else if (l.cam === 'side') { cam.position.set(S * 6.6, 1.35, -3.4); to.set(0, 0.95, -1.15); fov = 38; }
    else if (l.cam === 'low') { cam.position.set(-S * 1.7, 0.42, -6.2); to.set(-S * 0.2, 0.9, -0.8); fov = 31; }
    else if (l.cam === 'back') { cam.position.set(-S * 2.1, 0.5, 2.1); to.set(-S * 0.1, 0.62, -0.7); fov = 44; }
    else {
      ballAt(marks.hit ?? 0, base); const end = ballAt(l.cam === 'man' ? marks.done : Math.min(marks.done ?? marks.end, marks.end), C); N.set(end.x - base.x, 0, end.z - base.z); const far = N.length() || 1; N.divideScalar(far);
      if (l.cam === 'follow') cam.position.set(base.x - N.x * 24 - N.z * 5, 12, base.z - N.z * 24 + N.x * 5); else if (l.cam === 'rope') cam.position.set(end.x - N.x * 9 + N.z * 13, 2.6, end.z - N.z * 9 - N.x * 13); else cam.position.set(end.x - N.x * 5.4 + N.z * 3.6, 1.9, end.z - N.z * 5.4 - N.x * 3.6);
      to.copy(b); if (l.cam === 'man') { to.set((b.x + end.x) / 2, clamp(b.y * 0.6, 0.9, 6), (b.z + end.z) / 2); fov = 46; } else fov = clamp(2 * Math.atan(7 / cam.position.distanceTo(b)) * 180 / Math.PI, l.cam === 'rope' ? 30 : 22, 50); to.y = Math.max(to.y * (l.cam === 'man' ? 1 : 0.6), 0.5);
    }
    look.lerp(to, cut ? 1 : 1 - Math.exp(-dt * 12)); cam.fov += (fov - cam.fov) * (cut ? 1 : 1 - Math.exp(-dt * 6)); cam.updateProjectionMatrix(); cam.lookAt(look); cam.updateMatrixWorld(true);
  }
  function badge() { const h = 2 * Math.tan(cam.fov * Math.PI / 360), w = h * cam.aspect, k = Math.min(w * 0.94, 1.25 * h); tag.scale.set(k, k, 1); tag.quaternion.copy(cam.quaternion); tag.position.set(0, -h / 2 + k * 0.075, -1).applyQuaternion(cam.quaternion).add(cam.position); }
  function hold(b) { // your bat and body as they were
    const [a, c, k] = frameAt(quickT, nQ, at), o = a * FAST, p = c * FAST; bat.position.fromArray(quick, o + 4).lerp(A.fromArray(quick, p + 4), k); bat.quaternion.fromArray(quick, o + 7).slerp(qa.fromArray(quick, p + 7), k); const v = !!quick[o + 11]; bat.visible = v; bat.userData.gloves.visible = false; you.p.show(v && !!b); if (v) you.pose(pq.fromArray(quick, o + 12).lerp(A.fromArray(quick, p + 12), k), bat, left, ball.position);
  }
  // The picture is made exactly as the headset's own view is, as in sports/tv.js. Any other way, every surface in the ground has to be set up again, all at once, the first time a replay comes on: enough to lock up a headset.
  // plain: this headset cannot do that, so the old way it is.
  const film = plain => {
    if (rt) return; rt = plain ? new THREE.WebGLRenderTarget(1152, 648) : new THREE.WebGLRenderTarget(1152, 648, { colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', samples: 2 }); if (!plain) rt.isXRRenderTarget = true;
    glass.material.uniforms.map.value = rt.texture; glass.material.uniforms.dark.value = plain ? 1 : 0;
  };
  const R = {
    head: null, bat: null, get on() { return on; }, get rolling() { return rolling; }, cam, get you() { return you; }, marks: () => marks, get line() { return line; }, get at() { return at; }, set at(v) { at = v; }, screen,
    begin() { nS = nQ = 0; t = 0; marks = {}; rolling = true; },
    drop() { rolling = false; nQ = nS = 0; marks = {}; },
    mark(k, p) { if (!rolling) return; marks[k] = t; if (p) noteQuick(p); },
    note(dt) { if (!rolling) return; t += dt; noteQuick(ball.position); if (!nS || t - slowT[nS - 1] >= HZ - 0.002) noteSlow(); if ((marks.end !== undefined && t >= marks.end) || nQ >= QUICKS || nS >= SLOWS) { marks.end = Math.min(marks.end ?? t, t); rolling = false; } },
    until(s) { marks.done = t; marks.end = t + s; }, // the ball is over: keep going a little longer
    get ready() { return !on && nQ > 20 && marks.end !== undefined && marks.done !== undefined; },
    // o: { kind: 'six' | 'four' | 'out', big, small, left, bowling, xr, eye, yaw }
    start(o) {
      info = o; left = !!o.left; rolling = false; marks.end = Math.min(marks.end, t); plan(); on = true; seg = 0; at = line[0].from; rate = 1; heard = at > (marks.hit ?? 9e9); you.p.kit(o.kit || kit); words(o.big, o.small, o.xr ? 'Trigger to skip' : 'Click to skip');
      if (o.xr) { film(o.plain); cam.aspect = 16 / 9; screen.position.set(o.eye.x - Math.sin(o.yaw) * 3.1, 1.62, o.eye.z - Math.cos(o.yaw) * 3.1); screen.rotation.y = o.yaw; screen.visible = true; }
      showPeople(at); showThings(at); aimCam(line[0], at, 0, true);
    },
    step(dt) { // false once it has been shown
      const l = line[seg], s = l.slow, want = s && at > s[0] && at < s[1] ? 0.17 : info.kind === 'four' && l.cam !== 'arm' && l.cam !== 'side' && l.cam !== 'low' ? 1.25 : 1; rate += (want - rate) * (1 - Math.exp(-dt * (want < rate ? 26 : 7))); at += dt * rate; let cut = false;
      if (at >= l.to) { if (++seg >= line.length) return false; at = line[seg].from; cut = true; rate = 1; }
      if (!heard && at >= (marks.hit ?? 9e9)) { heard = true; sound(); }
      showPeople(at); showThings(at); aimCam(line[seg], at, dt, cut); return true;
    },
    // A flat screen: the game's own camera becomes the television's.
    through(camera, aspect) { cam.aspect = aspect; cam.updateProjectionMatrix(); hold(true); badge(); tracer(); tag.visible = true; camera.position.copy(cam.position); camera.quaternion.copy(cam.quaternion); camera.fov = cam.fov; camera.updateProjectionMatrix(); },
    get now() { return you.p.kind; },
    as(kind) { if (you.p.kind === (kind || 'batter')) return; you.p.show(false); you = kind ? bodies[kind] ??= new Body(squad, info?.kit || kit, kind) : self; }, // whose body stands where you stood
    away() { tag.visible = tail.mesh.visible = came.mesh.visible = false; ball.scale.setScalar(1); you.p.show(false); bat.userData.gloves.visible = true; }, // back to your own eyes, while paused or when it is done
    // A headset: draw the television's view on to the big screen, with your own bat put back in your hand afterwards.
    odd: 0,
    shoot(hide) {
      if (R.odd++ % 2) return; const p = bat.position.clone(), q = bat.quaternion.clone(), v = bat.visible, was = hide.map(m => m.visible), old = renderer.getRenderTarget(), xr = renderer.xr.enabled, auto = renderer.shadowMap.autoUpdate; hold(true); badge(); tracer(); tag.visible = true; screen.visible = false; hide.forEach(m => { m.visible = false; });
      renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old); renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = auto;
      hide.forEach((m, i) => { m.visible = was[i]; }); screen.visible = true; bat.position.copy(p); bat.quaternion.copy(q); bat.visible = v; R.away(); bat.updateMatrixWorld(true);
    },
    stop() { if (!on) return; on = false; screen.visible = false; R.away(); nQ = nS = 0; marks = {}; players.forEach(p => { p.root.visible = !p.hidden; p.root.scale.x = Math.abs(p.root.scale.x) * (p.flip ? -1 : 1); }); },
  };
  return R;
}
