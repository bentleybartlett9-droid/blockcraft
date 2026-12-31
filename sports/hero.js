// Your player: who you look like in every sport. You pick a person, a shirt, trousers and a hat, and see them standing there before you play.
// The figure stands on a little stage of its own and is drawn into a window on the menu.
import * as THREE from 'three';
import { loadPeople, Squad } from '../cricket/players.js';
import * as Users from '../cricket/saves.js';
import { STARS } from '../cricket/stars.js';

export const WHO = ['fielder1', 'fielder5', 'fielder6', 'bowler', 'fielder3', 'spinner', 'fielder4', 'umpire', 'tarrant', 'louis', 'hartley'];
export const SHIRTS = [0x2f6fe0, 0xd8342a, 0x1f8a4c, 0xf4c430, 0xe8752a, 0x7a3fd0, 0xe85a9b, 0x22b3b0, 0xf4f4f0, 0x1b1e25], PANTS = [0x101f42, 0x15171c, 0xf0f0ec, 0xb9a47c, 0x6b7280, 0x5a2f1a, 0x1f5a38, 0x7a1d26, 0x2f6fe0, 0x8aa3ba], TRIMS = [0xd9f542, 0xffffff, 0x15171c, 0xffc93c, 0xd8342a, 0x3fa7ff, 0x37b0a0, 0xff8a2b, 0xe85a9b, 0x7a3fd0], HATS = [null, 0xffffff, 0x15171c, 0x2f6fe0, 0xd8342a, 0x1f8a4c, 0xf4c430, 0xe8752a, 0x7a3fd0, 0xe85a9b];
const NEW = { who: 'fielder1', shirt: SHIRTS[0], pants: PANTS[0], trim: TRIMS[0], hat: 0xffffff }, key = () => { const id = Users.users().find(u => u.on)?.id; return 'sportsPlayer' + (id ? ':' + id : ''); };
export const lookOf = id => { try { const l = { ...NEW, ...JSON.parse(localStorage.getItem('sportsPlayer' + (id ? ':' + id : '')) || '{}') }; if (!WHO.includes(l.who)) l.who = NEW.who; return l; } catch { return { ...NEW }; } };
export const myLook = () => lookOf(Users.users().find(u => u.on)?.id);
export const CLOTHES = [['Shirt', SHIRTS, 'shirt'], ['Trousers', PANTS, 'pants'], ['Stripes', TRIMS, 'trim'], ['Hat', HATS, 'hat']];
const light = c => { const q = new THREE.Color(c); return q.r * 0.3 + q.g * 0.6 + q.b * 0.1 > 0.3; };
export const FITTED = new Set(['fielder3']); // their hair is made to go under a cap, so they always wear one
export const hatOf = l => l.hat === null && !FITTED.has(l.who) ? false : undefined;
export const kitOf = l => ({ shirt: l.shirt, pants: l.pants, trim: l.trim, cap: l.hat ?? 0xffffff, ink: light(l.shirt) ? '#15202e' : '#ffffff' });
// Everybody a game needs, and the person you have picked.
export const loadWith = list => loadPeople([...new Set([...list, myLook().who])]);
const heads = {}; let headsDone = () => {}; for (const k of WHO) { const i = heads[k] = new Image(); i.onload = () => headsDone(); i.src = new URL(`./heads/${k}.webp`, import.meta.url).href; }

