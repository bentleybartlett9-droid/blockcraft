// Real-looking ground. The colour is worked out for each spot on the floor from where it is in the world, so it never
// repeats and never goes blurry, however close you get. One small picture of noise does all of it.
import * as THREE from 'three';
const N = 512; let noise = null;
function weave() { // four kinds of noise in one picture: big soft patches, fine grit, short blades, and pebbles
  if (noise) return noise; let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, out = [];
  const layer = (gx, gy) => { const g = Float32Array.from({ length: gx * gy }, R), a = new Float32Array(N * N); for (let y = 0; y < N; y++) { const v = y * gy / N, j = Math.floor(v), t = v - j, q = t * t * (3 - 2 * t), r0 = (j % gy) * gx, r1 = ((j + 1) % gy) * gx; for (let x = 0; x < N; x++) { const u = x * gx / N, i = Math.floor(u), s = u - i, p = s * s * (3 - 2 * s), i0 = i % gx, i1 = (i + 1) % gx; const A = g[r0 + i0] + (g[r0 + i1] - g[r0 + i0]) * p, B = g[r1 + i0] + (g[r1 + i1] - g[r1 + i0]) * p; a[y * N + x] = A + (B - A) * q; } } return a; };
  const sum = L => { const a = new Float32Array(N * N); for (const [gx, gy, k] of L) { const l = layer(gx, gy); for (let i = 0; i < a.length; i++) a[i] += (l[i] - 0.5) * k; } let m = 0, v = 0; for (const x of a) m += x; m /= a.length; for (const x of a) v += (x - m) ** 2; const s = Math.sqrt(v / a.length); for (let i = 0; i < a.length; i++) a[i] = 0.5 + (a[i] - m) / s * 0.19; return a; };
  out.push(sum([[4, 4, 1], [8, 8, 0.6], [16, 16, 0.4], [33, 33, 0.25], [70, 70, 0.14]])); out.push(sum([[96, 96, 0.6], [190, 190, 0.9], [N, N, 1]])); out.push(sum([[150, 34, 1], [256, 60, 1], [60, 60, 0.45]]));
  const p = new Float32Array(N * N).fill(0.5); for (let k = 0; k < 1500; k++) { const x = R() * N, y = R() * N, r = 1 + R() * R() * 3.4, c = R() < 0.5 ? -0.42 : 0.42; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j) / r; if (d < 1) p[((Math.floor(y) + j + N) % N) * N + (Math.floor(x) + i + N) % N] = 0.5 + c * Math.min(1, (1 - d) * 2.2); } } out.push(p);
  const d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = Math.max(0, Math.min(255, out[c][i] * 255)); noise = new THREE.DataTexture(d, N, N); Object.assign(noise, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true }); return noise;
}
// In the recipe: gp is the spot on the floor in metres, far is how far off it is, c is the colour to change and shine is light that bounces off.
// big(m) and fine(m) give four noises, all about 0.5, that repeat every m metres.
const TOOLS = `uniform sampler2D uNoise;varying vec3 vGw;
vec4 big(float m){return texture2D(uNoise,vGw.xz/m);}
vec4 fine(float m){return texture2D(uNoise,mat2(.829,.559,-.559,.829)*vGw.xz/m);}
// lumps: which side of every little bump the sun is on
float lumps(float m,vec2 sun){return fine(m).r-texture2D(uNoise,mat2(.829,.559,-.559,.829)*(vGw.xz+sun)/m).r;}
float edge(float d){float w=max(fwidth(d),.0005);return smoothstep(-w,w,d);}
float inBox(vec2 p,vec2 h){vec2 q=h-abs(p);return min(q.x,q.y);}
vec3 rgb(int h){vec3 s=vec3((h>>16)&255,(h>>8)&255,h&255)/255.;return pow(s,vec3(2.2));}
`;
export function earth(material, name, recipe, uniforms = {}, head = '') {
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms, { uNoise: { value: weave() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvGw=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TOOLS + head).replace('#include <map_fragment>', `#include <map_fragment>
vec3 shine=vec3(0.);{vec2 gp=vGw.xz;vec3 toEye=cameraPosition-vGw;float far=length(toEye);toEye/=far;vec3 c=diffuseColor.rgb;${recipe}
diffuseColor.rgb=max(c,vec3(0.));}`).replace('#include <opaque_fragment>', 'outgoingLight+=shine;\n#include <opaque_fragment>');
  }; material.customProgramCacheKey = () => 'earth-' + name; return material;
}
