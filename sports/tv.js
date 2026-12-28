// Live television for the big screens. A second camera watches the game, and its picture is shown in the ground.
// It draws a small picture a few times a second, and only while you can see a screen, so the headset can keep up.
import * as THREE from 'three';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), Y = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
export class TV {
  constructor(renderer, scene, { w = 640, h = 360, every = 5 } = {}) {
    Object.assign(this, { renderer, scene, every, n: 0, t: 0, was: '', on: true, held: null, screens: [], look: new THREE.Vector3(), drawn: 0 });
    // The picture is made exactly as the headset's own view is, colours and all. Otherwise every surface would have to be set up again each time the two swap.
    this.rt = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', samples: 4 }); this.rt.isXRRenderTarget = true; this.cam = new THREE.PerspectiveCamera(30, w / h, 0.4, 520); this.mat = new THREE.ShaderMaterial({ uniforms: { map: { value: this.rt.texture } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(map,vUv).rgb,1.);}' }); this.other = new THREE.MeshBasicMaterial();
    const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#d81f33'; g.beginPath(); g.roundRect(0, 0, 256, 80, 14); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(44, 41, 15, 0, 7); g.fill(); g.font = '900 54px system-ui,"Segoe UI",sans-serif'; g.textBaseline = 'middle'; g.fillText('LIVE', 78, 44); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.tag = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }); this.edge = new THREE.MeshBasicMaterial({ color: 0x10151d });
  }
  // A screen to hang in the ground, w metres wide and facing +z.
  screen(w, h = w * 9 / 16) { const G = new THREE.Group(), add = (g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); G.add(q); return q; }; add(new THREE.BoxGeometry(w + w * 0.03, h + w * 0.03, 0.5), this.edge, 0, 0, 0); G.userData.glass = add(new THREE.PlaneGeometry(w, h), this.mat, 0, 0, 0.3); G.userData.tag = add(new THREE.PlaneGeometry(w * 0.15, w * 0.047), this.tag, -w / 2 + w * 0.095, h / 2 - w * 0.045, 0.45); G.userData.size = w; this.screens.push(G); return G; }
  drop(G) { this.screens = this.screens.filter(s => s !== G); G.removeFromParent(); G.traverse(m => m.geometry?.dispose()); }
  seen(camera) { camera.updateMatrixWorld(); const e = camera.matrixWorld.elements; return this.screens.some(s => { if (!s.parent) return false; s.getWorldPosition(v1); const d = Math.hypot(v1.x - e[12], v1.y - e[13], v1.z - e[14]); return -(e[8] * (v1.x - e[12]) + e[9] * (v1.y - e[13]) + e[10] * (v1.z - e[14])) / d > Math.cos(0.95 + Math.min(0.4, s.userData.size / 2 / d)); }); }
  // Is it time for another picture? Call it every frame. Returns the seconds since the last one, or 0.
  due(dt, camera) { this.t += dt; if (this.on && this.renderer.xr.isPresenting) this.pace(dt); if (!this.on || !this.screens.length || ++this.n % this.every || !this.seen(camera)) return 0; const t = this.t; this.t = 0; return Math.min(t, 0.5); }
  // If the headset cannot keep up, fewer pictures a second; then none, and the scoreboard goes there instead.
  pace(dt) { const p = this.p ??= { n: 0, t: 0, slow: 0 }; p.n++; p.t += dt; if (p.n < 144) return; const want = (this.renderer.xr.getSession?.()?.frameRate || 72) * 0.87, slow = p.n / p.t < want; p.n = p.t = 0; p.slow = slow ? p.slow + 1 : 0; if (p.slow < 2) return; p.slow = 0; if (this.every < 20) this.every *= 2; else { this.on = false; if (this.spare) this.picture(this.spare()); } }
  // Point the camera. name: which shot this is; a new one cuts, the same one follows smoothly.
  aim(name, dt, pos, to, fov) { const cut = name !== this.was, c = this.cam, k = cut ? 1 : 1 - Math.exp(-dt * 9), f = clamp(fov, 6, 70); this.was = name; if (cut) c.position.copy(pos); else c.position.lerp(pos, 1 - Math.exp(-dt * 5)); this.look.lerp(to, k); c.fov += (f - c.fov) * (cut ? 1 : 1 - Math.exp(-dt * 5)); c.updateProjectionMatrix(); c.up.copy(Y); c.lookAt(this.look); c.updateMatrixWorld(true); }
  // hide: things that are only for your own eyes. show: things only the television sees.
  draw(hide = [], show = []) {
    const r = this.renderer, all = [...hide, ...this.screens].filter(Boolean), was = all.map(m => m.visible), old = r.getRenderTarget(), xr = r.xr.enabled, auto = r.shadowMap.autoUpdate, seen = show.map(m => m.visible); all.forEach(m => { m.visible = false; }); show.forEach(m => { m.visible = true; });
    r.xr.enabled = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); this.cost = { calls: r.info.render.calls, tris: r.info.render.triangles }; r.setRenderTarget(old); r.xr.enabled = xr; r.shadowMap.autoUpdate = auto;
    all.forEach((m, i) => { m.visible = was[i]; }); show.forEach((m, i) => { m.visible = seen[i]; }); this.drawn++; this.picture(null);
  }
  picture(tex) { // tex: show this instead, such as a replay
    const live = !tex; if (tex && tex !== this.held) { this.held = this.other.map = tex; this.other.needsUpdate = true; } for (const s of this.screens) { s.userData.glass.material = live ? this.mat : this.other; s.userData.tag.visible = live; } }
}
// In a headset your own body is never drawn. This puts it where your head and hands are, for the television.
// o: { head, yaw, p, q (the racket or bat in your hand, as the game has it), H (how hands sit on the handle), two }
const q2 = new THREE.Quaternion(), qa = new THREE.Quaternion(), m1 = new THREE.Matrix4();
export function mimic(body, o) {
  const R = body.p.root, b = body.b; for (const k in body.rest) b[k].quaternion.copy(body.rest[k]); R.rotation.set(0, o.yaw, 0); R.position.set(o.head.x - Math.sin(o.yaw) * 0.07, clamp(o.head.y - 1.66, -0.12, 0), o.head.z - Math.cos(o.yaw) * 0.07); R.updateMatrixWorld(true); body.inv = (body.inv || new THREE.Matrix4()).copy(R.matrixWorld).invert();
  const h = o.p.clone().applyMatrix4(body.inv), n3 = body.inv, t = clamp(Math.atan2(h.x, Math.max(0.12, h.z)) * 0.6, -1.1, 1.1); for (const n of ['Spine', 'Spine1', 'Spine2']) body.turn(b[n], qa.setFromAxisAngle(Y, t / 3)); for (const n of ['Neck', 'Head']) body.turn(b[n], qa.setFromAxisAngle(Y, -t * 0.4)); R.updateMatrixWorld(true);
  const d = v1.set(0, 0, -1).applyQuaternion(o.q).transformDirection(n3).clone(), n = v2.set(1, 0, 0).applyQuaternion(o.q).transformDirection(n3).clone(); n.addScaledVector(d, -n.dot(d)).normalize(); q2.setFromRotationMatrix(m1.makeBasis(new THREE.Vector3().crossVectors(d.clone().negate(), n), d.clone().negate(), n));
  const put = (s, H) => body.arm(s, H.p.clone().applyQuaternion(q2).add(h), H.q.clone().premultiply(q2)); put('R', o.H.R); const grip = s => { for (const f in o.fist || {}) { const w = o.fist[f], x = b[`${s}_Finger${f}`]; if (x) s === 'R' ? x.quaternion.set(-w[0], -w[1], w[2], w[3]) : x.quaternion.set(...w); } }; grip('R'); if (o.two) put('L', o.H.L), grip('L'); else body.arm('L', new THREE.Vector3(0.26, 0.98, 0.24), null); R.updateMatrixWorld(true);
}
