// The glowing line the ball leaves in the air: a flat ribbon that always turns to face whoever is looking, eye by eye.
import * as THREE from 'three';

export class Trail {
  constructor(scene, { max = 360, width = 0.062, thin = 0.0031, near = 0xff7a1c, far = 0xffd23c } = {}) {
    this.max = max; this.pts = []; this.life = 0; this.still = 0; this.short = false; const g = this.g = new THREE.BufferGeometry(), ix = [];
    this.p = new Float32Array(max * 6); this.d = new Float32Array(max * 6); this.k = new Float32Array(max * 4); for (let i = 1; i < max; i++) { const b = (i - 1) * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    for (const [n, a, s] of [['position', this.p, 3], ['along', this.d, 3], ['k', this.k, 2]]) { const q = new THREE.BufferAttribute(a, s); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); } g.setIndex(ix); g.setDrawRange(0, 0);
    this.u = { wide: { value: width }, thin: { value: thin }, near: { value: new THREE.Color(near) }, far: { value: new THREE.Color(far) }, show: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `attribute vec3 along;attribute vec2 k;uniform float wide,thin;varying vec2 v;void main(){v=k;vec4 q=modelViewMatrix*vec4(position,1.);vec3 n=cross(mat3(modelViewMatrix)*along,q.xyz);float l=length(n);n=l>1e-5?n/l:vec3(1.,0.,0.);
        q.xyz+=n*k.x*max(wide,-q.z*thin)*mix(1.,.8,k.y);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform vec3 near,far;uniform float show;varying vec2 v;void main(){float e=abs(v.x),core=smoothstep(.62,.0,e),a=smoothstep(1.,.35,e)*mix(.96,.52,smoothstep(.0,1.,v.y))*show;vec3 c=mix(near,far,smoothstep(.02,.20,v.y));gl_FragColor=vec4(mix(c,vec3(1.,.97,.86),core*.45*(1.-v.y*.6)),a);
        #include <colorspace_fragment>
        }` });
    const o = this.mesh = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; scene.add(o);
  }
  cut(from) { this.pts.length = 0; this.still = 0; this.life = 1; if (from) this.pts.push(new THREE.Vector3(from.x, from.y, from.z)); this.mesh.visible = false; }
  // The ball in play. short: only the last little stretch, for a delivery on its way to the bat.
  follow(ball, moving, short, dt) {
    const p = this.pts; this.short = short; if (moving) { const l = p.at(-1); if (!l || l.distanceToSquared(ball) > 0.0036) { if (p.length >= this.max - 1) p.splice(1, 1); p.push(ball.clone()); this.still = 0; } else this.still += dt; if (short && p.length > 15) p.splice(0, p.length - 15); } else this.still += dt;
    this.life = this.still > 0.7 ? Math.max(0, this.life - dt / 1.1) : 1; this.draw(p, moving ? ball : null, short ? 0.5 : this.life); if (!this.life) p.length = 0;
  }
  // p: the points from the oldest to the newest. tip: exactly where the ball is now.
  draw(p, tip, show = 1) {
    const n = Math.min(p.length, this.max - 1), m = n + (tip ? 1 : 0); this.mesh.visible = m > 1 && show > 0; if (!this.mesh.visible) return; this.u.show.value = show; const at = i => i < n ? p[i] : tip;
    for (let i = 0; i < m; i++) { const a = at(Math.max(0, i - 1)), b = at(i), c = at(Math.min(m - 1, i + 1)); let x = c.x - a.x, y = c.y - a.y, z = c.z - a.z; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const f = 1 - i / (m - 1); for (const s of [0, 1]) { const o = i * 6 + s * 3; this.p[o] = b.x; this.p[o + 1] = b.y; this.p[o + 2] = b.z; this.d[o] = x; this.d[o + 1] = y; this.d[o + 2] = z; this.k[i * 4 + s * 2] = s ? 1 : -1; this.k[i * 4 + s * 2 + 1] = f; } }
    const A = this.g.attributes; A.position.needsUpdate = A.along.needsUpdate = A.k.needsUpdate = true; this.g.setDrawRange(0, (m - 1) * 6);
  }
}