export const bare = k => !!STARS[k]?.BARE;
export const about = k => STARS[k]?.ABOUT || null;
export const pickOne = k => STARS[k] ? { who: k, shirt: STARS[k].KIT.shirt, pants: STARS[k].KIT.pants, trim: STARS[k].KIT.trim } : { who: k, ...(STARS[myLook().who] ? { shirt: NEW.shirt, pants: NEW.pants, trim: NEW.trim } : {}) }; // stars come in their own clothes
const NAMES = { fielder1: 'Jack', fielder5: 'Dave', fielder6: 'Mick', bowler: 'Jai', fielder3: 'Gus', spinner: 'Theo', fielder4: 'Andre', umpire: 'Sami' };
export const nameIt = (k, i) => STARS[k]?.NAME || NAMES[k] || 'Person ' + (i + 1);
export const head = (g, k, x, y, s) => { const i = heads[k]; g.save(); g.beginPath(); g.roundRect(x, y, s, s, 14); g.clip(); g.fillStyle = '#ffffff22'; g.fillRect(x, y, s, s); if (i?.complete && i.naturalWidth) g.drawImage(i, x, y, s, s); g.restore(); };
export const tick = (g, x, y) => { g.fillStyle = '#17a35a'; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 10, y + 1); g.lineTo(x - 3, y + 8); g.lineTo(x + 10, y - 8); g.stroke(); };
export const onHeads = f => { headsDone = f; };
export const wearing = l => { try { localStorage.setItem(key(), JSON.stringify(l)); } catch { /* private window */ } };
// A little stage with its own lights, and a window on the menu that shows it. snap() draws one picture.
export function figureWindow(renderer, panel) {
  const stage = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.5, 20), key1 = new THREE.DirectionalLight(0xfff2dd, 3), rim = new THREE.DirectionalLight(0x9fc4ff, 2.2); key1.position.set(-2, 3.5, 4); rim.position.set(3, 3, -3); stage.add(new THREE.HemisphereLight(0xffffff, 0x6a7080, 1.5), key1, rim); const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.04, 0.06, 48), new THREE.MeshLambertMaterial({ color: 0x2a3242 })); disc.position.y = -0.03; stage.add(disc);
  const rt = new THREE.WebGLRenderTarget(560, 800, { colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', samples: 4 }); rt.isXRRenderTarget = true; const glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, uniforms: { map: { value: rt.texture } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;varying vec2 vUv;void main(){gl_FragColor=texture2D(map,vUv);}' })); glass.renderOrder = 31; glass.visible = false; glass.raycast = () => {}; panel.add(glass);
  const snap = () => { const r = renderer, old = r.getRenderTarget(), xr = r.xr.enabled, c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), ex = r.toneMappingExposure, sh = r.shadowMap.autoUpdate; r.xr.enabled = false; r.shadowMap.autoUpdate = false; r.toneMappingExposure = 1; r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(stage, cam); r.setRenderTarget(old); r.setClearColor(c, a); r.toneMappingExposure = ex; r.shadowMap.autoUpdate = sh; r.xr.enabled = xr; };
  return { stage, cam, rt, glass, disc, snap };
}

