// The ground, stadium, crowd, stumps and bat.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildGround, GROUNDS } from './grounds.js';
import { FIELD, PITCH, CREASE, STUMP_H } from './physics.js';

export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { g, c }; return t;
}
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

export function buildWorld(scene, renderer) {
  const W = { time: { value: 0 }, excite: { value: 0.05 } };
  // Both skies are drawn once, with layered noise clouds, into textures.
  const skyTex = [0, 1].map(day => {
    const rt = new THREE.WebGLRenderTarget(2048, 1024, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sc = new THREE.Scene();
    sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { day: { value: day } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform float day;
        float H(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float N(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z);}
        float F(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*N(p);p=p*2.03+7.1;a*=.5;}return s;}
        void main(){float a=(u.x-.5)*6.28318,e=(u.y-.5)*3.14159;vec3 d=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e));float h=max(d.y,0.);
          vec2 q=d.xz/(h+.12)*1.15;float c=F(vec3(q,3.)),c2=F(vec3(q+vec2(.09,.05),3.));float cov=smoothstep(.49,.72,c)*smoothstep(.0,.16,h);
          vec3 blue=mix(vec3(.50,.66,.84),vec3(.085,.24,.56),pow(h,.55));vec3 cl=mix(vec3(.52,.57,.65),vec3(1.),clamp(.55+(c-c2)*7.,0.,1.));
          vec3 sun=normalize(vec3(20.,30.,8.));float s=max(dot(d,sun),0.);vec3 D=mix(blue,cl,cov*.92)+vec3(1.,.85,.6)*(pow(s,900.)*4.+pow(s,24.)*.16);
          vec3 K=mix(vec3(.10,.085,.10),vec3(.006,.010,.028),smoothstep(0.,.5,h))+vec3(.05,.045,.05)*smoothstep(.45,.8,c)*(1.-h);
                    gl_FragColor=vec4(mix(K,D,day),1.);}` })));
    const old = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(null); renderer.toneMapping = old; return rt.texture;
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(360, 40, 24), new THREE.MeshBasicMaterial({ map: skyTex[0], side: THREE.BackSide, depthWrite: false })); sky.renderOrder = -5; scene.add(sky);
  const hemi = new THREE.HemisphereLight(0xcfdcff, 0x58783f, 1.7); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.6);
  sun.position.set(14, 30, 6); sun.target.position.set(0, 0, -12); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 19, bottom: -19, near: 5, far: 70 }); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // Turf: three scales of painted grass, and mowing stripes that lighten or darken with the way you look at them.
  const blades = tex(1024, 1024, (g, w) => {
    g.fillStyle = '#33491f'; g.fillRect(0, 0, w, w); g.lineCap = 'round';
    for (let i = 0; i < 52000; i++) { const x = Math.random() * w, y = Math.random() * w, k = i / 52000, a = (Math.random() - 0.5) * 1.9 - Math.PI / 2, l = 9 + Math.random() * 20, dry = Math.random() < 0.012;
      g.strokeStyle = dry ? `hsla(${52 + Math.random() * 12},38%,${38 + k * 18}%,.75)` : `hsla(${88 + Math.random() * 20},${40 + Math.random() * 14}%,${17 + k * 15 + Math.random() * 7}%,.8)`; g.lineWidth = 1 + Math.random() * 1.3;
      for (const [ox, oy] of [[0, 0], [x > w - 40 ? -w : 0, y < 40 ? w : 0]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5, y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(a + 0.35) * l, y + oy + Math.sin(a + 0.35) * l); g.stroke(); if (!ox && !oy && x < w - 40 && y > 40) break; } }
  });
  blades.wrapS = blades.wrapT = THREE.RepeatWrapping; blades.anisotropy = 8;
  const macro = tex(256, 256, (g, w) => { const d = g.createImageData(w, w), n = Array.from({ length: 5 }, (_, o) => { const s = 4 << o; return { s, v: Float32Array.from({ length: s * s }, Math.random) }; }); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { let t = 0, a = 0.5; for (const { s, v } of n) { const fx = x / w * s, fy = y / w * s, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, q = fy - j, U = u * u * (3 - 2 * u), Q = q * q * (3 - 2 * q), V = (a, b) => v[(b % s) * s + a % s]; t += a * ((V(i, j) * (1 - U) + V(i + 1, j) * U) * (1 - Q) + (V(i, j + 1) * (1 - U) + V(i + 1, j + 1) * U) * Q); a *= 0.5; } const k = (y * w + x) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = t * 255; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); });
  macro.wrapS = macro.wrapT = THREE.RepeatWrapping; macro.colorSpace = THREE.NoColorSpace;
  const dayU = { value: 0 }, shadeU = { value: 1 }, gm = lam(0xffffff, { map: blades });
  gm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMac: { value: macro }, uDay: dayU, uSh: shadeU });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;uniform sampler2D uMac;uniform float uDay,uSh;').replace('#include <map_fragment>', `
      vec2 g=vG.xz;vec3 n1=texture2D(map,g*.72).rgb,n2=texture2D(map,g*.137+.31).rgb;float m1=texture2D(uMac,g*.021).r,m2=texture2D(uMac,g*.13+.4).r;
      vec3 turf=mix(n1,n2,.38)*(.78+.34*m1+.28*m2)*vec3(1.,.94,.98)*1.12;
      vec2 vd=normalize(cameraPosition.xz-g+vec2(.001));float w=g.x*.698,aw=fwidth(w)+.05,st=smoothstep(-aw,aw,sin(w))*2.-1.;
      turf*=1.+st*(.07+.12*vd.y);turf=mix(turf,turf*vec3(1.16,1.05,.72),smoothstep(.52,.75,m1)*.4);
      float sq=smoothstep(12.5,11.,abs(g.x))*smoothstep(13.2,12.,abs(g.y+10.06));turf=mix(turf,turf*vec3(1.17,1.1,.9),sq*.6);
      float strip=smoothstep(.03,.0,abs(fract(g.x/3.06+.5)-.5)-.47);turf*=1.-sq*(1.-strip)*.12;
      vec2 c=g-vec2(0.,-10.)+vec2(20.,8.);float shade=smoothstep(82.5,79.5,length(c));turf*=mix(1.,mix(.50,1.,shade),uDay*uSh);
      diffuseColor.rgb*=turf;`);
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(110, 64), gm); ground.rotation.x = -Math.PI / 2; ground.position.z = FIELD.cz; ground.receiveShadow = true; scene.add(ground);
  { // Real blades beside the pitch, where you stand close enough to see them.
    const n = 5200, p = [], c = [], nn = []; const col = new THREE.Color();
    for (let i = 0; i < n; i++) { const side = Math.random() < 0.5 ? -1 : 1, x = side * (1.5 + Math.pow(Math.random(), 1.6) * 4.2), z = 3.5 - Math.random() * 11, a = Math.random() * 6.28, h = (0.018 + Math.random() * 0.022) * (Math.abs(x) < 1.75 ? 0.7 : 1), w = 0.0035, lx = (Math.random() - 0.5) * 0.02, lz = (Math.random() - 0.5) * 0.02;
      p.push(x - Math.cos(a) * w, 0, z - Math.sin(a) * w, x + Math.cos(a) * w, 0, z + Math.sin(a) * w, x + lx, h, z + lz); const l = 0.2 + Math.random() * 0.1; for (const k of [0.5, 0.5, 1.15]) { col.setHSL(0.24 + Math.random() * 0.04, 0.42, l * k); c.push(col.r, col.g, col.b); } for (let k = 0; k < 3; k++) nn.push(0, 1, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  // The pitch: rolled clay with cracks, scuffed creases, bowlers' footmarks and grass creeping in at the edges.
  const PW = 1024, PH = 4096, L = 23, WD = 3.5, pz = z => (z + PITCH / 2 + L / 2) / L * PH, px = x => (x + WD / 2) / WD * PW, mx = PW / WD, mz = PH / L, hm = document.createElement('canvas'); hm.width = PW / 2; hm.height = PH / 2; const hg = hm.getContext('2d'); hg.fillStyle = '#808080'; hg.fillRect(0, 0, PW / 2, PH / 2); hg.scale(0.5, 0.5);
  const pitchTex = tex(PW, PH, (g, w, h) => {
    const R = Math.random, patch = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.55, `rgba(${col},${a * 0.6})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    g.fillStyle = '#b39a6d'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) patch(R() * w, R() * h, 60 + R() * 190, 90 + R() * 330, R() < 0.5 ? '141,117,76' : '205,184,142', 0.13);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,98,62' : '214,196,156'},.06)`; g.fillRect(R() * w, 0, 4 + R() * 40, h); }
    for (let i = 0; i < 90000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(92,72,42,.17)' : 'rgba(232,216,180,.17)'; const q = 1 + R() * 2.4; g.fillRect(R() * w, R() * h, q, q * (1 + R())); }
    for (let i = 0; i < 9000; i++) { const x = R() * w, e = Math.min(x, w - x) / w; if (R() > 0.5 - e * 0.8) continue; g.strokeStyle = `rgba(${98 + R() * 40},${112 + R() * 26},58,.4)`; g.lineWidth = 1.3; const y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 8, y + 5 + R() * 12); g.stroke(); }
    // cracks
    const crack = (x, y, a, n, wd) => { const a0 = a; for (let k = 0; k < n; k++) { const l = 8 + R() * 20, X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; for (const [c, col, lw] of [[g, `rgba(74,55,30,${0.42 * Math.min(1, wd)})`, wd], [g, 'rgba(236,220,186,.16)', wd * 0.8], [hg, 'rgba(40,40,40,.8)', wd * 1.6]]) { const o = col.startsWith('rgba(236') ? 1.6 : 0; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x + o, y + o); c.lineTo(X + o, Y + o); c.stroke(); } x = X; y = Y; a += (R() - 0.5) * 0.9 - (a - a0) * 0.35; if (R() < 0.16 && n > 4) crack(x, y, a + (R() < 0.5 ? 1 : -1) * (0.8 + R() * 0.5), Math.floor(n * 0.5), wd * 0.7); } };
    for (let i = 0; i < 46; i++) { const end = R() < 0.7; crack(w * (0.12 + R() * 0.76), end ? pz(R() < 0.5 ? -R() * 4 : -PITCH + R() * 4) : R() * h, (R() < 0.7 ? Math.PI / 2 : 0) + (R() - 0.5) * 0.6, 3 + R() * 8, 0.6 + R() * 1.1); }
    for (let i = 0; i < 70; i++) { const x = px((R() - 0.5) * 0.9), y = pz(-3 - R() * 5 - (R() < 0.25 ? 9 : 0)); patch(x, y, 7 + R() * 5, 12 + R() * 10, '112,86,50', 0.4); }
    // footmarks and batting creases
    for (const [z0, d] of [[0, -1], [-PITCH, 1]]) {
      for (const [x, z, rx, rz, a] of [[0.55, 1.35, 0.5, 0.85, 0.55], [-0.55, 1.35, 0.42, 0.7, 0.4], [0.05, 1.05, 0.55, 0.45, 0.35], [0.5, 2.2, 0.3, 0.8, 0.3]]) patch(px(x * d), pz(z0 + d * z), rx * mx, rz * mz, '116,88,52', a);
      for (let i = 0; i < 240; i++) { const x = px((R() - 0.5) * 1.9), y = pz(z0 + d * (0.7 + R() * 1.7)), a = Math.PI / 2 + (R() - 0.5) * 1.3, l = 4 + R() * 16; g.lineCap = 'round'; g.strokeStyle = R() < 0.6 ? 'rgba(84,62,34,.13)' : 'rgba(228,210,172,.13)'; g.lineWidth = 2 + R() * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); hg.strokeStyle = R() < 0.5 ? 'rgba(60,60,60,.5)' : 'rgba(190,190,190,.5)'; hg.lineWidth = 5; hg.beginPath(); hg.moveTo(x, y); hg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); hg.stroke(); }
    }
    // chalk, worn where the feet land
    const chalk = (x, y, ww, hh) => { g.save(); g.beginPath(); g.rect(x, y, ww, hh); g.clip(); g.fillStyle = 'rgba(248,247,240,.93)'; g.fillRect(x, y, ww, hh); for (let i = 0; i < ww * hh / 60; i++) { g.fillStyle = `rgba(160,132,90,${R() * 0.45})`; const q = 1 + R() * 4; g.fillRect(x + R() * ww, y + R() * hh, q * 1.6, q); } g.restore(); };
    for (const [z0, d] of [[0, -1], [-PITCH, 1]]) { const lw = 0.05; chalk(px(-1.32), pz(z0) - lw * mz / 2, 2.64 * mx, lw * mz); chalk(px(-1.62), pz(z0 + d * CREASE) - lw * mz / 2, 3.24 * mx, lw * mz); for (const x of [-1.32, 1.32]) chalk(px(x) - lw * mx / 2, Math.min(pz(z0 + d * CREASE), pz(z0 - d * 0.75)), lw * mx, (CREASE + 0.75) * mz); }
    // ragged, see-through edges
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 15000; i++) { const s = R() < 0.5, e = Math.pow(R(), 2.2) * 62, y = R() * h; g.fillStyle = `rgba(0,0,0,${0.2 + R() * 0.5})`; g.beginPath(); g.ellipse(s ? e : w - e, y, 1.5 + R() * 4, 3 + R() * 9, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 2600; i++) { const t = R() < 0.5, e = Math.pow(R(), 1.8) * 80; g.beginPath(); g.ellipse(R() * w, t ? e : h - e, 3 + R() * 6, 3 + R() * 8, 0, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
  });
  const nmap = tex(PW / 2, PH / 2, (g, w, h) => { for (let i = 0; i < 30000; i++) { const q = Math.random() * 255 | 0; hg.fillStyle = `rgba(${q},${q},${q},.13)`; hg.fillRect(Math.random() * PW, Math.random() * PH, 3 + Math.random() * 6, 3 + Math.random() * 8); } const a = hg.getImageData(0, 0, w, h).data, o = g.createImageData(w, h), H = (x, y) => a[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; o.data[k] = 128 - (H(x + 1, y) - H(x - 1, y)) * 0.8; o.data[k + 1] = 128 + (H(x, y + 1) - H(x, y - 1)) * 0.8; o.data[k + 2] = 235; o.data[k + 3] = 255; } g.putImageData(o, 0, 0); }); nmap.colorSpace = THREE.NoColorSpace;
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(WD, L), lam(0xffffff, { map: pitchTex, normalMap: nmap, transparent: true })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0.012, -PITCH / 2); pitch.receiveShadow = true; pitch.renderOrder = 1; scene.add(pitch);

  const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
  
  const dots = []; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; const d = new THREE.CircleGeometry(0.13, 8); d.rotateX(-Math.PI / 2); dots.push(at(d, Math.sin(a) * 27, 0.02, FIELD.cz + Math.cos(a) * 32)); }
  scene.add(new THREE.Mesh(mergeGeometries(dots), new THREE.MeshBasicMaterial({ color: 0xffffff })));

  const stadium = new THREE.Group(); stadium.position.z = FIELD.cz; scene.add(stadium);
  const ads = tex(2048, 128, g => { const a = [['MIDDLE STUMP', '#0d2a6b', '#ffc93c'], ['HOWZAT COLA', '#b3202c', '#fff'], ['SILLY POINT TYRES', '#111', '#5fe08a'], ['GOOGLY BANK', '#f2b705', '#1b1b1b'], ['NIGHTWATCH TEA', '#0b6e4f', '#fff']]; a.forEach(([t, b, f], i) => { g.fillStyle = b; g.fillRect(i * 409.6, 0, 410, 128); g.fillStyle = f; g.font = '900 46px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, i * 409.6 + 205, 66, 380); }); });
  ads.wrapS = THREE.RepeatWrapping; ads.repeat.x = -9;
  const ad = new THREE.Mesh(new THREE.CylinderGeometry(68, 68, 1.1, 90, 1, true), new THREE.MeshBasicMaterial({ map: ads, side: THREE.BackSide })); ad.position.y = 0.55; stadium.add(ad);
  { // boundary cushion
    const c = ads.clone(); c.repeat.set(-22, 1); c.needsUpdate = true; const m = new THREE.Mesh(new THREE.LatheGeometry([[FIELD.r - 0.02, 0.01], [FIELD.r + 0.16, 0.27], [FIELD.r + 0.36, 0.01]].map(p => new THREE.Vector2(...p)), 120), lam(0xffffff, { map: c, side: THREE.DoubleSide })); m.position.z = FIELD.cz; scene.add(m); }
  // hospitality boxes behind glass
  const boxes = tex(1024, 128, g => { g.fillStyle = '#1b222d'; g.fillRect(0, 0, 1024, 128); for (let i = 0; i < 16; i++) { const lit = Math.random() < 0.7, q = g.createLinearGradient(0, 8, 0, 120); q.addColorStop(0, lit ? '#ffe9bf' : '#53657d'); q.addColorStop(1, lit ? '#9c7c4e' : '#1d2836'); g.fillStyle = q; g.fillRect(i * 64 + 3, 10, 58, 108); g.fillStyle = 'rgba(20,22,30,.85)'; for (let k = 0; k < 3; k++) if (Math.random() < 0.7) { const x = i * 64 + 12 + k * 17; g.fillRect(x, 66, 11, 52); g.beginPath(); g.arc(x + 5, 59, 6, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(i * 64 + 8, 118); g.lineTo(i * 64 + 30, 10); g.lineTo(i * 64 + 40, 10); g.lineTo(i * 64 + 18, 118); g.fill(); } });
  boxes.wrapS = THREE.RepeatWrapping;

  // Crowd: each row of seats is one ring showing painted spectators, so 14,000 people cost almost nothing to draw.
  const people = tex(2048, 512, (g, w, h) => {
    const pick = a => a[Math.floor(Math.random() * a.length)], skins = ['#f0c39c', '#d99f74', '#b97c50', '#8c5836', '#5f3a22', '#e7b48c'], shirts = ['#1f4fd1', '#2f6be0', '#ffc93c', '#f3f3f3', '#dfe5ee', '#c92a3a', '#1d2742', '#3c7d57', '#8e96a8', '#e88b3a', '#6a4a8f', '#243b7a'], hairs = ['#17110d', '#2b1c12', '#4a2f1b', '#7a5a35', '#0d0d10'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 32; i++) {
      const x = i * 64 + 32, y = r * 256, skin = pick(skins), shirt = pick(shirts), up = Math.random() < 0.2, lean = (Math.random() - 0.5) * 5, hy = y + 98 + Math.random() * 10;
      g.save(); g.beginPath(); g.rect(i * 64 + 1, y, 62, 256); g.clip();
      g.fillStyle = shirt; g.beginPath(); g.roundRect(x - 26, hy + 36, 52, 150, 16); g.fill(); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x - 26, hy + 100, 52, 90); g.fillRect(x - 17, hy + 62, 3, 60); g.fillRect(x + 14, hy + 62, 3, 60);
      g.strokeStyle = up ? shirt : skin; g.lineCap = 'round'; g.lineWidth = 11;
      if (up) { g.beginPath(); g.moveTo(x - 21, hy + 48); g.lineTo(x - 24, hy + 2); g.moveTo(x + 21, hy + 48); g.lineTo(x + 24, hy + 4); g.stroke(); g.fillStyle = skin; g.beginPath(); g.arc(x - 24, hy - 9, 7, 0, 7); g.arc(x + 24, hy - 7, 7, 0, 7); g.fill(); }
      else { g.beginPath(); g.moveTo(x - 20, hy + 92); g.lineTo(x - 6, hy + 112); g.moveTo(x + 20, hy + 92); g.lineTo(x + 6, hy + 112); g.stroke(); }
      g.fillStyle = skin; g.fillRect(x - 6 + lean, hy + 24, 12, 16); g.beginPath(); g.ellipse(x + lean, hy + 10, 14, 18, 0, 0, 7); g.fill();
      g.fillStyle = Math.random() < 0.35 ? pick(shirts) : pick(hairs); g.beginPath(); g.ellipse(x + lean, hy + 2, 15, 13, 0, Math.PI, 0); g.fill(); if (Math.random() < 0.3) g.fillRect(x + lean - 16, hy + 1, 32, 4);
      g.fillStyle = 'rgba(30,15,10,.6)'; g.fillRect(x + lean - 7, hy + 9, 4, 3); g.fillRect(x + lean + 3, hy + 9, 4, 3); g.fillRect(x + lean - 4, hy + 19, 8, 2); g.restore();
    }
  });
  people.wrapS = THREE.RepeatWrapping;
  // Sightscreens, big screen, floodlights.
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x0c1226 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(15, 8.5, 0.4), screenMat); m.position.set(0, 4.25, s * 69.2); stadium.add(m); }
  W.screen = tex(1024, 420, () => {});
  let ground_ = null, theme = [false, false, 1];
  W.setGround = id => { if (W.ground === id) return; W.ground = id; ground_?.dispose(); ground_ = buildGround(id, { tex, people, ads, boxes, screenTex: W.screen, time: W.time, excite: W.excite }); scene.add(ground_.group); shadeU.value = ground_.shade; ad.visible = !GROUNDS[id].fence; W.setTheme(...theme); };

  W.stumps = [0, -PITCH].map(z => {
    const G = new THREE.Group(); G.position.z = z; scene.add(G);
    const wood = lam(0xe9a55b), led = lam(0xf4f4f4, { emissive: 0x000000 }), parts = [];
    for (const x of [-0.095, 0, 0.095]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, STUMP_H, 12).translate(0, STUMP_H / 2, 0), wood); s.position.x = x; s.castShadow = true; G.add(s); parts.push(s); }
    for (const x of [-0.048, 0.048]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 8).rotateZ(Math.PI / 2), led); b.position.set(x, STUMP_H + 0.008, 0); G.add(b); parts.push(b); }
    const home = parts.map(p => p.position.clone()); let vel = null;
    return {
      reset() { vel = null; led.emissive.set(0); wood.emissive.set(0); parts.forEach((p, i) => { p.position.copy(home[i]); p.rotation.set(0, 0, 0); }); },
      smash(v) { led.emissive.set(0xff1a1a); wood.emissive.set(0x661000); vel = parts.map((p, i) => ({ v: new THREE.Vector3((Math.random() - 0.5) * 3, i > 2 ? 3 + Math.random() * 2 : 0.8 + Math.random(), v.z * (i > 2 ? 0.2 : 0.07) + Math.random()), w: new THREE.Vector3(Math.sign(v.z) * (3 + Math.random() * 6), 0, (Math.random() - 0.5) * 7) })); },
      update(dt) { if (vel) parts.forEach((p, i) => { const q = vel[i]; q.v.y -= 9.8 * dt; p.position.addScaledVector(q.v, dt); const flat = Math.abs(p.rotation.x) > 1.45; if (!flat || i > 2) { p.rotation.x += q.w.x * dt; p.rotation.z += q.w.z * dt; } if (p.position.y < 0.02) { p.position.y = 0.02; q.v.multiplyScalar(0.6); q.v.y = 0; if (i > 2) q.w.multiplyScalar(0.7); else if (flat) q.w.set(0, 0, 0); } }); },
    };
  });
  // Day: sun and, for the red ball, a white sightscreen. Night: floodlights.
  W.setTheme = (day, white, dull = 1) => { // dull < 1: overcast or rain
    theme = [day, white, dull]; sky.material.map = skyTex[day ? 1 : 0]; sky.material.color.setScalar(dull < 1 ? dull * 0.8 : 1); dayU.value = day && dull === 1 ? 1 : 0; ground_?.theme(day, dull); screenMat.color.set(white ? 0xf2f4f6 : 0x0c1226);
    sun.color.set(day ? 0xfff0d2 : 0xf3f6ff); sun.intensity = (day ? 3.7 : 2.9) * (dull < 1 ? 0.45 : 1); hemi.intensity = day ? 1.45 : 1.3; hemi.color.set(day ? 0xd6e8ff : 0xcfdcff); sun.position.set(day ? 20 : 12, 30, day ? 8 : 6);
  };
  // Wear 0..1: the surface dries, darkens and breaks up.
  W.setWear = w => pitch.material.color.setRGB(1 - w * 0.12, 1 - w * 0.2, 1 - w * 0.3);
  return W;
}

