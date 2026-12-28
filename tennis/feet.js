// Footwork: quick little side steps with bent knees, each foot planted until it has to move, and a hop as the other player hits.
import * as THREE from 'three';
import { leg } from '../baseball/people.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), A = new THREE.Vector3(), B = new THREE.Vector3(), smooth = t => t * t * (3 - 2 * t);
export function footwork(h, o = {}) { // h: a Hitter. low: how far they crouch. wide: half the distance between the feet
  const { low = 0.11, wide = 0.23 } = o, p = h.p, F = { L: { k: -1, x: 0, z: 0, u: 1 }, R: { k: 1, x: 0, z: 0, u: 1 } }; let vx = 0, vz = 0, px = p.pos.x, pz = p.pos.z, w = 0, lean = 0, hop = 9;
  h.split = () => { hop = 0; };
  h.legs = (t, dt) => {
    if (dt <= 0) return; const R = p.root, run = !!p.target && !p.target.slide, still = !run && !/cheer|sad|bowl|catch|throw/.test(p.mode); w += ((still ? 1 : 0) - w) * (1 - Math.exp(-12 * dt)); hop += dt;
    const jump = Math.hypot(p.pos.x - px, p.pos.z - pz) > 0.6, q = 1 - Math.exp(-16 * dt); vx += ((jump ? 0 : (p.pos.x - px) / dt) - vx) * q; vz += ((jump ? 0 : (p.pos.z - pz) / dt) - vz) * q; px = p.pos.x; pz = p.pos.z; const net = h.yaw ?? (h.end > 0 ? Math.PI : 0);
    if (still) { let d = (net - p.heading) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; p.heading += d * (1 - Math.exp(-12 * dt)); }
    const c = Math.cos(p.heading), s = Math.sin(p.heading), side = p.flip ? -1 : 1, across = -(vx * c - vz * s), sp = Math.hypot(vx, vz), T = clamp(0.24 - sp * 0.03, 0.12, 0.24); // across: how fast to their right
    for (const n of ['L', 'R']) { const f = F[n], g = F[n === 'L' ? 'R' : 'L'], r = f.k * side * wide, ahead = T * 0.9, ix = p.pos.x - r * c + vx * ahead + s * (n === 'L' ? 0.05 : -0.05), iz = p.pos.z + r * s + vz * ahead + c * (n === 'L' ? 0.05 : -0.05), d = Math.hypot(ix - f.x, iz - f.z);
      if (jump || d > 1.1 || w < 0.05) { f.x = ix; f.z = iz; f.u = 1; continue; } if (f.u >= 1 && g.u >= (sp > 1.4 ? 0.75 : 1) && d > 0.1 + sp * 0.03) { const o1 = Math.hypot(p.pos.x + r * c + vx * ahead - g.x, p.pos.z - r * s + vz * ahead - g.z); if (d >= o1 * 0.8 || g.u < 1) { f.u = 0; f.x0 = f.x; f.z0 = f.z; } } // whichever foot is further out goes first
      if (f.u < 1) { f.u = Math.min(1, f.u + dt / T); const e = smooth(f.u); f.x = f.x0 + (ix - f.x0) * e; f.z = f.z0 + (iz - f.z0) * e; } }
    if (w < 0.02) return; const air = hop < 0.26 ? Math.sin(Math.PI * hop / 0.26) * 0.05 : 0, dip = low + (hop > 0.26 && hop < 0.5 ? Math.sin(Math.PI * (hop - 0.26) / 0.24) * 0.035 : 0) + Math.min(0.03, sp * 0.012); lean += (clamp(across * 0.05, -0.13, 0.13) - lean) * (1 - Math.exp(-10 * dt));
    R.updateMatrixWorld(true); const M = (h.body.inv = (h.body.inv || new THREE.Matrix4()).copy(R.matrixWorld).invert()), was = {}; for (const n of ['L', 'R']) was[n] = h.b[n + '_Foot'].getWorldPosition(new THREE.Vector3());
    R.position.y += (air - dip) * w; R.rotation.y = p.heading; R.rotation.z += lean * w; R.updateMatrixWorld(true); M.copy(R.matrixWorld).invert();
    for (const n of ['L', 'R']) { const f = F[n], bone = n; A.set(f.x, 0.1 + 0.07 * Math.sin(Math.PI * f.u) * (f.u < 1 ? 1 : 0) + air, f.z); B.copy(was[bone]).lerp(A, w).applyMatrix4(M); leg(h.body, bone, B.clone()); } R.updateMatrixWorld(true);
  };
  return h;
}
