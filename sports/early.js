import * as THREE from 'three';
// Everything the headset is about to draw is handed over BEFORE it starts drawing.
// three.js hands over the poses of the players, and any picture that was redrawn, at the moment it gets to them: half way through the frame. On a Quest that can cut the frame
// in two, and now and then everything after the players (stands, trees, scoreboard, menu) was missing for one picture. That was the flashing.
let on = 0, now = 0; const KEYS = ['map', 'alphaMap', 'normalMap', 'emissiveMap', 'lightMap', 'matcap', 'specularMap'];
export function early(renderer, scene) {
  if (!renderer.xr.isPresenting) return; const P = renderer.properties, give = t => { if (t?.image && !t.isRenderTargetTexture && !t.isVideoTexture && t.version > 0 && P.get(t).__version !== t.version) renderer.initTexture(t); };
  on = 0; now++; scene.updateMatrixWorld();
  scene.traverseVisible(o => {
    const s = o.isSkinnedMesh && o.skeleton; if (s && s.early !== now) { if (!s.own) { s.own = s.update; s.update = function () { if (on && this.early === on) return; this.own(); }; } s.own(); if (s.boneTexture === null) s.computeBoneTexture(); give(s.boneTexture); s.early = now; }
    const m = o.material; if (m) for (const q of Array.isArray(m) ? m : [m]) for (const k of KEYS) if (q[k]) give(q[k]);
  }); on = now; // from here until the frame is finished the poses stay as they are
}
export const shown = () => { on = 0; };
// The light on the button you point at. It is a sheet of its own in front of the menu, so pointing never has to draw the whole menu again and send it to the headset.
// Give it the menu, and how big its picture is; then call what comes back with the button, or nothing.
export function lamp(panel, W, H) {
  const { width, height } = panel.geometry.parameters, size = new THREE.Vector2(), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: panel.material.depthTest, depthWrite: false, toneMapped: false, uniforms: { size: { value: size } }, vertexShader: 'varying vec2 at;uniform vec2 size;void main(){at=(uv-.5)*size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 at;uniform vec2 size;void main(){float r=min(18.,min(size.x,size.y)*.5);vec2 q=abs(at)-size*.5+r;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r,w=max(fwidth(d),.001),inside=1.-smoothstep(-w,0.,d),edge=inside*smoothstep(-6.-w,-6.,d);gl_FragColor=vec4(1.,1.,1.,max(inside*.16,edge*.95));}' }));
  m.renderOrder = panel.renderOrder + 1; m.raycast = () => {}; m.frustumCulled = false; const off = () => { m.scale.setScalar(1e-5); size.set(1, 1); }; off(); m.position.z = 0.003; panel.add(m);
  return b => { if (!b) { off(); return; } size.set(b.w, b.h); m.scale.set(b.w / W * width, b.h / H * height, 1); m.position.set(((b.x + b.w / 2) / W - 0.5) * width, (0.5 - (b.y + b.h / 2) / H) * height, 0.003); };
}