// o: { squad(): the game's people. dress(look): put your player in the game. you(squad, look), foe(squad, id): somebody to stand on the stage, a Hitter }
export function hero(K, o) {
  const { stage, cam, rt, glass, disc, snap } = figureWindow(K.renderer, K.panel);
  let squad = null, you = null, foes = {}, foe = null, want = '', busy = null, look = myLook(), t = 0, n = 0, back = 'home', turn = 0, drawn = 0; const H = { look: () => look, WHO, rt, glass, stage, get you() { return you; } };
  const load = async who => { const A = o.squad().assets; if (A.models[who]) return; const q = await loadPeople([who]); Object.assign(A.tex, q.tex); Object.assign(A.models, q.models); };
  const off = h => { if (!h) return; h.p.show(false); h.p.root.removeFromParent(); h.p.squad.players = h.p.squad.players.filter(p => p !== h.p); h.p.paper?.dispose(); h.p.skin?.dispose(); h.p.skin = null; }; H.off = off; H.load = load;
  const crowd = () => { if (!squad) { squad = new Squad(stage, o.squad().assets); squad.blobs.visible = false; } return squad; };
  function remake() { off(you); you = null; if (!o.squad()?.assets.models[look.who]) return; you = o.you(crowd(), look); you.p.print(K.me().slice(0, 12), 7); you.p.show(true); you.t = 9; you.who = look.who; }
  // Put on the clothes, here and in the game.
  async function wear(change) { Object.assign(look, change); wearing(look); const who = look.who; if (!o.squad().assets.models[who]) { busy = who; K.draw(); try { await load(who); } catch { if (look.who === who) { busy = null; look.who = NEW.who; wearing(look); K.draw(); } return; } if (look.who !== who) return; /* they have picked somebody else since */ } busy = null; remake(); o.dress(look); if (K.menuOpen()) K.draw(); } H.wear = wear;
  H.swap = () => { look = myLook(); wear({}); };
  // Show the window on the menu. rect: in the menu's own pixels. id: also show them, standing next to you.
  H.show = (ui, [x, y, w, h], id = null) => {
    const g = ui.g, q = g.createRadialGradient(x + w / 2, y + h * 0.45, 20, x + w / 2, y + h * 0.5, h * 0.62); q.addColorStop(0, '#ffffff38'); q.addColorStop(1, '#00000055'); g.fillStyle = q; g.beginPath(); g.roundRect(x, y, w, h, 18); g.fill(); const pw = 2.3 / ui.MW; glass.position.set((x + w / 2 - ui.MW / 2) * pw, (ui.MH / 2 - y - h / 2) * pw, 0.002); glass.scale.set(w * pw, h * pw, 1); glass.visible = true; cam.aspect = w / h;
    if (!you && !busy) remake(); if (id !== want) { foe?.p.show(false); want = id; foe = id ? foes[id] ??= o.foe(crowd(), id) : null; if (foe) { foe.p.show(true); foe.t = 9; } } if (busy) ui.text('Getting them ready', x + w / 2, y + h - 40, 28, '#fff', w - 20, 600, 'center'); };
  H.hide = () => { glass.visible = false; };
  H.tick = dt => { if (!glass.visible || !K.menuOpen() || !squad) return; t += dt; turn += dt; const two = !!foe, X = two ? 0.37 : 0; for (const [h, x, a] of [[you, -X, two ? 0.32 : Math.sin(turn * 0.7) * 0.9], [foe, X, -0.32]]) if (h && h.p.root.visible) { h.yaw = a; h.p.pos.x = x; h.p.pos.z = 0; h.p.heading = a; }
    const every = K.xr() ? 2 : 1; if (++n % every) return; squad.update(t, K.time, null); for (const h of [you, foe]) if (h && h.p.root.visible) h.pose(t); if (you?.p.root.visible && you.who === look.who && STARS[look.who]?.pose) { you.stick.visible = false; STARS[look.who].pose(you.p.root, o.squad().assets.models[look.who].scene, turn); } t = 0; disc.scale.setScalar(two ? 1 : 0.62); const tall = Math.max(2.1, (two ? 1.62 : 1.05) / cam.aspect), d = 7; cam.fov = 2 * Math.atan(tall / 2 / d) * 180 / Math.PI; cam.position.set(0, 1.35, d); cam.lookAt(0, tall / 2 - 0.12, 0); cam.updateProjectionMatrix(); snap(); drawn++; };
  H.snap = snap; H.cam = cam; H.drawn = () => drawn;
  // Everybody's portrait, cut round.
  H.head = head; headsDone = () => { if (K.menuOpen() && glass.visible) K.draw(); };
  // The page where you pick.
  K.pages.you = ui => {
    ui.title('Choose your player'); ui.text(about(look.who) || 'This is you in every sport.', 44, 130, 30, about(look.who) ? '#ff8fd0' : '#fff', 860); WHO.forEach((k, i) => { const x = 44 + (i % 6) * 146, y = 160 + (i / 6 | 0) * 184, on = look.who === k; ui.btn(nameIt(k, i), x, y, 136, 174, () => wear(pickOne(k)), { on, blank: true, ring: on }); H.head(ui.g, k, x + 7, y + 10, 122); ui.text(nameIt(k, i), x + 68, y + 154, 27, on ? '#0b1638' : '#fff', 128, 900, 'center'); if (on) tick(ui.g, x + 114, y + 24); }); const bareheaded = you && you.p.meshes.every(m => !/Cap|Gear/.test(m.userData.slot));
    if (STARS[look.who]?.BARE) ui.text('Louis wears his own coat. No clothes needed.', 44, 640, 34, '#fff', 860); else CLOTHES.forEach(([n, L, p], r) => { const y = 536 + r * 66; ui.text(n, 44, y + 28, 30, '#fff', 150); if (p === 'hat' && bareheaded) { ui.text('No hat fits over that hair.', 204, y + 28, 28, '#e4e9f2', 690); return; } L.forEach((c, i) => (p !== 'hat' || c !== null || !FITTED.has(look.who)) && ui.btn(`${n} ${i + 1}`, 204 + i * 71, y, 62, 54, () => wear({ [p]: c }), { color: c === null ? '#00000060' : '#' + c.toString(16).padStart(6, '0'), blank: true, ring: look[p] === c || (p === 'hat' && i === 1 && look.hat === null && FITTED.has(look.who)), thin: true, mark: c === null ? 'No' : '' })); });
    H.show(ui, [940, 44, 456, 752]); ui.text(`You are ${nameIt(look.who, 0)}`, 1168, 88, 40, '#ffc93c', 420, 900, 'center'); K.back(ui, back); ui.btn(`Play as ${nameIt(look.who, 0)}`, 358, 812, 1038, 92, () => K.go(back), { main: true, size: 48 }); };
  H.go = (from = K.page) => { back = from; K.go('you'); };
  // The page before a match: who you are playing, with the two of you standing there. m: { title, list, cur, set, sub, rows: [[name, options, now, set, note]], play, lucky, ofs }
  H.match = (ui, m) => {
    ui.title(m.title); const L = [...[...m.list].sort((a, b) => (a.r ?? m.list.indexOf(a)) - (b.r ?? m.list.indexOf(b))), ...(m.lucky ? [null] : [])], many = L.length > 6, now = m.list.find(f => f.id === m.cur); if (many) { L.forEach((f, i) => { const x = 44 + (i % 3) * 291, y = 124 + Math.floor(i / 3) * 96; if (f) ui.btn(f.name, x, y, 282, 86, () => { m.set(f.id); K.save(); }, { on: m.cur === f.id, size: 32 }); else ui.btn('Surprise me', x, y, 282, 86, m.lucky, { size: 32, color: '#4d3c17' }); }); if (now) ui.text(m.sub(now), 44, 124 + Math.ceil(L.length / 3) * 96 + 20, 30, '#e4e9f2', 864, 600); } else L.forEach((f, i) => { const x = 44 + (i % 2) * 438, y = 124 + (i >> 1) * 122; if (f) ui.btn(f.name, x, y, 426, 112, () => { m.set(f.id); K.save(); }, { on: m.cur === f.id, size: 38, sub: m.sub(f) }); else ui.btn('Surprise me', x, y, 426, 112, m.lucky, { size: 38, color: '#4d3c17', sub: 'Anybody at all, straight away' }); }); let y = many ? 124 + Math.ceil(L.length / 3) * 96 + 56 : 124 + Math.ceil(L.length / 2) * 122 + 14;
    for (const [name, opts, cur, set, note] of m.rows) { ui.text(name, 44, y + 32, 30, '#e4e9f2', 184); const X = 236, w = (908 - X + 8) / opts.length; opts.forEach(([v, l], i) => ui.btn(l, X + i * w, y, w - 8, 62, () => { set(v); K.save(); }, { on: v === cur, size: 28 })); if (note) ui.text(note, X, y + 84, 25, '#d5dcea', 672); y += note ? 108 : 76; }
    ui.btn(`You are ${nameIt(look.who, 0)}. Change your player`, 44, 718, 864, 78, () => H.go(), { size: 36 }); H.show(ui, [930, 124, 466, 672], m.cur); ui.text(K.me(), 930 + 118, 172, 32, '#fff', 200, 800, 'center'); ui.text('v', 1163, 172, 28, '#fff', 40, 700, 'center'); ui.text(m.list.find(f => f.id === m.cur)?.short || m.list.find(f => f.id === m.cur)?.name.split(' ').at(-1) || '', 930 + 348, 172, 32, '#fff', 216, 800, 'center'); K.back(ui); ui.btn(m.go || 'Play', 358, 812, 1038, 92, m.play, { main: true, size: 48 }); };
  // A small picture of you, for a button on the front page.
  H.button = (ui, x, y, w, h) => { ui.btn('Your player', x, y, w, h, () => H.go(), { size: 32, blank: true, ring: true }); H.head(ui.g, look.who, x + 8, y + 8, h - 16); ui.text('YOUR PLAYER', x + h + 4, y + 24, 20, '#fff', w - h - 16, 800); ui.text(nameIt(look.who, 0), x + h + 4, y + 54, 36, '#fff', w - h - 16, 900); ui.text('Tap to change', x + h + 4, y + 82, 20, '#fff', w - h - 16, 600); };
  return K.hero = H;
}
