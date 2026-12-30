// Learn to play: a few small jobs, one at a time, on a sign out in front of you. You only ever get it by asking for it, on the How to play page.
import * as THREE from 'three';
import { FACE } from './style.js';
// o: { scene, or rig if the sign goes where you go, xr(): in a headset, at: [x, y, z, how wide] where the sign goes, sound(), over(): back to the menu }
// A job: { say, sub: what to do (in words, or a function), on: which thing counts, n: how many, go(): start this first, xr: true if it only makes sense in a headset }
export function coach(o) {
  const W = 1000, H = 380, c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const [X, Y, Z, w] = o.at, m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * H / W), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); m.position.set(X, Y, Z); m.rotation.set(Math.atan2(Y - 1.6, (o.from ?? 0) - Z), Math.atan2(-X, (o.from ?? 0) - Z), 0, 'YXZ'); m.renderOrder = 25; m.visible = false; (o.rig || o.scene).add(m);
  const d = document.createElement('div'); d.hidden = true; d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;left:12px;top:max(66px,calc(env(safe-area-inset-top) + 58px));width:min(340px,calc(100vw - 24px));box-sizing:border-box;padding:12px 16px;border-radius:16px;background:rgba(16,21,31,.92);border:2px solid #ffc93c;color:#fff;font:600 16px/1.4 Figtree,system-ui,sans-serif;pointer-events:none;z-index:3'; document.body.append(d);
  let L = null, i = 0, got = 0, wait = 0, shown = '';
  const job = () => L?.[i], sub = j => typeof j.sub === 'function' ? j.sub(o.xr()) : j.sub;
  function draw() {
    const j = job(), last = i >= L.length, top = last ? 'Learn to play' : `Learn to play, ${i + 1} of ${L.length}`, big = last ? 'That is all there is to it' : j.say, small = last ? 'Keep going as long as you like. The menu button gets you out.' : sub(j), n = !last && (j.n || 1) > 1 ? `${Math.min(got, j.n)} of ${j.n}` : '', key = [top, big, small, n, wait > 0].join('|'); if (key === shown) return; shown = key;
    const g = c.getContext('2d'), wrap = (s, y, px, col, weight, gap, most) => { g.font = `${weight} ${px}px ${FACE}`; g.fillStyle = col; let line = '', k = 0; for (const q of s.split(' ')) { if (g.measureText(line + q).width > W - 110 && line && k < most - 1) { g.fillText(line.trim(), 54, y + k++ * gap); line = ''; } line += q + ' '; } g.fillText(line.trim(), 54, y + k * gap, W - 110); };
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(16,21,31,.94)'; g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, 40); g.fill(); g.strokeStyle = wait > 0 ? '#5dffa0' : '#ffc93c'; g.lineWidth = 6; g.stroke(); g.textBaseline = 'middle'; g.textAlign = 'left'; wrap(top, 54, 30, '#ffc93c', 700, 0, 1); wrap(wait > 0 ? `\u2713 ${big}` : big, 116, 58, '#fff', 800, 0, 1); wrap(small, 196, 38, '#d5dbe6', 600, 50, 3); if (n) { g.textAlign = 'right'; g.font = `800 34px ${FACE}`; g.fillStyle = '#ffc93c'; g.fillText(n, W - 54, 54); } t.needsUpdate = true;
    const el = (tag, s, css) => { const e = document.createElement(tag); e.textContent = s; e.style.cssText = css; return e; }; d.replaceChildren(el('div', `${top}${n ? `.  ${n}` : ''}`, 'color:#ffc93c;font-size:13px'), el('b', `${wait > 0 ? '\u2713 ' : ''}${big}`, 'display:block;font-size:20px;margin:2px 0'), el('span', small, ''));
  }
  const C = {
    get on() { return !!L; }, get at() { return i; }, get job() { return job(); },
    begin(list) { L = list.filter(j => !j.xr || o.xr()); i = got = 0; wait = 0; shown = ''; L[0].go?.(); }, // starting a game ends a lesson, so begin() comes round to keep()
    end() { L = null; m.visible = false; d.hidden = true; },
    did(what, n = 1) { const j = job(); if (!j || wait > 0 || j.on !== what) return; got += n; if (got >= (j.n || 1)) { wait = 1.6; o.sound?.(); } shown = ''; },
    // Every frame. play: a game is on, and no menu is in the way.
    tick(dt, play) { if (!L) return; m.visible = play && o.xr(); d.hidden = !play || o.xr(); if (!play) return; if (wait > 0 && (wait -= dt) <= 0) { i++; got = 0; const j = job(); j?.go?.(); if (!j) o.sound?.(); } draw(); },
  };
  return C;
}
