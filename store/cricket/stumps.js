// Stumps and bails: turned ash with a painted band for red-ball and country cricket, and bright ones that light up under the lights.
import * as THREE from 'three';
import { STUMP_H as H } from './physics.js';

const R = Math.random, rnd = (a, b) => a + R() * (b - a), W = 256, L = 1024, y = m => L - m / H * L; // the picture is the stump unrolled: a metre up is a metre up
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const band = (g, a, b, c) => { g.fillStyle = c; g.fillRect(0, y(b), W, y(a) - y(b)); };
const letters = (g, t, mid, size, c) => { g.fillStyle = c; g.font = `900 ${size}px Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const u of [0.25, 0.75]) { g.save(); g.translate(u * W, y(mid)); g.rotate(-Math.PI / 2); g.scale(0.72, 1); g.fillText(t, 0, 3); g.restore(); } };
const dust = g => { const q = g.createLinearGradient(0, y(0.075), 0, L); q.addColorStop(0, 'rgba(176,148,104,0)'); q.addColorStop(0.7, 'rgba(172,144,100,.55)'); q.addColorStop(1, 'rgba(120,94,60,.95)'); g.fillStyle = q; g.fillRect(0, y(0.075), W, L); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${150 + R() * 40},${122 + R() * 36},${78 + R() * 30},${rnd(0.2, 0.7)})`; const h = Math.pow(R(), 2.4) * 0.16; g.beginPath(); g.ellipse(R() * W, y(h), rnd(1, 4), rnd(1, 3), 0, 0, 7); g.fill(); } };
const grain = (g, w, h, base) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < w * 1.5; i++) { const x = R() * w, l = rnd(0.2, 1) * h, s = R() * h - l * 0.3; g.strokeStyle = R() < 0.6 ? `rgba(120,72,28,${rnd(0.05, 0.24)})` : `rgba(255,232,184,${rnd(0.05, 0.22)})`; g.lineWidth = rnd(0.6, 2.6); g.beginPath(); g.moveTo(x, s); g.bezierCurveTo(x + rnd(-5, 5), s + l * 0.3, x + rnd(-5, 5), s + l * 0.6, x + rnd(-6, 6), s + l); g.stroke(); } };
const nicks = g => { for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,30,26' : '70,44,22'},${rnd(0.12, 0.34)})`; g.beginPath(); g.ellipse(R() * W, y(rnd(0.12, 0.62)), rnd(5, 13), rnd(3, 10), R() * 3, 0, 7); g.fill(); } };
const SKIN = {
  wood: () => canvas(W, L, g => { grain(g, W, L, '#d9a662'); band(g, 0.40, 0.575, '#14306f'); band(g, 0.396, 0.40, '#e7c05a'); band(g, 0.575, 0.579, '#e7c05a'); letters(g, 'MIDDLE', 0.4875, 76, '#f6f1e2'); for (const h of [0.6295, 0.6555]) band(g, h - 0.002, h + 0.004, 'rgba(66,36,12,.85)'); nicks(g); dust(g); }),
  flash: () => canvas(W, L, g => { const q = g.createLinearGradient(0, 0, 0, L); q.addColorStop(0, '#2f7bff'); q.addColorStop(0.55, '#1546d6'); q.addColorStop(1, '#0c2c96'); g.fillStyle = q; g.fillRect(0, 0, W, L); band(g, 0.10, 0.125, '#ffc93c'); band(g, 0.585, 0.61, '#ffc93c'); letters(g, 'MIDDLE STUMP', 0.355, 92, '#ffffff'); band(g, 0.63, H, '#eef4ff'); band(g, 0.628, 0.632, '#0a1c5c'); dust(g); }),
};
const LIGHT = () => canvas(8, L, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 8, L); g.fillStyle = '#fff'; g.fillRect(0, 0, 8, y(0.634)); g.fillStyle = '#1c1c1c'; g.fillRect(0, y(0.61), 8, y(0.06) - y(0.61)); }); // which parts light up
const turned = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg, -Math.PI / 2);

