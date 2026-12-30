// The little sign that slides in when you have earned an achievement. It waits until a menu is open, so it never gets in the way of a ball.
import * as THREE from 'three';
import { check } from './awards.js';
import { FACE } from './style.js';
// o: { camera, who(): { id, name }, sport, save(): the open save, sound() }
export function pops(o) {
  const c = document.createElement('canvas'); c.width = 900; c.height = 210; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.14), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.renderOrder = 60; m.visible = false; o.camera.add(m);
  const line = []; let dirty = true, wait = 1.5, left = 0;
  function draw(top, big, small) { const g = c.getContext('2d'), fit = (s, x, y, px, col, w) => { do g.font = `${w} ${px}px ${FACE}`; while (g.measureText(s).width > 680 && (px -= 2) > 14); g.fillStyle = col; g.fillText(s, x, y); }; g.clearRect(0, 0, 900, 210); g.fillStyle = 'rgba(16,21,31,.96)'; g.beginPath(); g.roundRect(4, 4, 892, 202, 48); g.fill(); g.strokeStyle = '#ffc93c'; g.lineWidth = 6; g.stroke(); cup(g, 104, 105, 62, '#ffc93c'); g.textBaseline = 'middle'; g.textAlign = 'left'; fit(top, 196, 50, 30, '#ffc93c', 800); fit(big, 196, 102, 54, '#fff', 800); fit(small, 196, 158, 31, '#b6bfd0', 600); t.needsUpdate = true; }
  return {
    saved() { dirty = true; }, get on() { return left > 0; },
    tick(dt, calm) {
      if (left > 0) { left -= dt; const u = Math.min(1, (4.2 - left) * 4, Math.max(0, left * 4)), wide = o.camera.aspect; m.position.set(0, (wide < 0.9 ? 0.42 : 0.3) + (1 - u) * 0.05, -1.3); m.material.opacity = u; const s = wide < 0.7 ? 0.8 : 1; m.scale.set(s, s, s); if (left <= 0) m.visible = false; return; }
      if (!calm) { wait = Math.max(wait, 0.8); return; } if ((wait -= dt) > 0) return;
      if (dirty) { dirty = false; const u = o.who(); let r; try { r = check(u.id, u.name, o.sport, o.sport === 'hub' ? undefined : o.save()); } catch (e) { console.warn('Achievements:', e.message); return; } if (r.first && r.now.length > 1) line.push(['Achievements', `You already have ${r.now.length}`, 'They are all listed in the main menu']); else for (const [, , a, how] of r.now) line.push(['Achievement', a, how]); wait = 0.5; }
      const q = line.shift(); if (q) { draw(...q); left = 4.2; m.visible = true; o.sound?.(); }
    },
  };
}
export function cup(g, x, y, r, col) { g.save(); g.translate(x, y); g.scale(r / 50, r / 50); g.fillStyle = g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.moveTo(-26, -40); g.lineTo(26, -40); g.quadraticCurveTo(26, 8, 0, 10); g.quadraticCurveTo(-26, 8, -26, -40); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 25, -32); g.quadraticCurveTo(s * 48, -32, s * 40, -14); g.quadraticCurveTo(s * 34, -4, s * 18, -4); g.stroke(); } g.fillRect(-5, 8, 10, 18); g.beginPath(); g.roundRect(-22, 26, 44, 12, 4); g.fill(); g.restore(); }
