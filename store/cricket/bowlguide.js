// The line that shows where your ball will go, and the marks that show where your last few landed.
import * as THREE from 'three';
import * as P from './physics.js';

const DOTS = 40, SPOTS = 12;
export class Guide {
  constructor(scene) {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }); this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), m, DOTS); this.dots.frustumCulled = false; this.dots.renderOrder = 5; this.dots.visible = false; scene.add(this.dots);
    this.spots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), SPOTS); this.spots.frustumCulled = false; this.spots.renderOrder = 3; this.spots.count = 0; this.spots.visible = false; for (let i = 0; i < SPOTS; i++) this.spots.setColorAt(i, new THREE.Color(1, 1, 1)); scene.add(this.spots);
    this.list = []; this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.v = new THREE.Vector3();
  }
  // d: the ball you are about to bowl, its line being where it passes the stumps. Returns how high it is there.
  aim(from, d, good) {
    const e = { ...d }; for (let k = 0; k < 2; k++) e.line += d.line - P.atStumps(from, e, P.solveDelivery(from, e).vel).x; const b = P.newDelivery(from, P.solveDelivery(from, e).vel, e), pts = []; for (let i = 0; i < 900 && b.p.z < 0.1; i++) { P.stepDelivery(b, 1 / 300); pts.push([b.p.x, b.p.y, b.p.z]); }
    for (let i = 0; i < DOTS; i++) { const p = pts[Math.min(pts.length - 1, Math.floor((i + 3) / (DOTS + 2) * pts.length))], far = p[2] + 19; this.dots.setMatrixAt(i, this.M.compose(this.v.set(...p), this.q, this.s.setScalar(0.45 + far * 0.085))); }
    this.dots.instanceMatrix.needsUpdate = true; this.dots.material.color.set(good ? 0x4dffa0 : 0xffe36b);
  }
  // Where your last few landed: green took a wicket, white no run, yellow a run or more, red a boundary.
  spot(p, r) { if (!p) return; this.list.push([p.x, p.z, r.wicket ? 0x35e07f : r.runs >= 4 ? 0xff4d4d : r.runs || r.wide ? 0xffc93c : 0xffffff]); if (this.list.length > SPOTS) this.list.shift(); this.list.forEach(([x, z, c], i) => { this.spots.setMatrixAt(i, this.M.makeTranslation(x, 0.022, z)); this.spots.setColorAt(i, new THREE.Color(c)); }); this.spots.count = this.list.length; this.spots.instanceMatrix.needsUpdate = this.spots.instanceColor.needsUpdate = true; }
  wipe() { this.list = []; this.spots.count = 0; }
  show(line, spots) { this.dots.visible = line; this.spots.visible = spots && this.list.length > 0; }
}
