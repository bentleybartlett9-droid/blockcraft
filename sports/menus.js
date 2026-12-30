// The menu pages tennis, baseball, table tennis and darts share, so that they all look and work alike: the first page, the pause page,
// the page where you change what you play with, and the page where you change hands. The last two work in the middle of a game as well.
import * as THREE from 'three';

import { DIM } from './style.js';

const AMBER = '#4d3c17';
// Photos of real things for the menu, each taken once. build(id): the thing itself. o: { w, h, raw: it already stands up straight, tilt: [x, y, z], keep: somebody else needs its parts }
export function photos(renderer, build, o = {}) {
  const R = renderer, pics = {}, w = o.w || 240, h = o.h || 240;
  // The thing on a little stage of its own.
  const pose = id => {
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, w / h, 0.05, 9), g = build(id), up = new THREE.Group(), box = new THREE.Box3();
    if (!o.raw) g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0))); // things you hold point along -z
    up.add(g); up.rotation.set(...(o.tilt || [-0.12, -0.45, -0.2]), 'ZYX'); const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(1, 2, 3); sc.add(up, new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.7), sun); up.updateMatrixWorld(true); box.setFromObject(up).getCenter(cam.position);
    const c = cam.position.clone(), tall = Math.max(box.max.y - box.min.y, (box.max.x - box.min.x) * h / w); cam.position.z = c.z + tall * 0.54 / Math.tan(Math.PI / 18); cam.lookAt(c); return { g, sc, cam, rt: new THREE.WebGLRenderTarget(w, h, { samples: 4 }) };
  };
  // do(): with the stage in front of the camera, and everything put back after
  const on = (q, act) => { const was = [R.getRenderTarget(), R.xr.enabled, R.getClearAlpha(), R.shadowMap.autoUpdate]; R.xr.enabled = false; R.shadowMap.autoUpdate = false; R.setRenderTarget(q.rt); try { return act(); } finally { R.setRenderTarget(was[0]); R.xr.enabled = was[1]; R.setClearAlpha(was[2]); R.shadowMap.autoUpdate = was[3]; } }, draw = q => { R.setClearAlpha(0); R.clear(); R.render(q.sc, q.cam); };
  const pack = q => { q.rt.dispose(); if (!o.keep) q.g.traverse(m => { if (m.isMesh) { m.geometry.dispose(); for (const k of ['map', 'matcap', 'normalMap']) { const t = m.material[k]; t?.dispose(); if (t?.userData.alone) t.image.width = t.image.height = 0; } m.material.dispose(); } }); };
  const print = px => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h), srgb = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const a = ((h - 1 - y) * w + q) * 4, b = (y * w + q) * 4; for (let k = 0; k < 3; k++) im.data[b + k] = srgb(px[a + k] / 255); im.data[b + 3] = px[a + 3]; } x.putImageData(im, 0, 0); return cv; };
  const take = id => { if (pics[id]) return pics[id]; const q = pose(id), px = new Uint8Array(w * h * 4); on(q, () => { draw(q); R.readRenderTargetPixels(q.rt, 0, 0, w, h, px); }); pack(q); return pics[id] = print(px); }; take.has = id => !!pics[id];
  // The same, without making the game wait: the headset gets it ready on the side, and hands the photo over when it is done. One at a time. again(): draw the page once more
  let busy = false; const nap = t => new Promise(r => setTimeout(r, t));
  const slowly = async id => {
    const gl = R.getContext(), q = pose(id), px = new Uint8Array(w * h * 4); try { await Promise.race([on(q, () => R.compileAsync(q.sc, q.cam)), nap(4000)]); const buf = gl.createBuffer();
      const done = on(q, () => { draw(q); R.state.bindFramebuffer(gl.FRAMEBUFFER, R.properties.get(q.rt).__webglFramebuffer); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, px.length, gl.STREAM_READ); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return f; });
      for (let i = 0; i < 300; i++) { await nap(12); const s = gl.clientWaitSync(done, 0, 0); if (s !== gl.TIMEOUT_EXPIRED) break; } gl.deleteSync(done); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(buf); pics[id] = print(px); } finally { pack(q); }
  };
  take.soon = (id, again) => { if (pics[id]) return pics[id]; if (busy) return null; busy = true; setTimeout(() => slowly(id).catch(e => { console.warn('No photo:', e.message); try { take(id); } catch { pics[id] = document.createElement('canvas'); } }).then(() => { busy = false; again(); }), 0); return null; };
  return take;
}
// Fit a picture inside a box, in the middle of it.
export const fit = (g, pic, x, y, w, h) => { const k = Math.min(w / pic.width, h / pic.height), W = pic.width * k, H = pic.height * k; g.drawImage(pic, x + (w - W) / 2, y + (h - H) / 2, W, H); };
// A controller for the left or the right hand, with its letter on. s: how tall.
export function controller(g, side, x, y, s, ink = '#fff', paper = '#0008') {
  const m = side === 'left' ? -1 : 1, k = s / 100; g.save(); g.translate(x, y); g.scale(k, k); g.save(); g.rotate(-0.22 * m); g.fillStyle = ink; g.beginPath(); g.roundRect(-13, 0, 26, 50, 12); g.fill(); g.restore(); g.fillStyle = ink; g.beginPath(); g.ellipse(-3 * m, -17, 33, 31, 0, 0, 7); g.fill(); g.fillStyle = paper; g.beginPath(); g.arc(-3 * m, -17, 24, 0, 7); g.fill();
  g.fillStyle = ink; g.font = '900 38px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(side === 'left' ? 'L' : 'R', -3 * m, -15); g.restore();
}
export const cap = s => s[0].toUpperCase() + s.slice(1);

