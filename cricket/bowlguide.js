// The marks that show where your last few balls landed.
import * as THREE from 'three';

const SPOTS = 12;
export class Guide {
  constructor(scene) {
    this.spots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), SPOTS); this.spots.frustumCulled = false; this.spots.renderOrder = 3; this.spots.count = 0; this.spots.visible = false; for (let i = 0; i < SPOTS; i++) this.spots.setColorAt(i, new THREE.Color(1, 1, 1)); scene.add(this.spots);
    this.list = []; this.M = new THREE.Matrix4();
  }
  // Where your last few landed: green took a wicket, white no run, yellow a run or more, red a boundary.
  spot(p, r) { if (!p) return; this.list.push([p.x, p.z, r.wicket ? 0x35e07f : r.runs >= 4 ? 0xff4d4d : r.runs || r.wide ? 0xffc93c : 0xffffff]); if (this.list.length > SPOTS) this.list.shift(); this.list.forEach(([x, z, c], i) => { this.spots.setMatrixAt(i, this.M.makeTranslation(x, 0.022, z)); this.spots.setColorAt(i, new THREE.Color(c)); }); this.spots.count = this.list.length; this.spots.instanceMatrix.needsUpdate = this.spots.instanceColor.needsUpdate = true; }
  wipe() { this.list = []; this.spots.count = 0; }
  show(on) { this.spots.visible = on && this.list.length > 0; }
}
