// Bits that fly: dust, chalk, grass, rubber, confetti, and a quick ring of light where something was hit. One draw call for all of them.
import * as THREE from 'three';
const rnd = (a, b) => a + Math.random() * (b - a);
export const KINDS = { puff: 0, chip: 1, ring: 2, glow: 3 };
export class Fx {
  constructor(scene, max = 260) {
    this.max = max; this.b = []; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = { at: new Float32Array(max * 3), tone: new Float32Array(max * 4), how: new Float32Array(max * 3) }; for (const [k, n] of [['at', 3], ['tone', 4], ['how', 3]]) { const q = new THREE.InstancedBufferAttribute(this.a[k], n); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); } g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'attribute vec3 at,how;attribute vec4 tone;varying vec2 u;varying vec4 c;varying float k;void main(){u=position.xy;c=tone;k=how.z;float s=sin(how.y),q=cos(how.y);vec2 p=mat2(q,s,-s,q)*(k>.5&&k<1.5?position.xy*vec2(1.,.62*abs(cos(how.y*1.7))+.08):position.xy);vec4 v=modelViewMatrix*vec4(at,1.);v.xy+=p*how.x;gl_Position=projectionMatrix*v;}',
      fragmentShader: `varying vec2 u;varying vec4 c;varying float k;void main(){float r=length(u),a=k<.5?smoothstep(1.,.15,r)*.8:k<1.5?1.:k<2.5?smoothstep(.12,.0,abs(r-.86)):pow(max(0.,1.-r),2.);if(a<.01)discard;gl_FragColor=vec4(c.rgb,c.a*a);
        #include <colorspace_fragment>
        }` });
    const o = this.mesh = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; o.visible = false; scene.add(o); this.col = new THREE.Color();
  }
  // o: { n, color (or a list of them), kind, size: [from, to], spread, up: [a, b], v: [x, y, z] carried along, life, fall, drag, fade }
  burst(x, y, z, o = {}) {
    const cs = [].concat(o.color ?? 0xffffff); for (let i = 0; i < (o.n ?? 8); i++) { if (this.b.length >= this.max) this.b.shift(); this.col.set(cs[Math.floor(Math.random() * cs.length)]); const a = rnd(0, 6.283), r = (o.spread ?? 1) * Math.sqrt(Math.random()), up = o.up || [0.4, 1.6], v = o.v || [0, 0, 0], k = rnd(0.5, 1);
      this.b.push({ x, y, z, vx: Math.cos(a) * r + v[0] * k, vy: rnd(up[0], up[1]) + v[1] * k, vz: Math.sin(a) * r + v[2] * k, r: this.col.r, g: this.col.g, b: this.col.b, a: o.fade ?? 0.8, s0: (o.size || [0.03, 0.12])[0] * rnd(0.7, 1.3), s1: (o.size || [0.03, 0.12])[1] * rnd(0.7, 1.3), t: 0, T: (o.life ?? 0.7) * rnd(0.7, 1.25), fall: o.fall ?? 3, drag: o.drag ?? 2.4, turn: rnd(0, 6.283), spin: o.kind === 'chip' ? rnd(-9, 9) : rnd(-1, 1), kind: KINDS[o.kind || 'puff'], floor: o.floor ?? 0.01 }); }
  }
  ring(x, y, z, color = 0xffffff, size = 0.35, life = 0.22) { this.burst(x, y, z, { n: 1, color, kind: 'ring', size: [size * 0.2, size], spread: 0, up: [0, 0], fall: 0, life, fade: 0.9 }); }
  confetti(x, y, z, colors, n = 60) { this.burst(x, y, z, { n, color: colors, kind: 'chip', size: [0.045, 0.045], spread: 3.4, up: [3, 7.5], fall: 4.2, drag: 1.5, life: 3.4, fade: 1 }); }
  tick(dt) {
    const L = this.b; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.T) { L.splice(i, 1); continue; } const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.fall * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.floor) { p.y = p.floor; p.vy = 0; p.spin = 0; } p.turn += p.spin * dt; }
    const n = L.length, A = this.a; this.mesh.visible = n > 0; this.g.instanceCount = n; if (!n) return; for (let i = 0; i < n; i++) { const p = L[i], u = p.t / p.T, e = 1 - (1 - u) * (1 - u); A.at[i * 3] = p.x; A.at[i * 3 + 1] = p.y; A.at[i * 3 + 2] = p.z; A.tone[i * 4] = p.r; A.tone[i * 4 + 1] = p.g; A.tone[i * 4 + 2] = p.b; A.tone[i * 4 + 3] = p.a * (p.kind === 1 ? Math.min(1, (1 - u) * 4) : 1 - u); A.how[i * 3] = p.s0 + (p.s1 - p.s0) * e; A.how[i * 3 + 1] = p.turn; A.how[i * 3 + 2] = p.kind; } for (const k in A) this.g.attributes[k].needsUpdate = true;
  }
}
