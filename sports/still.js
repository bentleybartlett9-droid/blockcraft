// Little flat-coloured boxes and panels that never move, drawn together instead of one at a time. It looks the same:
// each keeps its own colour, and only meshes with nothing special about them are taken.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const plain = m => {
  const a = m.material, g = m.geometry?.type;
  return m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && m.visible && !m.children.length && !m.name && !m.renderOrder && !Object.keys(m.userData).length
    && (g === 'BoxGeometry' || g === 'PlaneGeometry') && !Array.isArray(a) && (a.type === 'MeshLambertMaterial' || a.type === 'MeshBasicMaterial')
    && !a.map && !a.alphaMap && !a.emissiveMap && !a.envMap && !a.transparent && a.opacity === 1 && !a.vertexColors && !a.polygonOffset && a.depthTest && a.depthWrite
    && !(a.emissive && a.emissive.getHex()) && !Object.hasOwn(a, 'onBeforeCompile');
};

export function still(G) {
  const alike = new Map();
  for (const m of G.children.filter(plain)) {
    const a = m.material, key = [a.type, a.side, a.toneMapped, a.fog, m.castShadow, m.receiveShadow].join();
    (alike.get(key) ?? alike.set(key, []).get(key)).push(m);
  }
  for (const list of alike.values()) {
    if (list.length < 3) continue;
    const parts = list.map(m => {
      m.updateMatrix(); const q = m.geometry.clone().applyMatrix4(m.matrix), n = q.attributes.position.count, c = m.material.color, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
      q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.deleteAttribute('uv'); return q;
    });
    const a = list[0].material, one = new THREE.Mesh(mergeGeometries(parts), new a.constructor({ vertexColors: true, side: a.side, toneMapped: a.toneMapped, fog: a.fog }));
    one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; G.add(one);
    parts.forEach(q => q.dispose()); for (const m of list) { G.remove(m); m.geometry.dispose(); }
  }
  return G;
}
