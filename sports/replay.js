// Slow-motion replays for tennis, baseball, table tennis and darts. The last few seconds are written down as they happen, then shown again as television would.
// They play on a big screen in front of you, and on the screens in the ground. Your own view is left alone.
import * as THREE from 'three';
import { TV } from './tv.js';
import { Trail } from '../cricket/trail.js';
import { pace, places } from './reel.js';

const HZ = 1 / 60, KEEP = 640, SELF = 11, A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
const bonesOf = new WeakMap(), bones = root => { let l = bonesOf.get(root); if (!l) { l = []; root.traverse(n => { if (n.isBone && !/Finger/.test(n.name)) l.push(n); }); bonesOf.set(root, l); } return l; };

// o: { people(): bodies on show, things(): the ball, bats and such, ball, r: how big the ball is, self(): { head, p, q } where you and your bat are, or null, wear(self): put your body there and return it,
//      hide(): only for your own eyes, blobs(): the soft shadows, extra: { save(), put(s), back() } for anything else that moves, trail }
export function replay(K, tv, o) {
  const T = new Float64Array(KEEP); let F = [], cast = [], size = 0, n = 0, acc = 0, film = null, reel = null, at = 0, i = 0, last = '', wait = null, hold = 0, frame = 0, saved = null, savedBlobs = null; const me = { on: false, shown: 0, last: -1e9 };
  const line = new Trail(K.scene, { width: 0.05, ...o.trail }), ballAt = new THREE.Vector3(); line.mesh.visible = false;
  // ---------- the big screen ----------
  const W = 2.7, H = W * 9 / 16, box = new THREE.Group(), flat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), put = (w, h, m, y, z, r) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(0, y, z); q.renderOrder = r; q.frustumCulled = false; box.add(q); return q; };
  const c = document.createElement('canvas'); c.width = 1280; c.height = 112; const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; put(W + 0.09, H + 0.09 + W * 0.0875, flat(0x0b1018), -W * 0.0437, -0.004, 40); const glass = put(W, H, flat(0), 0, 0, 41); put(W, W * 0.0875, new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), -H / 2 - W * 0.0437, 0, 41); box.visible = false; K.scene.add(box);
  function words(big, small) { const g = c.getContext('2d'), w = (s, x, z, k, a, m) => { g.font = `900 ${z}px system-ui,"Segoe UI",sans-serif`; g.fillStyle = k; g.textAlign = a; g.fillText(s, x, 58, m); }; g.fillStyle = '#0b1018'; g.fillRect(0, 0, 1280, 112); g.fillStyle = K.look.main; g.beginPath(); g.roundRect(14, 18, 232, 78, 12); g.fill(); g.textBaseline = 'middle'; w('REPLAY', 130, 46, K.look.mainInk, 'center', 210); w(big, 276, 46, '#fff', 'left', 420); const x = 276 + Math.min(420, g.measureText(big).width) + 26; w(small, x, 34, '#c9d3e2', 'left', 960 - x); w(K.xr() ? 'Trigger to skip' : `${K.tapWord} to skip`, 1262, 30, '#98a5b8', 'right', 270); ct.needsUpdate = true; }
  function hang() { const cam = K.camera; if (K.xr()) { cam.updateWorldMatrix(true, false); A.setFromMatrixPosition(cam.matrixWorld); const a = K.face ?? K.rig.rotation.y; box.position.set(A.x - Math.sin(a) * 3.1, 1.75, A.z - Math.cos(a) * 3.1); box.rotation.set(0, a, 0); box.scale.setScalar(1); } else { cam.updateMatrixWorld(true); const h = 2 * 2 * Math.tan(cam.fov * Math.PI / 360), s = Math.min(h * 0.96 / (H + 0.36), h * cam.aspect * 0.98 / (W + 0.09)); box.position.set(0, 0.11 * s, -2).applyMatrix4(cam.matrixWorld); cam.getWorldQuaternion(box.quaternion); box.scale.setScalar(s); } }
  // ---------- writing it down ----------
  const same = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]), gather = () => [...o.people().filter(Boolean), null, ...o.things().filter(Boolean)];
  function lay(l) { cast = l; n = 0; size = SELF; let person = true; for (const r of l) { if (!r) { person = false; continue; } size += person ? 12 + bones(r).length * 4 : 9; } F = []; saved = null; }
  function read(a) {
    let k = SELF, person = true; for (const r of cast) { if (!r) { person = false; continue; } r.position.toArray(a, k); r.quaternion.toArray(a, k + 3); a[k + 7] = r.visible ? 1 : 0; a[k + 8] = r.scale.x; k += 9; if (person) { const b = bones(r); b[0]?.position.toArray(a, k); k += 3; for (const q of b) { q.quaternion.toArray(a, k); k += 4; } } }
  }
  function write(a, b = a, u = 0) {
    let k = SELF, person = true; const pos = (v, k) => { v.fromArray(a, k); if (u) v.lerp(A.fromArray(b, k), u); }, turn = (q, k) => { q.fromArray(a, k); if (u) q.slerp(Q.fromArray(b, k), u); };
    for (const r of cast) { if (!r) { person = false; continue; } const jump = person && u && Math.hypot(a[k] - b[k], a[k + 2] - b[k + 2]) > 1; if (jump) { r.position.fromArray(a, k); r.quaternion.fromArray(a, k + 3); } else { pos(r.position, k); turn(r.quaternion, k + 3); } r.visible = !!a[k + 7]; if (person) r.scale.x = a[k + 8]; else r.scale.setScalar(a[k + 8]); k += 9; if (person) { const l = bones(r); if (l[0]) pos(l[0].position, k); k += 3; for (const q of l) { turn(q.quaternion, k); k += 4; } } }
  }
  function note(dt) {
    if ((acc += dt) < HZ * 0.95) return; acc = 0; const l = gather(); if (!same(l, cast)) lay(l); const k = n % KEEP, a = F[k] ??= new Float32Array(size), s = o.self?.(); a[10] = s ? 1 : 0; if (s) { s.head.toArray(a, 0); s.p.toArray(a, 3); s.q.toArray(a, 6); } read(a); T[k] = K.time; n++; }
  const first = () => Math.max(0, n - KEEP); function find(s) { let a = first(), b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m % KEEP] <= s) a = m; else b = m; } const x = T[a % KEEP], y = T[b % KEEP]; return [F[a % KEEP], F[b % KEEP], y > x ? Math.min(1, Math.max(0, (s - x) / (y - x))) : 0]; }
  me.oldest = () => n ? T[first() % KEEP] : K.time; me.clear = () => { n = 0; me.stop(); wait = null; };
  me.ball = (s, out = new THREE.Vector3()) => { const at = SELF + cast.slice(0, cast.indexOf(null)).reduce((q, r) => q + 12 + bones(r).length * 4, 0) + 9 * (cast.indexOf(o.ball) - cast.indexOf(null) - 1), [a, b, u] = find(s); return out.fromArray(a, at).lerp(A.fromArray(b, at), u); }; // where the ball was
  // ---------- showing it ----------
  // Ask for one: { big, small, shots: [{ name, from, to, slow, cam(ball, s) => [pos, look, fov] }], after: seconds to wait first }. Times are K.time.
  Object.defineProperty(me, 'busy', { get: () => me.on || !!wait });
  me.wanted = () => K.S.replays !== false && !K.net?.live;
  me.offer = q => { if (!me.wanted() || me.busy) return false; wait = { after: 1, ...q, at: K.time + (q.after ?? 1) }; return true; };
  function start() { reel = { ...wait, shots: (typeof wait.shots === 'function' ? wait.shots() : wait.shots).filter(s => s.to > s.from) }; wait = null; if (n < 5 || !reel.shots.length) return; film ??= (() => { const t = new TV(K.renderer, K.scene, { w: 1024, h: 576, every: 1 }); t.shade = true; t.mat.transparent = true; t.mat.depthTest = t.mat.depthWrite = false; return t; })(); glass.material = film.mat; me.on = true; me.shown++; me.last = K.time; i = 0; at = reel.shots[0].from; last = ''; hold = 0; frame = 0; line.cut(); K.hush(); words(reel.big, reel.small || ''); hang(); film.was = ''; }
  me.stop = () => { if (!me.on) return; me.on = false; box.visible = false; reel = null; line.cut(); line.mesh.visible = false; };
  function show(dt) {
    if (!K.xr()) hang(); const sh = reel.shots[i], step = dt * pace(sh, at); at = Math.min(at + step, sh.to); if (at >= sh.to) { hold += dt; if (hold > (i === reel.shots.length - 1 ? 0.7 : 0)) { hold = 0; if (++i >= reel.shots.length) { me.stop(); return; } at = reel.shots[i].from; line.cut(); } }
    if (K.xr() && ++frame % 2) return; const now = reel.shots[i], [a, b, u] = find(at); saved ??= new Float32Array(size); read(saved); const hid = o.blobs?.(); if (hid) { savedBlobs = Float32Array.from(hid.instanceMatrix.array); }
    write(a, b, u); o.extra?.save(); o.extra?.put(at); const show = []; if (a[10]) { const s = { head: new THREE.Vector3().fromArray(a, 0).lerp(A.fromArray(b, 0), u), p: new THREE.Vector3().fromArray(a, 3).lerp(A.fromArray(b, 3), u), q: new THREE.Quaternion().fromArray(a, 6).slerp(Q.fromArray(b, 6), u) }, r = o.wear(s); if (r) show.push(r); } if (hid) places(hid, o.people().filter(Boolean));
    if (o.ball) ballAt.copy(o.ball.position); const [pos, look, fov] = now.cam(ballAt, at); film.aim(`${i}${now.name}`, dt * 2, pos, look, fov); let big = 1; if (o.ball) { big = o.ball.scale.x; const d = film.cam.position.distanceTo(ballAt); o.ball.scale.setScalar(Math.max(1, d * Math.tan(film.cam.fov * Math.PI / 360) * 0.012 / o.r)); if (o.trail !== null) { line.follow(ballAt, o.ball.visible, true, step); if (line.mesh.visible) show.push(line.mesh); line.mesh.visible = false; } }
    film.draw([K.word.m, K.panel, box, ...K.hands.map(h => h.line), ...o.hide()], show); if (o.ball) o.ball.scale.setScalar(big); o.extra?.back(); write(saved); o.worn?.(); if (hid) { hid.instanceMatrix.array.set(savedBlobs); hid.instanceMatrix.needsUpdate = true; } box.visible = true; tv?.picture(film.mat);
  }
  me.tick = dt => { if (K.menuOpen() || K.state !== 'play') { if (me.on) me.stop(); wait = null; return; } if (me.on) { show(dt); return; } if (wait && K.time >= wait.at) { start(); if (me.on) { show(0); return; } } note(dt); };
  me.at = () => at; me.film = () => film; me.up = Y; me.tmp = B; return K.rp = me;
}

// The reel for a rally: the shots before from high up, the last one close and slow, then where it went.
// hits: when the ball was hit, oldest first. end: when the point was over. o: { wide(ball), close(where it was hit, ball), after(ball, where it was hit) }
export function rally(R, hits, end, o) {
  const h = hits.at(-1), from = Math.max(R.oldest(), (hits.at(-3) ?? hits.at(-2) ?? h) - 0.35), at = R.ball(h), L = []; if (h - 0.5 > from) L.push({ name: 'wide', from, to: h - 0.35, cam: b => o.wide(b) }); L.push({ name: 'close', from: Math.max(from, h - 0.42), to: Math.min(end, h + 0.4), slow: [h - 0.3, h + 0.3], cam: b => o.close(at, b) }); if (end > h + 0.4) L.push({ name: 'after', from: h + 0.3, to: end + 0.35, slow: [end - 0.25, end + 0.2], cam: b => o.after(b, at) }); return L;
}