// o: { gear: { one: 'racket', page: 'racket', list: { id: { name, about, bars } }, cur(), set(id), pic(id): a photo, note, bars: names of the bars },
//      hands(): [{ ask, cur, opts: [[value, name, side]], set(v) }], tilt: true if you can change how it sits in your hand, holding(): which hand, in words }
export function menus(K, o) {
  const PG = K.pages, S = K.S, L = K.look, A = o.gear, M = {}, ink = b => b.on ? '#10151f' : b.main ? L.mainInk : b.red ? '#ffb3bb' : '#fff';
  // A button with a picture down its left side. draw(g, x, y, w, h, ink)
  const card = M.card = (ui, label, sub, x, y, w, h, fn, b = {}) => {
    ui.btn(label, x, y, w, h, fn, { ...b, blank: true }); const c = ink(b), p = b.draw ? Math.min(h * 0.95, w * 0.36) : 0; if (p) b.draw(ui.g, x + 10, y + 8, p - 8, h - 16, c); const X = x + (p ? p + 14 : 24), W = w - (X - x) - 14, size = b.size || Math.min(42, h * 0.36);
    ui.text(label, X, y + h / 2 - (sub ? size * 0.42 : -2), size, c, W, 800); if (sub) ui.text(sub, X, y + h / 2 + size * 0.62, Math.max(24, size * 0.63), b.on || b.main ? c : DIM, W, 600);
  };
  const snap = (g, id, x, y, w, h) => { const q = A.pic.soon(id, () => { if (K.menuOpen()) K.draw(); }); if (q) fit(g, q, x, y, w, h); }, photo = id => (g, x, y, w, h) => snap(g, id, x, y, w, h), gripped = () => (g, x, y, w, h, c) => controller(g, o.hands()[o.hands().length - 1].cur, x + w / 2, y + h / 2, h * 0.92, c, c === '#fff' ? '#0007' : '#fff'), cog = (g, x, y, w, h, c) => { const r = Math.min(w, h) * 0.3; g.save(); g.translate(x + w / 2, y + h / 2); g.fillStyle = c; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-r * 0.22, -r * 1.35, r * 0.44, r * 0.6); } g.beginPath(); g.arc(0, 0, r, 0, 7); g.closePath(); g.moveTo(r * 0.42, 0); g.arc(0, 0, r * 0.42, 0, Math.PI * 2, true); g.fill('evenodd'); g.restore(); };
  const head = M.head = (ui, s, y) => ui.text(s, 44, y, 28, DIM, 1300, 700), line = (ui, list, y, h, gap = 16) => { const w = (1352 - gap * (list.length - 1)) / list.length; list.forEach(([label, sub, fn, b], i) => card(ui, label, sub, 44 + i * (w + gap), y, w, h, fn, b)); };
  const setup = (more = []) => [[cap(A.one), A.list[A.cur()].name, () => K.go(A.page), { draw: photo(A.cur()) }], ['Hands', o.holding(), () => K.go('hands'), { draw: gripped() }], ...more, ['Settings', 'Help and sound', () => K.go('settings'), { draw: cog }]];
  const views = {}, view = url => { const v = views[url] ??= (() => { const i = new Image(); i.onload = () => { i.ok = true; if (K.menuOpen()) K.draw(); }; i.src = url; return i; })(); return v.ok ? v : null; };
  // The first page. p: { title, sub, resume: [label, sub, fn], play, more: [[label, sub, fn, look]], place: [label, sub, fn] }
  M.home = (ui, p) => {
    ui.title(p.title, 84, 76); ui.text(p.sub, 44, 146, 30, DIM, 770, 700); ui.btn(K.me() === 'You' ? 'Add your name' : `Name: ${K.me()}`, 838, 44, 220, 100, () => K.go('who'), { color: AMBER, size: 27 }); K.hero.button(ui, 1072, 44, 324, 100);
    const r = p.resume, a = r ? 108 : 140, b = r ? 88 : 108, c = r ? 126 : 158; let y = r ? 178 : 176; if (r) { card(ui, r[0], r[1], 44, y, 1352, 84, r[2], { color: AMBER, size: 38 }); y += 98; }
    head(ui, 'Play', y + 20); line(ui, p.play, y + 42, a); y += a + 66; head(ui, 'More ways to play', y + 14); line(ui, p.more, y + 36, b); y += b + 60; head(ui, 'Your set-up', y + 14); line(ui, setup([p.place.length > 3 ? [...p.place.slice(0, 3), { draw: (g, x, y2, w, h) => { const v = view(p.place[3]); if (!v) return; const s = Math.max(w / v.width, h * 0.8 / v.height); g.save(); g.beginPath(); g.roundRect(x, y2 + h * 0.1, w, h * 0.8, 10); g.clip(); g.drawImage(v, x + w / 2 - v.width * s / 2, y2 + h / 2 - v.height * s / 2, v.width * s, v.height * s); g.restore(); } }] : p.place]), y + 36, c);
    const w = 326; [['Main menu', () => K.go('sports')], ['How to play', () => K.go('how')], ['Records', () => K.go('records')]].forEach(([l, f], i) => ui.btn(l, 44 + i * (w + 16), 806, w, 84, f, { size: 34 })); card(ui, K.sd.label(), K.sd.sub(), 44 + 3 * (w + 16), 806, w, 84, () => K.sd.show(), { main: true, size: 34 });
    ui.text(K.xr() ? 'In a game, B or Y opens the menu.' : K.touch ? 'In a game, the menu is at the top right.' : 'In a game, Escape opens the menu.', 720, 914, 24, DIM, 1300, 600, 'center');
  };
  // In the middle of a game. p: { title, sub, stand: [fn, what it does], extra: [[label, sub, fn]], again, leave: [label, fn, sub] }
  M.pause = (ui, p) => {
    ui.text(p.title, 44, 70, 62, '#f5f7fb', K.net?.live ? 760 : 1300, 800); if (p.sub) ui.text(p.sub, 44, 146, 38); ui.btn('Carry on', 44, 190, 1352, 120, K.toggle, { main: true, size: 54 });
    head(ui, 'Change while you play', 350); line(ui, setup().map((q, i) => i > 1 ? q : [i ? 'Change hands' : `Change ${A.one}`, ...q.slice(1)]), 374, 170);
    head(ui, 'This game', 588); line(ui, [['Put me back', p.stand[1], () => { p.stand[0](); K.toggle(); }], ['How to play', '', () => K.go('how')], ...(p.extra || [])], 612, 112);
    const [l, f, s] = p.leave, w = p.again ? 668 : 1352; if (p.again) card(ui, 'Start again', 'From the beginning', 44, 776, 668, 112, p.again); card(ui, l, s, 1396 - w, 776, w, 112, f, { red: true });
  };
  const foot = (ui, note, w = 1038) => { K.back(ui); ui.btn(K.paused ? 'Carry on playing' : 'Done', 358, 812, w, 92, K.paused ? K.toggle : () => K.go('home'), { main: true, size: 44 }); if (note) ui.text(note, 44, 146, 30, DIM, 1352); };
  // What you play with.
  let leaf = null, told = null; const LK = o.locks, shut = (kind, id) => !!LK && !LK.open(kind, id), tell = (kind, id) => { told = { key: kind + id, t: K.time }; }, telling = (kind, id) => told?.key === kind + id && K.time - told.t < 6;
  const lock = (g, x, y, s, c = '#ffffffb0') => { g.save(); g.strokeStyle = g.fillStyle = c; g.lineWidth = s * 0.13; g.beginPath(); g.arc(x, y - s * 0.12, s * 0.24, Math.PI, 0); g.lineTo(x + s * 0.24, y + s * 0.05); g.moveTo(x - s * 0.24, y - s * 0.12); g.lineTo(x - s * 0.24, y + s * 0.05); g.stroke(); g.beginPath(); g.roundRect(x - s * 0.36, y, s * 0.72, s * 0.52, s * 0.08); g.fill(); g.restore(); };
  // The line at the foot of the page after a match: what you have just earned.
  M.news = ui => { if (LK?.news.length) ui.text(`New: ${LK.news.join(', ')}. ${LK.news.length > 1 ? 'They are' : 'It is'} yours to use now.`, 720, 921, 27, L.main, 1340, 800, 'center'); };
  M.gear = ui => {
    ui.title(`Pick your ${A.one}`); const every = Object.entries(A.list), per = 12, many = Math.ceil(every.length / per); if (leaf === null || !K.gearSeen) { leaf = many > 1 ? Math.floor(Math.max(0, every.findIndex(([k]) => k === A.cur())) / per) : 0; K.gearSeen = true; }
    foot(ui, A.note, many > 1 ? 640 : 1038); if (many > 1) ui.btn(leaf + 1 < many ? 'More to pick' : 'First page', 1012, 812, 384, 92, () => { leaf = (leaf + 1) % many; }, { size: 38, sub: `Page ${leaf + 1} of ${many}` });
    const L_ = every.slice(leaf * per, leaf * per + per), cols = every.length > 8 ? 3 : 2, rows = many > 1 ? 4 : Math.ceil(L_.length / cols), top = A.note ? 178 : 128, W = (1352 - 14 * (cols - 1)) / cols, H = (796 - top - 12 * (rows - 1)) / rows;
    L_.forEach(([k, b], i) => {
      const x = 44 + (i % cols) * (W + 14), y = top + Math.floor(i / cols) * (H + 12), on = A.cur() === k; if (shut('gear', k)) { ui.btn(b.name, x, y, W, H, () => tell('gear', k), { blank: true }); const g = ui.g, s = Math.min(88, H * 0.62); g.save(); g.globalAlpha = 0.28; if (A.bars) snap(g, k, x + 4, y + 6, 104, H - 12); else snap(g, k, x + 8, y + 8, Math.min(H * 0.95, W * 0.36) - 8, H - 16); g.restore(); const X = x + (A.bars ? 112 : Math.min(H * 0.95, W * 0.36) + 18), hot = telling('gear', k); lock(g, x + (X - x) / 2 - 2, y + H / 2 - 6, s, hot ? L.main : '#ffffffc0'); ui.text(b.name, X, y + 32, 31, '#ffffffa8', W - (X - x) - 12, 800); const w = LK.how('gear', k).split(' or '); w.forEach((q, j) => ui.text(j ? `or ${q}` : q, X, y + 66 + j * 27, 22, hot ? L.main : DIM, W - (X - x) - 12, 700)); return; }
      if (!A.bars) { card(ui, b.name, b.about || (on ? 'In your hand' : ''), x, y, W, H, () => { A.set(k); K.save(); }, { on, draw: photo(k), size: 44 }); return; }
      ui.btn(b.name, x, y, W, H, () => { A.set(k); K.save(); }, { on, blank: true }); const c = on ? L.dark : '#fff', g = ui.g; snap(g, k, x + 4, y + 6, 104, H - 12); ui.text(b.name, x + 112, y + 30, 33, c, W - 120, 800); ui.text(b.about, x + 112, y + 61, 21, on ? c : DIM, W - 118, 600);
      A.bars.forEach((n, q) => { ui.text(n, x + 112, y + 88 + q * 22, 19, on ? c : DIM, 90, 700); for (let z = 0; z < 5; z++) { g.fillStyle = z < b.bars[q] ? (on ? L.dark : L.main) : on ? '#0003' : '#ffffff2b'; g.fillRect(x + 200 + z * 44, y + 82 + q * 22, 38, 12); } });
    });
  };
  // Where to play. p: { ask, list: { id: [name, about, need] }, cur, set(id), pic(id): address of a picture }
  M.places = (ui, p) => {
    ui.title(p.ask); K.back(ui); ui.btn('Done', 358, 812, 1038, 92, () => K.go('home'), { main: true, size: 44 }); const L_ = Object.entries(p.list), cols = L_.length > 6 ? 3 : 2, rows = Math.ceil(L_.length / cols), top = 130, W = (1352 - 16 * (cols - 1)) / cols, H = Math.min(330, (796 - top - 14 * (rows - 1)) / rows);
    L_.forEach(([k, [name, about]], i) => { const x = 44 + (i % cols) * (W + 16), y = top + Math.floor(i / cols) * (H + 14), on = p.cur === k, no = shut('place', k), g = ui.g, bar = H > 240 ? 92 : 78; ui.btn(name, x, y, W, H, no ? () => tell('place', k) : () => { p.set(k); K.save(); }, { on, blank: true }); const v = view(p.pic(k)); g.save(); g.beginPath(); g.roundRect(x + 6, y + 6, W - 12, H - bar - 6, 12); g.clip(); if (v) { const s = Math.max((W - 12) / v.width, (H - bar - 6) / v.height); if (no) { g.globalAlpha = 0.3; } g.drawImage(v, x + W / 2 - v.width * s / 2, y + 6 + (H - bar - 6) / 2 - v.height * s / 2, v.width * s, v.height * s); g.globalAlpha = 1; } g.restore(); if (no) lock(g, x + W / 2, y + (H - bar) / 2 - 10, 76, telling('place', k) ? L.main : '#ffffffd0'); const c = on ? '#10151f' : '#fff'; ui.text(name, x + 22, y + H - bar + 27, 34, c, W - 40, 800); ui.text(no ? LK.how('place', k) : about, x + 22, y + H - bar + 60, 23, on ? c : no && telling('place', k) ? L.main : DIM, W - 40, 600); });
  };
  // Which hand it is in, which side you stand, and how it sits in your hand.
  M.hands = ui => {
    ui.title('Hands'); const Q = o.hands(), h = Q.length > 1 ? 186 : o.tilt ? 330 : 420; let y = 170; foot(ui, 'You can swap at any time, even in the middle of a game.');
    for (const q of Q) { head(ui, q.ask, y + 26); q.opts.forEach(([v, name, side], i) => { const on = q.cur === v; card(ui, name, on ? 'This one now' : 'Tap to swap', 44 + i * 684, y + 54, 668, h, () => { q.set(v); K.save(); }, { on, size: 46, draw: q.stance ? null : (g, x, yy, w, H, c) => controller(g, side || v, x + w / 2, yy + H / 2, Math.min(H * 0.9, 210), c, on ? '#fff' : '#0007') }); }); y += h + 74; }
    if (o.tilt) ui.row(y + 14, `${cap(A.one)} angle`, [[-5, 'Tip it back'], [0, `${S.tilt || 0}°, reset`], [5, 'Tip it forward']], null, v => { S.tilt = v ? Math.min(40, Math.max(-40, (S.tilt || 0) + v)) : 0; });
  };
  PG[A.page] = M.gear; PG.hands = M.hands; return M;
}
