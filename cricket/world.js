// The ground, stadium, crowd, stumps and bat.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildGround, GROUNDS, SUN } from './grounds.js';
import { crowdTexture } from './scenery.js';
import { spent } from '../sports/guard.js';
import { pictures, put } from './baked.js';
import { gentle } from '../sports/soon.js';
import { buildStumps } from './stumps.js';
import { rimFor } from './look.js';
import { FIELD, PITCH, CREASE, STUMP_H } from './physics.js';

const art = await pictures('turf', 'pitch', 'pitch_bumps'), art1 = (name, w, h, paint) => tex(w, h, g => put(art, name, g.canvas, paint)); // painted once, long ago
export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = gentle(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { g, c }; return t;
}
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

export function buildWorld(scene, renderer) {
  const W = { time: { value: 0 }, excite: { value: 0.05 }, call: { value: 0 }, wave: { value: -99 }, hit: { value: new THREE.Vector2(0, 0) } };
  // The sky is drawn once, with layered noise clouds, into a texture: night, day or overcast. Only the one that is up there, and only when it changes: it is a lot of work for a headset.
  const skyArt = (() => {
    const day = { value: 0 }, seed = { value: 0 }, fair = { value: 0 }; let up = ''; const rt = new THREE.WebGLRenderTarget(2048, 1024, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sc = new THREE.Scene(), cloud = new THREE.ShaderMaterial({ depthTest: false, uniforms: { day, seed, fair }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform float day,seed,fair;
        float H(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float N(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z);}
        float F(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*N(p);p=p*2.03+7.1;a*=.5;}return s;}
        void main(){float a=(u.x-.5)*6.28318,e=(u.y-.5)*3.14159;vec3 d=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e));float h=max(d.y,0.);
          vec2 q=d.xz/(h+.12)*1.15+seed;float c=F(vec3(q,3.)),c2=F(vec3(q+vec2(.09,.05),3.));float cov=smoothstep(.53+fair,.74+fair,c)*smoothstep(.0,.16,h);if(day>.5&&day<1.5){vec2 w=vec2(F(vec3(q*1.3,9.)),F(vec3(q*1.3+5.2,9.)))-.5;q=q*.92+w*.75;c=F(vec3(q,3.));c2=F(vec3(q+normalize(vec2(20.,12.))*.13,3.));cov=smoothstep(.525+fair,.60+fair,c)*smoothstep(.015,.15,h);}
          vec3 blue=mix(mix(vec3(.52,.70,.88),vec3(.045,.20,.56),pow(h,.5)),mix(vec3(.44,.64,.86),vec3(.018,.12,.50),pow(h,.40)),step(.01,fair));float thick=smoothstep(.54+fair,.80+fair,c);vec3 cl=mix(vec3(.60,.66,.75),vec3(1.,.995,.98),clamp(.74+(c-c2)*5.5-thick*.55,0.,1.));blue=mix(blue,vec3(.74,.83,.90),exp(-h*13.)*.55);cl=mix(blue,cl,smoothstep(.0,.22,h)*.35+.65);
          vec3 sun=normalize(vec3(20.,30.,12.));float s=max(dot(d,sun),0.);vec3 D=mix(blue,cl,cov*.92)+vec3(1.,.85,.6)*(pow(s,900.)*4.+pow(s,24.)*.16);
          vec3 K=mix(vec3(.10,.085,.10),vec3(.006,.010,.028),smoothstep(0.,.5,h))+vec3(.05,.045,.05)*smoothstep(.45,.8,c)*(1.-h);
                    vec3 G=mix(vec3(.50,.54,.59),vec3(.27,.30,.35),pow(h,.6))*(.62+.75*smoothstep(.25,.75,c2)+(c-c2)*2.2);gl_FragColor=vec4(day>1.5?G:mix(K,D,day),1.);}` });
    for (let i = 0; i < 16; i++) { const q = new THREE.PlaneGeometry(2, 0.125).translate(0, i / 8 - 0.9375, 0), v = q.attributes.uv; for (let j = 0; j < 4; j++) v.setY(j, (i + v.getY(j)) / 16); const m = new THREE.Mesh(q, cloud); m.frustumCulled = false; sc.add(m); } // in sixteen strips, so that the headset can get a picture in between
    return { map: rt.texture, paint(kind, s, clear = 0) { const k = [kind, s, clear].join(); if (k === up) return; up = k; day.value = kind; seed.value = s; fair.value = clear; const old = renderer.toneMapping, xr = renderer.xr.enabled, was = renderer.getRenderTarget(); renderer.xr.enabled = false; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(was); renderer.toneMapping = old; renderer.xr.enabled = xr; } };
  })();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(360, 40, 24), new THREE.MeshBasicMaterial({ map: skyArt.map, side: THREE.BackSide, depthWrite: false })); sky.renderOrder = -5; scene.add(sky);
  const hemi = new THREE.HemisphereLight(0xcfdcff, 0x58783f, 1.7); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.6);
  sun.position.set(14, 30, 6); sun.target.position.set(0, 0, -12); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 2048); /* it covers 22 by 38 metres */ Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 19, bottom: -19, near: 5, far: 70 }); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // Turf: three scales of painted grass, and mowing stripes that lighten or darken with the way you look at them.
  const blades = art1('turf', 1024, 1024, (g, w) => {
    g.fillStyle = '#2c401b'; g.fillRect(0, 0, w, w); g.lineCap = 'round'; const N = 64000;
    for (let i = 0; i < N; i++) { const x = Math.random() * w, y = Math.random() * w, k = i / N, a = Math.random() * 6.283, l = 5 + Math.random() * 10, dry = Math.random() < 0.02, X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l;
      g.strokeStyle = dry ? `hsla(${56 + Math.random() * 14},30%,${32 + k * 14}%,.55)` : `hsla(${86 + Math.random() * 22},${38 + Math.random() * 14}%,${15 + k * 17 + Math.random() * 7}%,.85)`; g.lineWidth = 1 + Math.random() * 1.2;
      g.beginPath(); for (const ox of x < 16 ? [0, w] : x > w - 16 ? [0, -w] : [0]) for (const oy of y < 16 ? [0, w] : y > w - 16 ? [0, -w] : [0]) { g.moveTo(x + ox, y + oy); g.lineTo(X + ox, Y + oy); } g.stroke(); }
  });
  blades.wrapS = blades.wrapT = THREE.RepeatWrapping; blades.anisotropy = 8;
  const macro = tex(256, 256, (g, w) => { const d = g.createImageData(w, w), n = Array.from({ length: 5 }, (_, o) => { const s = 4 << o; return { s, v: Float32Array.from({ length: s * s }, Math.random) }; }); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { let t = 0, a = 0.5; for (const { s, v } of n) { const fx = x / w * s, fy = y / w * s, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, q = fy - j, U = u * u * (3 - 2 * u), Q = q * q * (3 - 2 * q), V = (a, b) => v[(b % s) * s + a % s]; t += a * ((V(i, j) * (1 - U) + V(i + 1, j) * U) * (1 - Q) + (V(i, j + 1) * (1 - U) + V(i + 1, j + 1) * U) * Q); a *= 0.5; } const k = (y * w + x) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = t * 255; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); });
  macro.wrapS = macro.wrapT = THREE.RepeatWrapping; macro.colorSpace = THREE.NoColorSpace;
  const dayU = { value: 0 }, shadeU = { value: null }, mowU = { value: new THREE.Vector2(1, 0) }, dryU = { value: 0 }, sizeU = { value: 200 }, usedU = { value: 1 }, nightU = { value: 0 }, ledU = { value: 0.07 }, adsU = { value: null }, gm = lam(0xffffff, { map: blades });
  gm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMac: { value: macro }, uDay: dayU, uSh: shadeU, uMow: mowU, uDry: dryU, uSize: sizeU, uUsed: usedU, uNight: nightU, uLed: ledU, uAds: adsU });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;uniform sampler2D uMac;uniform float uDay;uniform sampler2D uSh;uniform vec2 uMow;uniform float uDry,uSize,uUsed,uNight,uLed;uniform sampler2D uAds;').replace('#include <map_fragment>', `
      vec2 g=vG.xz;vec3 n1=texture2D(map,g*.72).rgb,n2=texture2D(map,mat2(.8,.6,-.6,.8)*g*.33+.31).rgb;float m1=texture2D(uMac,g*.021).r,m2=texture2D(uMac,g*.13+.4).r,m3=texture2D(uMac,g*.55).r;
      vec3 turf=mix(n1,n2,.4)*(.66+.34*m1+.28*m2+.24*m3)*vec3(1.22,.98,.86)*1.24;turf=mix(vec3(dot(turf,vec3(.3,.6,.1))),turf,.74)*vec3(1.06,1.,.92);
      vec2 vd=normalize(cameraPosition.xz-g+vec2(.001));vec2 w=(g+vec2(0.,10.))*.698+(m2-.5)*.22+(m3-.5)*.12,aw=fwidth(w)+.05,st=(smoothstep(-aw,aw,sin(w))*2.-1.)*uMow;
      turf*=1.+st.x*(.07+.12*vd.y)+st.y*(.06+.10*vd.x);turf=mix(turf,turf*vec3(1.16,1.05,.72),smoothstep(.52,.75,m1)*.4);
      if(uDry>.0){float pt=m1*.55+m2*.45;turf=mix(turf,turf*vec3(1.42,1.06,.55),clamp(uDry*(.35+.75*smoothstep(.42,.66,pt)),0.,1.));turf=mix(turf,vec3(.37,.255,.14)*(.65+.7*m3),uDry*.8*smoothstep(.54,.70,pt+(m3-.5)*.16));}
      float sq=uUsed*smoothstep(12.5,11.,abs(g.x))*smoothstep(13.2,12.,abs(g.y+10.06));turf=mix(turf,turf*vec3(1.17,1.1,.9),sq*.6);
      float strip=smoothstep(.03,.0,abs(fract(g.x/3.06+.5)-.5)-.47);turf*=1.-sq*(1.-strip)*.12;
      // the rest of the square: strips used earlier in the summer, bare at the ends where the bowlers land
      float id=floor(g.x/3.06+.5),hw=fract(sin(id*12.7+3.1)*437.5),al=abs(g.y+10.06),used=step(.5,abs(id))*step(abs(id),3.5)*sq*(abs(id)<1.5?.45:1.)*step(.38,hw)*smoothstep(.0,.05,.5-abs(fract(g.x/3.06+.5)-.5))*smoothstep(11.6,11.2,al)*(.10+.9*smoothstep(10.9,9.2,al)*smoothstep(5.4,8.4,al))*(.2+1.3*m3);
      turf=mix(turf,vec3(.42,.32,.16)*(.75+.5*m3),clamp(used*hw,0.,.75)*uUsed);
      // run-ups, worn from hours of bowling
      float ru=smoothstep(1.,.25,abs(abs(g.x)-.75))*smoothstep(11.4,12.4,al)*smoothstep(25.,15.,al)*(.4+m3);turf=mix(turf,vec3(.36,.29,.14),clamp(ru*.3,0.,.4));
      float shade=texture2D(uSh,(g-vec2(0.,${FIELD.cz.toFixed(3)}))/uSize+.5).r;turf*=mix(vec3(1.),mix(vec3(.36,.43,.52),vec3(1.06,1.03,.96),shade),uDay);
      // under lights: bright and even, a touch brighter in the middle, with the glow of the advertising boards on the grass by the rope
      if(uNight>.0){float rr=length(g-vec2(0.,${FIELD.cz.toFixed(3)}));turf*=mix(1.,mix(1.26,1.0,smoothstep(8.,72.,rr)),uNight);turf=mix(vec3(dot(turf,vec3(.3,.6,.1))),turf,1.-.06*uNight);
        vec2 gq=g-vec2(0.,${FIELD.cz.toFixed(3)});vec3 led=textureLod(uAds,vec2(atan(gq.x,gq.y)*-1.4324,.5),8.).rgb;turf+=led*led*uNight*uLed*smoothstep(60.,67.5,rr)*step(rr,68.2);}
      turf=mix(turf,vec3(dot(turf,vec3(.3,.6,.1))),.10)*mix(vec3(.92,1.,1.12),vec3(.98,1.,.80),uNight);
      diffuseColor.rgb*=turf;`);
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(110, 64), gm); ground.rotation.x = -Math.PI / 2; ground.position.z = FIELD.cz; ground.receiveShadow = true; scene.add(ground);
  { // Real blades beside the pitch, where you stand close enough to see them.
    const n = 8500, p = [], c = [], nn = []; const col = new THREE.Color();
    for (let i = 0; i < n; i++) { const side = Math.random() < 0.5 ? -1 : 1, x = side * (1.52 + Math.pow(Math.random(), 1.35) * 4.8), z = 3.5 - Math.random() * 11, a = Math.random() * 6.28, h = (0.011 + Math.random() * 0.016) * (Math.abs(x) < 1.6 ? 0.8 : 1), w = 0.0022, lx = (Math.random() - 0.5) * 0.02, lz = (Math.random() - 0.5) * 0.02;
      p.push(x - Math.cos(a) * w, 0, z - Math.sin(a) * w, x + Math.cos(a) * w, 0, z + Math.sin(a) * w, x + lx, h, z + lz); const l = 0.2 + Math.random() * 0.1; for (const k of [0.5, 0.5, 1.15]) { col.setHSL(0.24 + Math.random() * 0.04, 0.42, l * k); c.push(col.r, col.g, col.b); } for (let k = 0; k < 3; k++) nn.push(0, 1, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); W.tufts = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); const tufts = new THREE.Mesh(g, W.tufts); scene.add(tufts); W.loose = tufts; W.lighter = () => { tufts.visible = false; };
  }

  // The pitch: rolled clay with cracks, scuffed creases, bowlers' footmarks and grass creeping in at the edges.
  const PW = 1024, PH = 4096, L = 23, WD = 4, HALF = 1.525, pz = z => (z + PITCH / 2 + L / 2) / L * PH, px = x => (x + WD / 2) / WD * PW, mx = PW / WD, mz = PH / L, hm = document.createElement('canvas'); hm.width = PW / 2; hm.height = PH / 2; const hg = hm.getContext('2d'); hg.fillStyle = '#808080'; hg.fillRect(0, 0, PW / 2, PH / 2); hg.scale(0.5, 0.5);
  const pitchTex = art1('pitch', PW, PH, (g, w, h) => {
    const R = Math.random, patch = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.55, `rgba(${col},${a * 0.6})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    g.fillStyle = '#b09f78'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) patch(R() * w, R() * h, 60 + R() * 190, 90 + R() * 330, R() < 0.4 ? '146,124,86' : R() < 0.5 ? '134,138,84' : '208,192,154', 0.12);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,98,62' : '214,196,156'},.028)`; g.fillRect(R() * w, 0, 20 + R() * 90, h); }
    for (let i = 0; i < 16000; i++) { g.strokeStyle = `rgba(${96 + R() * 50},${112 + R() * 34},${56 + R() * 20},${0.1 + R() * 0.2})`; g.lineWidth = 1 + R(); const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 7, y + (R() - 0.5) * 12); g.stroke(); } // the last of the grass, rolled flat
    for (let i = 0; i < 90000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(92,72,42,.17)' : 'rgba(232,216,180,.17)'; const q = 1 + R() * 2.4; g.fillRect(R() * w, R() * h, q, q * (1 + R())); }
    for (let i = 0; i < 9000; i++) { const x = R() * w, e = Math.max(0, HALF - Math.abs(x / mx - WD / 2)) / 3; if (R() > 0.55 - e * 1.6) continue; g.strokeStyle = `rgba(${98 + R() * 40},${112 + R() * 26},58,.4)`; g.lineWidth = 1.3; const y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 8, y + 5 + R() * 12); g.stroke(); }
    // cracks
    const crack = (x, y, a, n, wd) => { const a0 = a; for (let k = 0; k < n; k++) { const l = 8 + R() * 20, X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; for (const [c, col, lw] of [[g, `rgba(74,55,30,${0.42 * Math.min(1, wd)})`, wd], [g, 'rgba(236,220,186,.16)', wd * 0.8], [hg, 'rgba(40,40,40,.8)', wd * 1.6]]) { const o = col.startsWith('rgba(236') ? 1.6 : 0; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x + o, y + o); c.lineTo(X + o, Y + o); c.stroke(); } x = X; y = Y; a += (R() - 0.5) * 0.9 - (a - a0) * 0.35; if (R() < 0.16 && n > 4) crack(x, y, a + (R() < 0.5 ? 1 : -1) * (0.8 + R() * 0.5), Math.floor(n * 0.5), wd * 0.7); } };
    for (let i = 0; i < 46; i++) { const end = R() < 0.7; crack(w * (0.12 + R() * 0.76), end ? pz(R() < 0.5 ? -R() * 4 : -PITCH + R() * 4) : R() * h, (R() < 0.7 ? Math.PI / 2 : 0) + (R() - 0.5) * 0.6, 3 + R() * 8, 0.6 + R() * 1.1); }
    for (let i = 0; i < 70; i++) { const x = px((R() - 0.5) * 0.9), y = pz(-3 - R() * 5 - (R() < 0.25 ? 9 : 0)); patch(x, y, 5 + R() * 4, 8 + R() * 8, '112,86,50', 0.34); }
    // footmarks and batting creases
    for (const [z0, d] of [[0, -1], [-PITCH, 1]]) {
      for (const [x, z, rx, rz, a] of [[0.55, 1.35, 0.5, 0.85, 0.4], [-0.55, 1.35, 0.42, 0.7, 0.3], [0.05, 1.05, 0.55, 0.45, 0.28], [0.5, 2.2, 0.3, 0.8, 0.24], [0.62, 1.5, 0.24, 0.4, 0.38], [-0.6, 1.55, 0.2, 0.36, 0.3]]) patch(px(x * d), pz(z0 + d * z), rx * mx, rz * mz, '116,88,52', a);
      for (let i = 0; i < 240; i++) { const x = px((R() - 0.5) * 1.9), y = pz(z0 + d * (0.7 + R() * 1.7)), a = Math.PI / 2 + (R() - 0.5) * 1.3, l = 4 + R() * 16; g.lineCap = 'round'; g.strokeStyle = R() < 0.6 ? 'rgba(84,62,34,.13)' : 'rgba(228,210,172,.13)'; g.lineWidth = 2 + R() * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); hg.strokeStyle = R() < 0.5 ? 'rgba(60,60,60,.5)' : 'rgba(190,190,190,.5)'; hg.lineWidth = 5; hg.beginPath(); hg.moveTo(x, y); hg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); hg.stroke(); }
    }
    // edges: grass growing in over the clay, blade by blade
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; const eg = (WD / 2 - HALF) * mx; g.fillRect(0, 0, eg, h); g.fillRect(w - eg, 0, eg, h); g.lineCap = 'round';
    for (let i = 0; i < 26000; i++) { const t = R() < 0.12, y = t ? (R() < 0.5 ? 0 : h) : R() * h, lf = R() < 0.5, x = t ? eg + R() * (w - 2 * eg) : lf ? eg : w - eg, a = t ? (y ? -1 : 1) * Math.PI / 2 : lf ? 0 : Math.PI, d = Math.pow(R(), 3) * 22, b = a + (R() - 0.5) * 2.2, l = 4 + R() * 9; g.strokeStyle = `rgba(0,0,0,${0.35 + R() * 0.6})`; g.lineWidth = 1.2 + R() * 1.8; const X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(b) * l, Y + Math.sin(b) * l); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
    // chalk, worn where the feet land
    const chalk = (x, y, ww, hh) => { g.save(); g.beginPath(); g.rect(x, y, ww, hh); g.clip(); g.fillStyle = 'rgba(248,247,240,.93)'; g.fillRect(x, y, ww, hh); for (let i = 0; i < ww * hh / 60; i++) { g.fillStyle = `rgba(160,132,90,${R() * 0.45})`; const q = 1 + R() * 4; g.fillRect(x + R() * ww, y + R() * hh, q * 1.6, q); } g.restore(); };
    for (const [z0, d] of [[0, -1], [-PITCH, 1]]) { const lw = 0.05; chalk(px(-1.32), pz(z0) - lw * mz / 2, 2.64 * mx, lw * mz); chalk(px(-1.83), pz(z0 + d * CREASE) - lw * mz / 2, 3.66 * mx, lw * mz); for (const x of [-1.32, 1.32]) chalk(px(x) - lw * mx / 2, Math.min(pz(z0 + d * CREASE), pz(z0 - d * 1.22)), lw * mx, (CREASE + 1.22) * mz); } // the laws: 2.64 m, 3.66 m and 2.44 m
    // the batters' guard marks, scratched in the crease
    for (const z0 of [0, -PITCH]) for (const x of [-0.11, 0.02]) { const d = z0 ? 1 : -1; g.strokeStyle = 'rgba(84,62,34,.34)'; g.lineWidth = 4; g.beginPath(); g.moveTo(px(x), pz(z0 + d * (CREASE - 0.1))); g.lineTo(px(x + 0.01), pz(z0 + d * (CREASE + 0.16))); g.stroke(); }
  });
  const nmap = art1('pitch_bumps', PW / 2, PH / 2, (g, w, h) => { for (let i = 0; i < 30000; i++) { const q = Math.random() * 255 | 0; hg.fillStyle = `rgba(${q},${q},${q},.13)`; hg.fillRect(Math.random() * PW, Math.random() * PH, 3 + Math.random() * 6, 3 + Math.random() * 8); } const a = hg.getImageData(0, 0, w, h).data, o = g.createImageData(w, h), H = (x, y) => a[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; o.data[k] = 128 - (H(x + 1, y) - H(x - 1, y)) * 0.8; o.data[k + 1] = 128 + (H(x, y + 1) - H(x, y - 1)) * 0.8; o.data[k + 2] = 235; o.data[k + 3] = 255; } g.putImageData(o, 0, 0); }); nmap.colorSpace = THREE.NoColorSpace;
  for (const t of [pitchTex, nmap, blades]) spent(t); hm.width = hm.height = 0;
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(WD, L), lam(0xfcf9ff, { map: pitchTex, normalMap: nmap, transparent: true })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0.012, -PITCH / 2); pitch.receiveShadow = true; pitch.renderOrder = 1; scene.add(pitch);

  // White-ball cricket: a wide line each side, 89 cm from middle stump.
  const wideG = []; for (const z of [0, -PITCH]) for (const x of [-0.89, 0.89]) wideG.push(new THREE.PlaneGeometry(0.03, CREASE).rotateX(-Math.PI / 2).translate(x, 0.016, z + (z ? 1 : -1) * CREASE / 2));
  const wides = new THREE.Mesh(mergeGeometries(wideG), lam(0xdfe8f4, { transparent: true, opacity: 0.8 })); wides.renderOrder = 2; wides.receiveShadow = true; scene.add(wides);

  const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
  
  const dots = [], IN = 27.43, arc = Math.PI * IN, round = 2 * (arc + PITCH); // 30 yards from each middle stump, joined by straight lines: a disc every five yards
  for (let i = 0; i < 46; i++) { let q = i / 46 * round, x, z; if (q < arc) { x = Math.cos(q / IN) * IN; z = Math.sin(q / IN) * IN; } else if ((q -= arc) < PITCH) { x = -IN; z = -q; } else if ((q -= PITCH) < arc) { x = -Math.cos(q / IN) * IN; z = -PITCH - Math.sin(q / IN) * IN; } else { x = IN; z = -PITCH + q - arc; } const d = new THREE.CircleGeometry(0.11, 10); d.rotateX(-Math.PI / 2); dots.push(at(d, x, 0.02, z)); }
  const circle = new THREE.Mesh(mergeGeometries(dots), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(circle);

  const stadium = new THREE.Group(); stadium.position.z = FIELD.cz; scene.add(stadium);
  const ads = tex(2048, 128, () => {}), paintAds = ([a, b, f], rope) => { const g = ads.userData.g; if (rope) { g.fillStyle = '#ece8dc'; g.fillRect(0, 0, 2048, 128); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.6 ? '110,96,70' : '90,110,50'},${Math.random() * 0.12})`; g.fillRect(Math.random() * 2048, Math.random() * 128, 2 + Math.random() * 14, 1 + Math.random() * 4); } for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(70,60,44,.55)'; g.fillRect(i * 128, 0, 3, 128); g.fillStyle = i % 4 ? 'rgba(0,0,0,0)' : '#8c2f34'; g.fillRect(i * 128 + 3, 0, 40, 128); } } else ['CRICKET', 'HOWZAT COLA', 'CRICKET', 'GOOGLY BANK'].forEach((t, i) => { const q = g.createLinearGradient(i * 512, 0, i * 512 + 512, 128); q.addColorStop(0, i % 2 ? b : a); q.addColorStop(1, a); g.fillStyle = q; g.fillRect(i * 512, 0, 512, 128); g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(i * 512 + 40, 128); g.lineTo(i * 512 + 120, 0); g.lineTo(i * 512 + 170, 0); g.lineTo(i * 512 + 90, 128); g.fill(); g.fillStyle = f; g.font = '900 58px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, i * 512 + 270, 67, 420); }); ads.needsUpdate = true; if (cushion) cushion.needsUpdate = true; };
  adsU.value = ads; let cushion = null, rope = null;
  ads.wrapS = THREE.RepeatWrapping; ads.repeat.x = -9;
  const ad = new THREE.Mesh(new THREE.CylinderGeometry(68, 68, 1.1, 90, 1, true), new THREE.MeshBasicMaterial({ map: ads, side: THREE.BackSide })); ad.position.y = 0.55; stadium.add(ad);
  { // boundary cushion
    const c = cushion = ads.clone(); c.repeat.set(-22, 1); const m = new THREE.Mesh(new THREE.LatheGeometry([[FIELD.r - 0.02, 0.01], [FIELD.r + 0.16, 0.27], [FIELD.r + 0.36, 0.01]].map(p => new THREE.Vector2(...p)), 120), lam(0xffffff, { map: c, side: THREE.DoubleSide })); m.position.z = FIELD.cz; scene.add(m); rope = m; }
  // Crowd: each row of seats is one ring showing painted spectators, so 14,000 people cost almost nothing to draw.
  const people = crowdTexture();
  // Sightscreens, big screen, floodlights.
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x0c1226 });
  const sights = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(15, 8.5, 0.4), screenMat); m.position.set(0, 4.25, s * 69.2); stadium.add(m); return m; });
  W.screen = tex(1024, 512, () => {});
  let ground_ = null, theme = [false, false, 1], themed = false;
  let built = ''; W.setGround = id => { const as = id + JSON.stringify(GROUNDS[id].grown || 0) + (GROUNDS[id].sign || ''); if (built === as) return false; built = as; W.ground = id; ground_?.dispose(); paintAds(GROUNDS[id].brand || ['#0d2a6b', '#b3202c', '#ffffff'], GROUNDS[id].club); sights.forEach(m => { m.scale.set(GROUNDS[id].club ? 0.8 : 1, GROUNDS[id].club ? 0.66 : 1, 1); m.position.y = GROUNDS[id].club ? 3.3 : 4.25; }); ground_ = buildGround(id, { tex, people, ads, screenTex: W.screen, time: W.time, excite: W.excite, call: W.call, wave: W.wave, hit: W.hit, turf: { blades, macro }, renderer, tv: W.tv }); scene.add(ground_.group); shadeU.value = ground_.shadow; mowU.value.set(...ground_.mow); dryU.value = ground_.dry; ground.scale.setScalar((GROUNDS[id].wide || 110) / 110); sizeU.value = ground_.size; ad.visible = !GROUNDS[id].fence; FIELD.r = GROUNDS[id].r || 65; { const yard = !!GROUNDS[id].r; rope.visible = circle.visible = !yard; usedU.value = yard ? 0 : 1; sights.forEach(m => { m.visible = !yard; }); } W.setTheme(...theme, true); W.setWear(worn); return true; };

  W.stumps = [0, -PITCH].map(z => buildStumps(scene, z));
  // Day: sun and, for the red ball, a white sightscreen. Night: floodlights.
  W.setTheme = (day, white, dull = 1, same = false) => { // dull < 1: overcast or rain. same: only the ground has changed
    if (!same) themed = true;
    W.stumps.forEach(q => q.style(!white && !GROUNDS[W.ground]?.fence));
    theme = [day, white, dull]; if (themed && GROUNDS[W.ground]) skyArt.paint(day ? (dull < 1 ? 2 : 1) : 0, Object.keys(GROUNDS).indexOf(W.ground) * 7.3 + 1.7, GROUNDS[W.ground].clear); wides.visible = !white; W.tufts.color.setScalar((day ? 1.5 : 1) * dull); sky.material.color.setScalar(dull < 1 ? (day ? 0.55 + dull * 0.45 : dull * 0.8) : 1); dayU.value = day && dull === 1 ? 1 : 0; nightU.value = day ? 0 : dull; ledU.value = GROUNDS[W.ground]?.fence ? 0 : 0.07; ad.material.color.setScalar(day ? 1 : 1.5); rimFor(day, dull); ground_?.theme(day, dull); screenMat.color.set(white ? 0xf2f4f6 : 0x0c1226);
    sun.color.set(day ? 0xfff0d2 : 0xf3f6ff); sun.intensity = (day ? 3.7 : 2.9) * (dull < 1 ? 0.45 : 1); hemi.intensity = day ? 1.45 : 1.6; hemi.color.set(day ? 0xd6e8ff : 0xcfdcff); if (day) sun.position.copy(SUN).add(sun.target.position); else sun.position.set(12, 30, 6);
  };
  // Wear 0..1: the surface dries, darkens and breaks up.
  const SOIL = { mcg: [0.97, 0.97, 0.95], colossus: [0.97, 0.98, 0.93], scg: [0.96, 0.9, 0.8], adelaide: [1, 0.95, 0.85], gabba: [0.93, 0.98, 0.86], arena: [1, 0.96, 0.88], village: [0.84, 0.92, 0.66], hobart: [0.86, 0.95, 0.78], perth: [0.97, 1, 0.9], eden: [0.98, 0.9, 0.78], lords: [0.92, 0.98, 0.8], yard: [0.86, 0.86, 0.62], orroroo: [0.92, 0.99, 0.8], brokenhill: [1, 0.88, 0.74], alps: [0.84, 0.95, 0.74], table: [0.98, 0.97, 0.9], palm: [1, 0.98, 0.9], lahore: [0.98, 0.92, 0.8], fort: [0.96, 0.84, 0.68], delta: [0.86, 0.8, 0.66], kite: [1, 0.92, 0.76], emerald: [0.82, 0.95, 0.68], baobab: [1, 0.86, 0.68] }; let worn = 0; // grey, dry and brown, or a green tinge
  W.setWear = w => { worn = w; const k = SOIL[W.ground] || SOIL.arena; pitch.material.color.setRGB(k[0] * (1 - w * 0.12), k[1] * (1 - w * 0.2), k[2] * (1 - w * 0.3)); };
  return W;
}