function stumpShape() {
  const g = turned([[0.0172, 0], [0.0184, 0.05], [0.0190, 0.3], [0.0188, 0.626], [0.0168, 0.629], [0.0168, 0.632], [0.0188, 0.635], [0.0188, 0.652], [0.0168, 0.655], [0.0168, 0.658], [0.0190, 0.661], [0.0190, 0.692], [0.0178, 0.701], [0.0145, 0.7075], [0.008, 0.7105], [0, H]], 16);
  const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, p.getY(i) / H); return g; // painted by height, not by how the points are spaced
}
function bailShape() { const h = [[0.0001, -0.054], [0.0052, -0.0535], [0.0056, -0.037], [0.0098, -0.034], [0.0108, -0.026], [0.0088, -0.017], [0.0088, -0.012], [0.0106, -0.008], [0.0106, 0.008], [0.0088, 0.012], [0.0088, 0.017], [0.0108, 0.026], [0.0098, 0.034], [0.0056, 0.037], [0.0052, 0.0535], [0.0001, 0.054]]; return turned(h.map(([r, y]) => [r * 1.45, y]), 14).rotateZ(Math.PI / 2); } // a touch thicker than the real thing, so you can see them from where you bat

let shapes = null, skins = null;
export function buildStumps(scene, z) {
  shapes ??= [stumpShape(), bailShape()]; skins ??= { wood: SKIN.wood(), flash: SKIN.flash(), light: LIGHT(), bail: canvas(64, 128, g => grain(g, 64, 128, '#e0b06c')) };
  const G = new THREE.Group(); G.position.z = z; scene.add(G);
  const post = new THREE.MeshPhongMaterial({ map: skins.wood, shininess: 42, specular: 0x3a342a }), cross = new THREE.MeshPhongMaterial({ map: skins.bail, shininess: 42, specular: 0x3a342a }), parts = [];
  for (const x of [-0.095, 0, 0.095]) { const s = new THREE.Mesh(shapes[0], post); s.position.x = x; s.castShadow = true; G.add(s); parts.push(s); }
  for (const x of [-0.0475, 0.0475]) { const b = new THREE.Mesh(shapes[1], cross); b.position.set(x, H + 0.0085, 0); b.castShadow = true; G.add(b); parts.push(b); }
  { // the scuffed, watered earth they are knocked into
    const t = canvas(128, 64, g => { for (const x of [0.2125, 0.5, 0.7875]) { const q = g.createRadialGradient(x * 128, 32, 3, x * 128, 32, 17); q.addColorStop(0, 'rgba(52,34,18,.95)'); q.addColorStop(0.35, 'rgba(74,50,28,.6)'); q.addColorStop(1, 'rgba(90,64,38,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 64); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.165).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })); m.position.y = 0.012; m.renderOrder = 3; G.add(m); }
  const home = parts.map(p => p.position.clone()); let vel = null, bright = false, t = 0;
  const light = on => { post.color.set(bright && on ? 0xff6a6a : 0xffffff); cross.color.set(bright ? on ? 0xff3030 : 0xffc21f : 0xf0b878); if (bright) { post.emissive.set(on ? 0xff0808 : 0x9fc4ff); post.emissiveIntensity = on ? 1.5 : 0.55; cross.emissive.set(on ? 0xff0808 : 0xa86a00); cross.emissiveIntensity = on ? 1.6 : 0.6; } else { post.emissive.set(0); cross.emissive.set(0); } };
  return {
    parts, get down() { return !!vel; }, glow: light,
    // bright: the coloured ones that flash when they are hit
    style(b) { if (b === bright && post.emissiveMap !== undefined && post.userData.set) return; bright = b; post.userData.set = true; post.map = b ? skins.flash : skins.wood; post.emissiveMap = b ? skins.light : null; cross.map = b ? null : skins.bail; post.shininess = cross.shininess = b ? 90 : 42; post.needsUpdate = cross.needsUpdate = true; light(!!vel); },
    reset() { vel = null; light(false); parts.forEach((p, i) => { p.position.copy(home[i]); p.rotation.set(0, 0, 0); }); },
    smash(v) { t = 0; light(true); vel = parts.map((p, i) => ({ v: new THREE.Vector3((R() - 0.5) * 3, i > 2 ? 3 + R() * 2 : 0.8 + R(), v.z * (i > 2 ? 0.2 : 0.07) + R()), w: new THREE.Vector3(Math.sign(v.z) * (3 + R() * 6), 0, (R() - 0.5) * 7) })); },
    update(dt) { if (!vel) return; t += dt; if (bright) light(t > 2.4 || t * 7 % 1 < 0.62); parts.forEach((p, i) => { const q = vel[i]; q.v.y -= 9.8 * dt; p.position.addScaledVector(q.v, dt); const flat = Math.abs(p.rotation.x) > 1.45; if (!flat || i > 2) { p.rotation.x += q.w.x * dt; p.rotation.z += q.w.z * dt; } if (p.position.y < 0.02) { p.position.y = 0.02; q.v.multiplyScalar(0.6); q.v.y = 0; if (i > 2) q.w.multiplyScalar(0.7); else if (flat) q.w.set(0, 0, 0); } }); },
  };
}
