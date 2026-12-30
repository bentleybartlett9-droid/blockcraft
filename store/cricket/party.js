// The show for a four, a six, a fifty and a hundred: flames and running lights at the rope, rockets over the stands, numbers written in the sky, and paper falling round you.
// Everything is worked out on the graphics chip from where and when it started, so a big show costs no more each frame than a small one: one draw for the bits and one for the rope.
import * as THREE from 'three';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], TAU = Math.PI * 2, MAX = 2600;
const SPARK = 0, CHIP = 1, FLAME = 2, DOT = 3, GOLD = [0xffc93c, 0xffe9a0, 0xffa51e];
const mixing = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export class Party {
  // size: { r, cx, cz } of the rope. sound: { shells(times, vol), flames(when) }
  constructor(scene, size, sound) {
    this.size = size; this.sound = sound; this.t = 0; this.end = 0; this.at = 0; this.shapes = new Map(); this.level = 2;
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
    this.a = {}; for (const [k, n] of [['p0', 3], ['v0', 3], ['tint', 4], ['span', 4], ['phys', 3]]) { const q = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); this.a[k] = q; }
    this.u = { uT: { value: 0 }, uFade: { value: 1 }, uDay: { value: 0 } };
    this.bits = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...mixing, uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 p0,v0,phys;attribute vec4 tint,span;uniform float uT,uFade,uDay;varying vec2 v;varying vec4 c;varying vec2 k;
        vec3 at(float t){float d=phys.y,e=(1.-exp(-d*t))/d;vec3 p=p0+v0*e;p.y-=phys.x*(t-e)/d;p.y=max(p.y,.03);return p;}
        void main(){float t=uT-span.x,u=t/span.y;v=position.xy;k=vec2(tint.w,0.);c=vec4(0.);if(t<0.||u>1.||uFade<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
          float s=mix(span.z,span.w,tint.w>1.5&&tint.w<2.5?1.-(1.-u)*(1.-u):u),a=1.;vec3 col=tint.rgb;vec4 q=modelViewMatrix*vec4(at(t),1.);
          if(tint.w<.5){vec4 b=modelViewMatrix*vec4(at(max(0.,t-.09)),1.);vec2 d=q.xy-b.xy;float l=length(d);vec2 n=l>.001?d/l:vec2(0.,1.);q.xy+=n*(position.y*(s+l*.5)-l*.5)+vec2(n.y,-n.x)*position.x*s;a=1.-smoothstep(.55,1.,u);a*=.82+.18*sin(uT*31.+phys.z*40.);}
          else if(tint.w<1.5){float r=phys.z+uT*phys.z*2.6,f=cos(r*1.7),x=sin(r),y=cos(r);vec2 w=position.xy*vec2(s,s*.62*(abs(f)*.9+.1));q.xy+=mat2(y,x,-x,y)*w;col*=.72+.28*abs(f);a=1.-smoothstep(.85,1.,u);}
          else if(tint.w<2.5){float r=phys.z+u*1.5,x=sin(r),y=cos(r);q.xy+=mat2(y,x,-x,y)*position.xy*s;col=mix(mix(vec3(1.,.93,.55),vec3(1.,.55,.08),smoothstep(0.,.35,u)),vec3(.75,.12,.02),smoothstep(.35,.95,u));a=smoothstep(0.,.06,u)*(1.-smoothstep(.4,1.,u));}
          else{q.xy+=position.xy*s;a=smoothstep(0.,.08,u)*(1.-smoothstep(.72,1.,u))*(.8+.2*sin(uT*9.+phys.z*17.));}
          c=vec4(col,a*uFade);k.y=tint.w>.5&&tint.w<1.5?1.:mix(.12,tint.w<2.5&&tint.w>1.5?.82:.95,uDay);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec2 v;varying vec4 c;varying vec2 k;void main(){if(c.a<=0.)discard;float r=length(v),a=1.;vec3 col=c.rgb;
          if(k.x<.5||k.x>2.5){a=1.-smoothstep(.35,1.,r);col=mix(col,vec3(1.),(1.-smoothstep(0.,.42,r))*.7);}else if(k.x>1.5)a=pow(max(0.,1.-r),1.35);
          a*=c.a;if(a<.01)discard;gl_FragColor=vec4(col*a,a*k.y);}` }));
    this.bits.frustumCulled = false; this.bits.renderOrder = 6; this.bits.visible = false; scene.add(this.bits);
    this.w = { uP: { value: 0 }, uA: { value: 0 }, uFrom: { value: 0 }, uDay: this.u.uDay, c1: { value: new THREE.Vector3() }, c2: { value: new THREE.Vector3() } }; this.lit = 0; this.long = 1;
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(size.r - 0.15, size.r - 0.15, 3, 180, 1, true).translate(size.cx, 1.52, size.cz), new THREE.ShaderMaterial({ ...mixing, uniforms: this.w, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float uP,uA,uFrom,uDay;uniform vec3 c1,c2;varying vec2 v;void main(){float d=abs(fract(v.x-uFrom+.5)-.5)*2.,f=uP*1.25,on=(1.-smoothstep(f-.02,f,d))*(.35+.65*exp(-max(0.,f-d)*5.)),seg=step(.5,fract(v.x*30.-uP*3.));
        float h=v.y,a=(exp(-h*2.6)*.95+(1.-smoothstep(.1,.16,abs(h-.12)))*.9)*on*uA;if(a<.01)discard;vec3 c=mix(mix(c1,c2,seg),vec3(1.),(1.-smoothstep(0.,.05,abs(f-d)))*.8);gl_FragColor=vec4(c*min(a,1.),min(a,1.)*mix(.15,.85,uDay));}` }));
    this.rope.renderOrder = 5; this.rope.visible = false; scene.add(this.rope);
  }
  put(kind, x, y, z, vx, vy, vz, col, birth, life, s0, s1, grav, drag, spin = rnd(0, 6)) {
    const i = this.at, a = this.a; this.at = (i + 1) % MAX; this.n = Math.max(this.n || 0, i + 1); a.p0.setXYZ(i, x, y, z); a.v0.setXYZ(i, vx, vy, vz); a.tint.setXYZW(i, (col >> 16 & 255) / 255, (col >> 8 & 255) / 255, (col & 255) / 255, kind); a.span.setXYZW(i, this.t + birth, life, s0, s1); a.phys.setXYZ(i, grav, drag, spin); this.end = Math.max(this.end, this.t + birth + life);
  }
  begin() { if (this.t > this.end) { this.t = 0; this.end = 0; this.at = 0; this.n = 0; } this.fade = 1; this.u.uFade.value = 1; }
  done() { for (const k in this.a) this.a[k].needsUpdate = true; this.g.instanceCount = this.n; this.bits.visible = true; }
  // ---------- the pieces ----------
  lights(dir, c1, c2, long) { const f = v => [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; this.w.c1.value.set(...f(c1)); this.w.c2.value.set(...f(c2)); this.w.uFrom.value = Math.atan2(dir.x * this.size.r - 0, dir.z * this.size.r) / TAU; this.lit = this.long = long; this.rope.visible = true; }
  jet(a, when, tall = 1) { // a tongue of flame just outside the rope. a: which way from the middle
    const { r, cx, cz } = this.size, x = cx + Math.sin(a) * (r + 2.2), z = cz + Math.cos(a) * (r + 2.2);
    for (let i = 0; i < 20; i++) this.put(FLAME, x + rnd(-0.3, 0.3), 0.5, z + rnd(-0.3, 0.3), rnd(-0.9, 0.9), rnd(16, 29) * tall, rnd(-0.9, 0.9), 0, when + i * 0.045, rnd(0.6, 0.9), 1.1, 3.6 * tall, -3, 1.7); for (let i = 0; i < 5; i++) this.put(SPARK, x, 1, z, rnd(-4, 4), rnd(18, 30) * tall, rnd(-4, 4), pick(GOLD), when + rnd(0, 0.6), rnd(0.9, 1.4), 0.22, 0.08, 9, 0.7);
  }
  fountain(x, z, when, long, cols, k = 1) { for (let i = 0; i < 90 * long / 2; i++) this.put(SPARK, x, 0.2, z, rnd(-1.6, 1.6) * k, rnd(7, 11.5) * k, rnd(-1.6, 1.6) * k, pick(cols), when + rnd(0, long), rnd(0.9, 1.4), 0.07 * k, 0.025 * k, 9 * k, 0.5); }
  rocket(x, y, z, when, cols, kind = 'ball', big = 1) { // up it goes, and then it opens
    const up = 0.75, n = kind === 'willow' ? 90 : kind === 'ring' ? 60 : 84, c = pick(cols), c2 = pick(cols); this.put(SPARK, x, 2 * big, z, 0, (y - 2 * big) * 1.5 / (1 - Math.exp(-1.5 * up)), 0, 0xffe2a8, when, up, 0.5 * big, 0.3 * big, 0, 1.5);
    const tilt = rnd(0, 6), T = when + up; for (let i = 0; i < n; i++) { const u = rnd(-1, 1), t = rnd(0, TAU), r = Math.sqrt(1 - u * u), s = big * (kind === 'willow' ? rnd(20, 34) : i % 3 ? rnd(44, 49) : rnd(20, 25)); let d = [r * Math.cos(t), u, r * Math.sin(t)];
      if (kind === 'ring') { const q = i / n * TAU; d = [Math.cos(q) * Math.cos(tilt), Math.sin(q), Math.cos(q) * Math.sin(tilt)]; } this.put(SPARK, x, y, z, d[0] * s, d[1] * s + (kind === 'willow' ? 3 * big : 0), d[2] * s, kind === 'willow' ? pick(GOLD) : i % 3 ? c : c2, T, kind === 'willow' ? rnd(1.9, 2.7) : rnd(1.2, 1.8), 0.85 * big, 0.3 * big, (kind === 'willow' ? 7 : 5) * big, kind === 'willow' ? 1.4 : 2.1); }
    for (let i = 0; i < 3; i++) this.put(DOT, x, y, z, 0, 0, 0, c, T, 0.2, 4 * big, 10 * big, 0, 1); return T;
  }
  shape(word) { // where the lights go to write something
    if (this.shapes.has(word)) return this.shapes.get(word); const c = document.createElement('canvas'), W = c.width = 60 * word.length + 20, H = c.height = 96, g = c.getContext('2d', { willReadFrequently: true }); g.font = '900 104px Figtree, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, W / 2, H / 2 + 4, W - 6); const d = g.getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(Math.round(y) * W + Math.round(x)) * 4 + 3] > 120, l = [];
    for (let y = 2; y < H; y += 5) for (let x = 2; x < W; x += 5) if (on(x, y)) l.push([(x - W / 2) / H, (H / 2 - y) / H, !(on(x - 6, y) && on(x + 6, y) && on(x, y - 6) && on(x, y + 6))]); this.shapes.set(word, l); return l;
  }
  write(word, dir, far, y, tall, when, long, edge, fill) { // numbers in the sky, facing you
    const m = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / m, dz = dir.z / m, cx = dx * far, cz = dz * far, k = 3.4; for (const [a, b, rim] of this.shape(word)) { const x = -dz * a * tall, h = b * tall, z = dx * a * tall; this.put(DOT, cx, y, cz, x * k, h * k, z * k, rim ? edge : fill, when, long * rnd(0.86, 1), tall * 0.036, tall * 0.046, tall * 0.02, k); }
  }
  paper(cols, n, me, when, long, wide = 6.5) { // falling round you, but never right in your face
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = rnd(1.3, wide); this.put(CHIP, me.x + Math.sin(a) * r, rnd(3.6, 7.5), me.z + Math.cos(a) * r, rnd(-0.5, 0.5), rnd(-0.6, 0.2), rnd(-0.5, 0.5), pick(cols), when + rnd(0, long), rnd(4, 5), 0.034, 0.034, 3.2, 2.4, rnd(1.5, 4) * (i % 2 ? 1 : -1)); }
  }
  // ---------- the shows. o: { dir: which way it went, cols: your colours, me: where you stand, small: a backyard } ----------
  four(o) {
    if (!this.level) return; this.begin(); const a = this.way(o.dir); if (o.small) { this.fountain(o.dir.x * 0.8, o.dir.z * 0.8, 0, 1, GOLD, 0.45); this.done(); return; }
    this.lights(this.from(a), 0x2dff8f, 0xf4fff8, 2.4); if (this.level > 1) { [0, -1, 1, -2, 2].forEach(i => this.jet(a + i * 0.085, Math.abs(i) * 0.13, 1 - Math.abs(i) * 0.14)); this.sound.flames(0.05); } this.done();
  }
  six(o) {
    if (!this.level) return; this.begin(); const a = this.way(o.dir), cols = [0xc79bff, 0x7a3cff, 0xffe45c, 0x5ad1ff, 0xff5fa8]; if (o.small) { this.write('6', o.dir, 26, 11, 6, 0, 2.8, 0xffe45c, 0xb07cff); this.sound.shells([this.rocket(o.dir.x * 1.3, 15, o.dir.z * 1.3, 0, cols, 'ball', 0.3)], 0.5); this.done(); return; }
    this.lights(this.from(a), 0x9b4dff, 0xffe45c, 3.2); this.write('6', o.dir, 46, 30, 17, 0.1, 3.3, 0xfff0a0, 0xa86bff);
    if (this.level > 1) { for (let i = 0; i < 12; i++) this.jet(a + i / 12 * TAU, 0.1 + Math.min(i, 12 - i) * 0.09, 1.1); this.sound.flames(0.15); const at = []; for (let i = 0; i < 6; i++) { const b = a + (i % 2 ? 1 : -1) * (0.42 + i * 0.36); at.push(this.rocket(this.size.cx + Math.sin(b) * 84, rnd(40, 58), this.size.cz + Math.cos(b) * 84, 0.15 + i * 0.26, cols, i % 3 === 2 ? 'ring' : 'ball')); } this.sound.shells(at, 0.8); } this.done();
  }
  mark(n, o) { // 50, 100, 150, 200
    if (!this.level) return; this.begin(); const big = n >= 100, up = { x: 0, z: -1 }, k = o.small ? 0.3 : 1, cols = big ? [...GOLD, 0xffffff] : [0xffffff, 0xcfe0ff, ...o.cols], at = []; this.write(String(n), up, o.small ? 26 : 46, o.small ? 11 : 28.5, (big ? 15 : 14) * (o.small ? 0.5 : 1), 0.1, big ? 5 : 3.4, big ? 0xfff3b8 : 0xffffff, big ? 0xffb51e : 0x6fb4ff);
    this.paper(big ? [...GOLD, 0xfff6d8, ...o.cols] : [...o.cols, 0xffffff], this.level > 1 ? big ? 420 : 200 : 90, o.me, 0.2, big ? 2.6 : 1.1); if (!o.small) this.lights(up, big ? 0xffb51e : 0x6fb4ff, 0xffffff, big ? 5.2 : 3);
    if (this.level > 1) {
      for (const s of [-1, 1]) this.fountain(s * 5.5 * (o.small ? 0.7 : 1), -9 * (o.small ? 0.8 : 1), 0.1, big ? 3 : 1.6, big ? GOLD : [0xffffff, 0x9fd0ff], o.small ? 0.4 : 0.75);
      if (!o.small && big) { for (let i = 0; i < 12; i++) this.jet(Math.PI + i / 12 * TAU, 0.2 + (i % 2) * 0.5, 1.25); this.sound.flames(0.2); this.sound.flames(0.7); } const rockets = big ? 9 : 4; for (let i = 0; i < rockets; i++) { const b = Math.PI + (i % 2 ? 1 : -1) * (0.5 + (i >> 1) * 0.42), r = o.small ? 24 : 86; at.push(this.rocket(Math.sin(b) * r, rnd(42, 60) * k, (o.small ? 0 : this.size.cz) + Math.cos(b) * r, 0.3 + i * (big ? 0.36 : 0.4), big ? GOLD : cols, big && i % 2 ? 'willow' : i % 3 === 2 ? 'ring' : 'ball', k)); } this.sound.shells(at, big ? 1 : 0.7);
    } this.done();
  }
  win(o) { // a match won, a hat-trick, and other good news
    if (!this.level) return; this.begin(); const at = [], k = o.small ? 0.3 : 1, r = o.small ? 24 : 84; for (let i = 0; i < (this.level > 1 ? 10 : 4); i++) { const b = i * 2.4 + 0.4; at.push(this.rocket(Math.sin(b) * r, rnd(40, 60) * k, (o.small ? 0 : this.size.cz) + Math.cos(b) * r, i * 0.24, [...o.cols, 0xffc93c, 0xffffff, 0x5ad1ff, 0xff5fa8], ['ball', 'ring', 'willow'][i % 3], k)); } this.paper([...o.cols, 0xffc93c, 0xffffff], this.level > 1 ? 160 : 60, o.me, 0, 1.6); this.sound.shells(at, 0.8); this.done();
  }
  clear() { this.end = this.lit = 0; this.t = 1; this.bits.visible = this.rope.visible = false; }
  way(d) { return Math.atan2(d.x - this.size.cx, d.z - this.size.cz); }
  from(a) { return { x: Math.sin(a), z: Math.cos(a) }; }
  // calm: the next ball is on its way, or a replay is on, so it all goes out
  step(dt, calm, day) {
    if (!this.bits.visible && !this.rope.visible) return; this.t += dt; this.u.uT.value = this.t; this.u.uDay.value = day ? 1 : 0; if (calm) this.fade = Math.max(0, this.fade - dt * 2.5); this.u.uFade.value = this.fade;
    if (this.t > this.end || this.fade <= 0) { this.bits.visible = false; this.t = this.end + 1; } if (this.rope.visible) { this.lit -= dt; const t = this.long - this.lit; this.w.uP.value = t / 0.9; this.w.uA.value = Math.min(1, this.lit * 1.6) * this.fade * (t > 1 ? 0.75 + 0.25 * Math.sin(t * 13) : 1); if (this.lit <= 0 || this.fade <= 0) this.rope.visible = false; }
  }
}
