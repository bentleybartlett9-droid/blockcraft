// The covers: two of the ground staff run them on when it rains, and off again when it stops.
import * as THREE from 'three';
import { Player } from './players.js';
export const ON = 4.6, OFF = 4.6;
const ease = u => { u = Math.min(1, Math.max(0, u)); const a = 0.12, b = 0.2, v = 1 / (1 - a / 2 - b / 2); return u < a ? v * u * u / 2 / a : u < 1 - b ? v * (u - a / 2) : 1 - v * (1 - u) ** 2 / 2 / b; }, STAFF = { shirt: 0xd8f03a, pants: 0x1d2a44, trim: 0xff7a1a, cap: 0x1d2a44, ink: '#1d2a44' };
const canvas = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#e9eef2'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1f5fb0'; g.fillRect(0, 0, 256, 26); g.fillRect(0, 230, 256, 26); g.fillStyle = 'rgba(40,60,80,.10)'; for (let i = 0; i < 6; i++) g.fillRect(i * 43 + 40, 0, 4, 256); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '90,110,130'},.12)`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 6 + Math.random() * 26); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
function piece(len, mats) { // one arched section on wheels. x is across the pitch, z along it
  const G = new THREE.Group(), W = 1.75, H = 0.78, n = 14, v = [], uv = [], ix = [], at = i => { const a = Math.PI * i / n; return [-Math.cos(a) * W, 0.3 + Math.sin(a) ** 0.8 * H]; };
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const [x, y] = at(i); v.push(x, y, s * len / 2); uv.push((s + 1) / 2, i / n); } for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); roof.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); roof.setIndex(ix); roof.computeVertexNormals(); const r = new THREE.Mesh(roof, mats.cloth); r.castShadow = r.receiveShadow = true; G.add(r);
  const end = new THREE.Shape(); end.moveTo(-W, 0.3); for (let i = 1; i <= n; i++) end.lineTo(...at(i)); const eg = new THREE.ShapeGeometry(end); for (const s of [-1, 1]) { const e = new THREE.Mesh(eg, mats.end); e.position.z = s * (len / 2 - 0.02); G.add(e); }
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, len), mats.frame); b.position.set(s * W, 0.27, 0); G.add(b); for (const z of [-1, 1]) { const w = new THREE.Mesh(mats.wheel, mats.tyre); w.position.set(s * W, 0.15, z * (len / 2 - 0.35)); w.userData.wheel = true; G.add(w); } }
  return G;
}
export function buildCovers({ scene, squad }) {
  let G = null, men = null, t = 0, mode = '', side = 1, far = 38, wheels = [];
  const make = () => { if (G) return; G = new THREE.Group(); const mats = { cloth: new THREE.MeshLambertMaterial({ map: canvas(), side: THREE.DoubleSide }), end: new THREE.MeshLambertMaterial({ color: 0xdde4ea, side: THREE.DoubleSide }), frame: new THREE.MeshLambertMaterial({ color: 0x8b949c }), tyre: new THREE.MeshLambertMaterial({ color: 0x1b1d20 }), wheel: new THREE.CylinderGeometry(0.15, 0.15, 0.08, 14).rotateX(Math.PI / 2) };
    for (const z of [-4.5, 0, 4.5]) { const p = piece(4.4, mats); p.position.z = z; G.add(p); p.traverse(m => { if (m.userData.wheel) wheels.push(m); }); } G.position.set(0, 0, -9.9); G.visible = false; scene.add(G);
    men = [-14.2, -5.6].map((z, i) => { const p = new Player(squad, 7 + i, { kind: `fielder${i ? 5 : 2}`, role: 'staff', x: 0, z, kit: STAFF }); p.show(false); p.z = z; return p; }); };
  const me = {
    get on() { return !!mode; }, get x() { return G?.position.x; }, ready: make,
    go(from = 1, r = 60) { make(); side = from; far = Math.min(38, r - 14); mode = 'on'; t = 0; G.visible = true; for (const p of men) { p.pos.x = side * (far + 2.3); p.pos.z = p.z; p.heading = -side * Math.PI / 2; p.target = p.dive = p.coast = p.focus = null; p.vel = 0; p.show(true); p.runTo(side * 2.3, p.z, far / ON, 'idle'); } },
    off() { if (mode !== 'on') return; mode = 'off'; t = 0; for (const p of men) p.runTo(side * (far + 2.3), p.z, far / OFF, 'idle'); },
    stop() { mode = ''; if (G) { G.visible = false; men.forEach(p => p.show(false)); } },
    step(dt, time) {
      if (!mode) return; t += dt; const u = mode === 'on' ? 1 - ease(t / ON) : ease(t / OFF), x0 = G.position.x, x = side * far * u; G.position.x = x; const grow = Math.min(1, mode === 'on' ? t / 0.35 : (OFF - t) / 0.35); G.scale.y = Math.max(0.01, grow); for (const w of wheels) w.rotation.z -= (x - x0) / 0.15;
      for (const p of men) { p.update(dt, time, null); p.pos.x = x + side * 2.3; p.root.position.x = p.pos.x; }
      if (mode === 'off' && t > OFF) me.stop();
    } }; return me;
}
