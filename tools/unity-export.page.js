// Runs inside the cricket page (see tools/unity-export.mjs): turns the ground on screen into the Unity port's own model format.
export async function exportGround() {
  const { THREE, scene, camera, renderer } = window.__ex; scene.updateMatrixWorld(true);
  const lights = scene.children.filter(o => o.isHemisphereLight || o.isDirectionalLight), hemi = lights.find(l => l.isHemisphereLight), sun = lights.find(l => l.isDirectionalLight);
  const sunWay = sun.position.clone().sub(sun.target.position).normalize(), shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const patched = m => /shader|uniforms/.test(String(m.onBeforeCompile).replace(/\/\*.*?\*\//g, '').split('{').slice(1).join('{'));
  // The mown grass is drawn by its own shader, so photograph it from above.
  let turf = null, area = 0; scene.traverse(o => { if (!o.isMesh || !String([].concat(o.material)[0].onBeforeCompile).includes('uMow')) return; const b = new THREE.Box3().setFromObject(o), a = (b.max.x - b.min.x) * (b.max.z - b.min.z); if (a > area) { area = a; turf = { o, b }; } });
  const textures = new Map(), groups = new Map(), files = [];
  const group = (tex, cut, tone, wrap, kind = '') => { const k = [tex, cut, tone, wrap, kind].join(); let g = groups.get(k); if (!g) groups.set(k, g = { tex, cut, tone, kind, repeat: wrap, v: [], uv: [], col: [], tri: [] }); return g; };
  const save = async (name, cv, cut) => { const blob = await new Promise(r => cv.toBlob(r, cut ? 'image/png' : 'image/jpeg', 0.92)); await fetch(`/${name}.${cut ? 'png' : 'jpg'}`, { method: 'POST', body: blob }); };
  // The grass goes across as its recipe (the pictures and settings it is painted from), not as a photo: Unity paints it live the same way.
  let grass = null;
  if (turf) {
    const { o, b } = turf, m = [].concat(o.material)[0], sh = { uniforms: {}, vertexShader: '', fragmentShader: '' }; m.onBeforeCompile(sh); const U = sh.uniforms;
    const picture = async (t, file) => { const im = t?.image; if (!im?.width) return false; const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const c = cv.getContext('2d');
      if (im.data) { const px = new Uint8ClampedArray(im.width * im.height * 4), ch = im.data.length / (im.width * im.height), k = im.data instanceof Float32Array ? 255 : 1; for (let i = 0; i < im.width * im.height; i++) { const r = im.data[i * ch] * k; px[i * 4] = r; px[i * 4 + 1] = ch > 1 ? im.data[i * ch + 1] * k : r; px[i * 4 + 2] = ch > 2 ? im.data[i * ch + 2] * k : r; px[i * 4 + 3] = 255; } c.putImageData(new ImageData(px, im.width, im.height), 0, 0); } else c.drawImage(im, 0, 0); const blob = await new Promise(r => cv.toBlob(r, 'image/png')); await fetch('/' + file, { method: 'POST', body: blob }); return true; };
    await picture(m.map, 'blades.png'); await picture(U.uMac.value, 'macro.bytes'); await picture(U.uSh.value, 'shade.bytes'); await picture(U.uAds.value, 'ads.png');
    const n = new THREE.Vector3(0, 1, 0), d = Math.max(0, n.dot(sunWay)) * sun.intensity, l = hemi.color.clone().multiplyScalar(hemi.intensity); l.r += sun.color.r * d; l.g += sun.color.g * d; l.b += sun.color.b * d; l.multiply(m.color).multiplyScalar(1 / Math.PI);
    const y = (b.min.y + b.max.y) / 2, cx = (b.max.x + b.min.x) / 2, cz = (b.max.z + b.min.z) / 2, R = (b.max.x - b.min.x) / 2, v = [cx, y, -cz], tri = [], N = 96;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; v.push(cx + Math.cos(a) * R, y, -cz + Math.sin(a) * R); tri.push(0, 1 + (i + 1) % N, 1 + i); }
    grass = { v, tri, light: [l.r, l.g, l.b], day: U.uDay.value, night: U.uNight.value, dry: U.uDry.value, size: U.uSize.value, used: U.uUsed.value, led: U.uLed.value, mow: [U.uMow.value.x, U.uMow.value.y], cz: (await import('/cricket/physics.js')).FIELD.cz };
  }
  const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && shown(o) && o !== turf?.o) meshes.push(o); });
  const left = [];
  for (const o of meshes) {
    const m = [].concat(o.material)[0], geo = o.geometry, pos = geo.attributes.position; if (!pos) continue;
    if (m.isShaderMaterial || m.depthTest === false || m.map?.isRenderTargetTexture || (m.transparent && m.opacity < 0.5)) { left.push(m.type); continue; }
    geo.computeBoundingSphere(); const box = new THREE.Box3().setFromObject(o), mid = box.getCenter(new THREE.Vector3()), span = box.getSize(new THREE.Vector3());
    if (Math.max(span.x, span.y, span.z) < 1.2 && Math.abs(mid.x) < 3 && mid.z > -23 && mid.z < 3) continue; // stumps, ball, bat: the game puts its own there
    let map = m.map, name = '', wrap = false; const img = map?.image; if (img && (!img.width || !img.height)) map = null;
    const cut = map && (m.transparent || m.alphaTest > 0) ? 1 : 0;
    if (map) { name = textures.get(map); if (!name) { name = 't' + textures.size; textures.set(map, name); const k = Math.min(1, 2048 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k)); const g = cv.getContext('2d'); if (!map.flipY) { g.translate(0, cv.height); g.scale(1, -1); } if (img.data) { const t = document.createElement('canvas'); t.width = img.width; t.height = img.height; t.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0); g.drawImage(t, 0, 0, cv.width, cv.height); } else g.drawImage(img, 0, 0, cv.width, cv.height); await save(name, cv, cut); textures.set(map, name); } wrap = map.wrapS === THREE.RepeatWrapping; map.updateMatrix(); }
    const lit = !m.isMeshBasicMaterial, nor = geo.attributes.normal, colA = m.vertexColors ? geo.attributes.color : null, uvA = geo.attributes.uv;
    const plainWhite = lit && !map && !colA && m.color.r > 0.95 && m.color.g > 0.95 && m.color.b > 0.95 && patched(m) && Math.max(span.x, span.z) > 40;
    const g = group(name, cut, m.toneMapped === false ? 0 : 1, wrap, m.customProgramCacheKey() === 'hill' ? 'hill' : ''), count = o.isInstancedMesh ? o.count : 1, M = new THREE.Matrix4(), I = new THREE.Matrix4(), N3 = new THREE.Matrix3(), p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), ic = new THREE.Color(), light = new THREE.Color(), uvv = new THREE.Vector2();
    for (let i = 0; i < count; i++) {
      M.copy(o.matrixWorld); ic.setRGB(1, 1, 1); if (o.isInstancedMesh) { o.getMatrixAt(i, I); M.multiply(I); if (o.instanceColor) o.getColorAt(i, ic); } N3.getNormalMatrix(M); const base = g.v.length / 3;
      for (let j = 0; j < pos.count; j++) {
        p.fromBufferAttribute(pos, j).applyMatrix4(M); g.v.push(p.x, p.y, -p.z);
        if (uvA && map) { uvv.fromBufferAttribute(uvA, j).applyMatrix3(map.matrix); g.uv.push(uvv.x, uvv.y); } else g.uv.push(0, 0);
        c.copy(m.color).multiply(ic); if (colA) c.multiply(light.fromBufferAttribute(colA, j)); if (plainWhite) c.set('#4f7a32');
        if (lit) { if (nor) n.fromBufferAttribute(nor, j).applyMatrix3(N3).normalize(); else n.set(0, 1, 0); if (m.side === THREE.DoubleSide && n.y < 0) n.negate(); const up = n.y * 0.5 + 0.5, d = Math.max(0, n.dot(sunWay)) * sun.intensity; light.copy(hemi.groundColor).lerp(hemi.color, up).multiplyScalar(hemi.intensity); light.r += sun.color.r * d; light.g += sun.color.g * d; light.b += sun.color.b * d; c.multiply(light.multiplyScalar(1 / Math.PI)); if (m.emissive) c.add(light.copy(m.emissive).multiplyScalar(m.emissiveIntensity)); }
        g.col.push(c.r, c.g, c.b);
      }
      const idx = geo.index, total = idx ? idx.count : pos.count; for (let j = 0; j + 2 < total; j += 3) { const a = idx ? idx.getX(j) : j, b = idx ? idx.getX(j + 1) : j + 1, d = idx ? idx.getX(j + 2) : j + 2; g.tri.push(base + a, base + d, base + b); }
    }
  }
  const round = a => a.map(v => Math.round(v * 1000) / 1000), parts = [...groups.values()].filter(g => g.tri.length).map(g => ({ ...g, v: round(g.v), uv: round(g.uv), col: round(g.col) }));
  await fetch('/ground.json', { method: 'POST', body: JSON.stringify({ exposure: renderer.toneMappingExposure, sky: [0.01, 0.022, 0.07], grass, parts }) });
  return { parts: parts.length, verts: parts.reduce((s, g) => s + g.v.length / 3, 0), tris: parts.reduce((s, g) => s + g.tri.length / 3, 0), textures: textures.size, left: left.length };
}
