// The main menu: you stand in the shed with the seven sports up in front of you. Point at one and pull the trigger.
import * as THREE from 'three';
import { boot, tex, canvas, clamp, ease, FAT, FONT } from '../sports/kit.js';
import { room } from '../sports/rooms.js';
import { hero, loadWith, kitOf, hatOf, myLook, head, nameIt, onHeads } from '../sports/hero.js';
import { Squad } from '../cricket/players.js';
import { Hitter } from '../tennis/foe.js';
import { sfx } from '../cricket/audio.js';
import { STORE, pass, cameIn } from '../sports/edition.js';

export const NAME = 'Shed Sports';
const LIST = [['cricket', 'Cricket', 'Real grounds. Real bowlers. Swing for the fence.', '#ffc93c'], ['bowling', 'Bowling', 'Ten pins, big hooks and a very silly telly.', '#ff6a3d'], ['tennis', 'Tennis', 'Clay, grass, hard court. Five rivals to beat.', '#d9f542'], ['baseball', 'Baseball', 'Step up to the plate and send one downtown.', '#ff5a4f'], ['tabletennis', 'Table tennis', 'Quick games, small space, plenty of spin.', '#ff8a2b'], ['darts', 'Darts', '501, round the clock and pub nights with mates.', '#3ed07f'], ['bowls', 'Lawn bowls', 'Curl it in close, or smash them all away.', '#8fd45a']];
const LOOK = { bg: '#1a120b', ink: '#ffffff', main: '#ffc93c', mainInk: '#10151f', soft: '#ffffff24', dark: '#21170e', panel: 'rgba(33,23,14,.97)', line: '#ffc93c', button: '#5a4126' };
const K = boot({ sport: 'hub', side: 'hand', title: NAME, key: 'hub1', look: LOOK, vr: 'Point anywhere here and pull the trigger to come in.', screen: 'Pick a sport. Best in a headset.', fresh: () => ({ hand: 'right', rumble: 1 }) });
const { S, scene, camera, rig } = K; window.__hub = K; const R = { x0: -4.3, x1: 4.3, z0: -5.4, z1: 3.6, h: 3.7 }, EYE = 1.62;

// ---------- the room ----------
const shed = room('shed', R); scene.add(shed); const l = shed.userData.light; scene.add(new THREE.HemisphereLight(l.tint, l.ground, l.hemi)); const sun = new THREE.DirectionalLight(l.tint, l.sun); sun.position.set(...l.from); scene.add(sun); K.renderer.shadowMap.enabled = false;

// ---------- the cards ----------
const cards = [], fit = (g, s, w, px, f, k = 700) => { do g.font = `${k} ${px}px ${f}`; while (g.measureText(s).width > w && (px -= 2) > 12); };
const glowT = tex(256, 256, (g, W) => { const m = 44; for (let i = m; i > 0; i--) { g.fillStyle = `rgba(255,255,255,${0.05 * (1 - i / m)})`; g.beginPath(); g.roundRect(m - (m - i) - 0 + (m - m), i, W - 2 * i, W - 2 * i, 40); g.fill(); } });
// paint(g, W, H, hot). at: how far round to the side, and how high. Every card faces you.
function card(id, w, h, turn, y, r, tint, paint, act) {
  const W = Math.round(w * 860), H = Math.round(h * 860), t = tex(W, H, () => {}); t.generateMipmaps = true; const G = new THREE.Group(), a = turn * Math.PI / 180; G.position.set(Math.sin(a) * r, y, -Math.cos(a) * r); G.rotation.set(0, -a, 0); G.rotateX(Math.atan2(EYE - y, r) * -0.55);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.16, h + 0.16), new THREE.MeshBasicMaterial({ map: glowT, color: tint, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })), face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); back.position.z = -0.012; back.renderOrder = 6; face.renderOrder = 7; G.add(back, face); scene.add(G);
  const c = { id, G, face, back, act, hot: 0, home: G.position.clone(), out: new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), draw() { const g = t.image.getContext('2d'); g.clearRect(0, 0, W, H); g.save(); g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 42); g.clip(); g.textBaseline = 'middle'; paint(g, W, H); g.restore(); g.strokeStyle = '#ffffff24'; g.lineWidth = 3; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, 41); g.stroke(); t.needsUpdate = true; } };
  face.userData.card = c; cards.push(c); c.draw(); return c;
}
const pics = {}, dark = (g, W, H, a = '#232c3b', b = '#141a25') => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); };
let going = null; const off = (k, n) => { if (going) return; K.save(); going = n; for (const c of cards) c.draw(); sfx.cheer?.(0.3, 1); setTimeout(() => { pass(); location.href = `../${k}/`; }, 120); };
LIST.forEach(([k, name, what, tint], i) => {
  const c = card(k, 0.9, 0.66, i < 4 ? (i - 1.5) * 21.6 : (i - 5) * 21.6, i < 4 ? 1.98 : 1.26, 2.5, tint, (g, W, H) => { dark(g, W, H); const p = pics[k]; if (p?.complete && p.naturalWidth) { const s = Math.max(W / p.naturalWidth, H / p.naturalHeight); g.drawImage(p, (W - p.naturalWidth * s) / 2, (H - p.naturalHeight * s) / 2 - H * 0.03, p.naturalWidth * s, p.naturalHeight * s); }
    const q = g.createLinearGradient(0, H * 0.42, 0, H); q.addColorStop(0, 'rgba(12,16,24,0)'); q.addColorStop(0.55, 'rgba(12,16,24,.82)'); q.addColorStop(1, 'rgba(12,16,24,.97)'); g.fillStyle = q; g.fillRect(0, H * 0.42, W, H); g.fillStyle = tint; g.beginPath(); g.roundRect(40, H - 174, 64, 10, 5); g.fill(); g.textAlign = 'left'; g.fillStyle = '#fff'; fit(g, name, W - 80, 88, FAT, 900); g.fillText(name, 38, H - 108); g.fillStyle = '#b6bfd0'; const s = going === name ? 'Here we go' : what; fit(g, s, W - 80, 34, FONT, 600); g.fillText(s, 40, H - 42); }, () => off(k, name));
  const im = pics[k] = new Image(); im.onload = () => c.draw(); im.src = new URL(`./pics/${k}.webp`, import.meta.url).href;
});
const kept = () => { const w = window.__kept; return !w ? 'What is this?' : w.done >= w.all ? 'Saved. Plays without internet' : `Saving to your headset: ${Math.floor(w.done / w.all * 100)}%`; };
const open = p => () => { K.open(p); show(false); };
const you = card('you', 0.62, 1.1, -57, 1.66, 2.42, '#ffc93c', (g, W, H) => { dark(g, W, H); g.textAlign = 'center'; g.fillStyle = '#ffc93c'; g.font = `800 34px ${FONT}`; g.fillText('PLAYING AS', W / 2, 52); g.fillStyle = '#fff'; const n = K.me() === 'You' ? 'Player 1' : K.me(); fit(g, n, W - 50, 68, FAT, 900); g.fillText(n, W / 2, 116); const s = W - 150; head(g, myLook().who, 75, 176, s); g.fillStyle = '#fff'; const m = nameIt(myLook().who, 0); fit(g, m, W - 60, 60, FAT, 900); g.fillText(m, W / 2, 176 + s + 62); g.fillStyle = '#ffc93c'; g.beginPath(); g.roundRect(44, H - 232, W - 88, 176, 24); g.fill(); g.fillStyle = '#10151f'; g.font = `900 52px ${FAT}`; g.fillText('Change', W / 2, H - 170); g.font = `700 36px ${FONT}`; g.fillText('name or player', W / 2, H - 110); }, open('people'));
const small = (id, y, tint, big, sub, act) => card(id, 0.68, 0.33, 57, y, 2.42, tint, (g, W, H) => { dark(g, W, H); g.fillStyle = tint; g.beginPath(); g.roundRect(26, H * 0.26, 10, H * 0.48, 5); g.fill(); g.textAlign = 'left'; g.fillStyle = '#fff'; const b = typeof big === 'function' ? big() : big, s = sub(); fit(g, b, W - 90, 66, FAT, 900); g.fillText(b, 54, H * 0.38); g.fillStyle = '#b6bfd0'; fit(g, s, W - 90, 35, FONT, 600); g.fillText(s, 54, H * 0.72); }, act);
small('showdown', 2.03, '#ff6a3d', 'Showdown', () => K.sd.on ? K.sd.sub() : '1 v 1 across all seven sports', open('showdown')); small('settings', 1.66, '#4fc3ff', 'Settings', () => 'Turning, vibration, your hand', open('settings')); small('about', 1.29, '#3ed07f', 'About', () => kept(), open('about'));
// The name up on top, painted like an old shop sign.
const LOGO = new URL('./logo.webp', import.meta.url).href; { // the sign over the board, and the name on the start page
  const t = new THREE.TextureLoader().load(LOGO); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36 * 663 / 1024), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, map: t })); m.position.set(0, 3.0, -2.64); m.rotation.x = 0.2; m.renderOrder = 7; scene.add(m); K.sign = m;
  const h = document.querySelector('#start h1'); if (h) { const i = new Image(1024, 663); i.src = LOGO; i.alt = NAME; i.style.cssText = 'display:block;width:min(340px,64vw);height:auto;margin:0 auto'; h.replaceChildren(i); } }

// ---------- saved on the headset, or not yet ----------
addEventListener('kept', () => { cards.find(c => c.id === 'about').draw(); if (K.page === 'about' && K.panel.visible) K.draw(); });

// ---------- pages ----------
let squad = null, shown = true, hot = null, was = 'home';
const show = v => { shown = v; K.sign.visible = v; for (const c of cards) c.G.visible = v; if (v) for (const c of cards) c.draw(); };
const home = () => { K.page = 'home'; K.close(); show(true); };
K.pages.home = () => {}; const back = ui => ui.btn('Main menu', 44, 812, 360, 92, home);
K.pages.people = ui => { ui.title('Who is playing?'); const U = K.users.users(); U.forEach((u, i) => ui.btn(u.name, 44 + (i % 2) * 438, 150 + (i >> 1) * 118, 426, 104, () => { if (!u.on) K.swap(u.id); home(); }, { on: u.on, size: 42 })); if (U.length < K.users.MAX_USERS) ui.btn('Add a player', 44 + (U.length % 2) * 438, 150 + (U.length >> 1) * 118, 426, 104, () => K.go('keys'), { size: 38, color: '#4d3c17' }); ui.text('Everyone has their own saves and records, in every sport.', 44, 560, 32, '#e4e9f2', 860); K.hero?.button(ui, 44, 620, 864, 120); K.hero?.show(ui, [940, 44, 456, 752]); back(ui); ui.btn('Pick a sport', 418, 812, 978, 92, home, { main: true, size: 46 }); };
K.pages.settings = ui => { ui.title('Settings'); ui.row(170, 'You play with your', [['right', 'Right hand'], ['left', 'Left hand']], S.hand, v => { S.hand = v; }); ui.row(260, 'Vibration', [[0, 'Off'], [0.5, 'Soft'], [1, 'Normal'], [1.6, 'Strong']], S.rumble, v => { S.rumble = v; }); ui.text('These are for the main menu. Each sport keeps its own hand, vibration and difficulty,', 44, 420, 32); ui.text('on its own Settings page. How you turn is the same everywhere.', 44, 464, 32); back(ui); };
K.pages.about = ui => { ui.title('About'); [`${NAME}. Seven sports in one shed.`, kept() === 'What is this?' ? 'Everything you do is saved in this browser.' : `${kept()}.`, 'Nobody can see your saves. They stay on this headset.', 'Playing with friends goes straight from headset to headset, and needs internet.', 'Made for adults: some of the jokes are about drugs, drink and smoking.', 'People: Microsoft Rocketbox. Hands: WebXR Input Profiles. Ten-pin physics: Rapier. Lettering: Figtree.', 'Voices: Chatterbox, from the VCTK Corpus (CC BY 4.0), and Tarrant as himself.', 'Clear two metres each way before you swing. Mind the telly.'].forEach((s, i) => ui.text(s, 44, 170 + i * 74, 36, i ? '#e4e9f2' : '#ffc93c', 1350, i ? 600 : 800)); back(ui); };
const go0 = K.go; K.go = p => { if (p === 'home') { home(); return; } show(false); go0(p); };

// ---------- pointing ----------
const ray = new THREE.Raycaster(), v = new THREE.Vector3(), faces = cards.map(c => c.face), hit = () => ray.intersectObjects(faces)[0]?.object.userData.card || null, from = h => { h.c.updateWorldMatrix(true, false); ray.ray.origin.setFromMatrixPosition(h.c.matrixWorld); ray.ray.direction.set(0, 0, -1).transformDirection(h.c.matrixWorld); };
const point = c => { if (c === hot) return; hot = c; if (c) { sfx.click(); K.renderer.domElement.style.cursor = 'pointer'; } else K.renderer.domElement.style.cursor = ''; }, press = () => { if (!shown || was !== 'home' || !hot || going) return; sfx.click(); hot.act(); };
for (const h of K.hands) h.c.addEventListener('selectstart', () => { if (!shown) return; from(h); point(hit()); K.buzz(h, 0.5, 30); press(); });
const dom = K.renderer.domElement, at = () => { camera.updateMatrixWorld(true); ray.setFromCamera(K.mouse, camera); point(shown ? hit() : null); }; dom.addEventListener('pointermove', at); dom.addEventListener('pointerdown', () => { at(); press(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !shown) home(); });
function frame() { if (K.xr()) return; const a = camera.aspect, want = Math.max(52, Math.min(100, 2 * Math.atan(Math.tan(53 * Math.PI / 180) / a) * 180 / Math.PI)); camera.fov = want; camera.position.set(0, 1.72, a < 1 ? 0.9 : 0.35); camera.rotation.set(0, 0, 0); camera.updateProjectionMatrix(); }
K.on('resize', frame); K.pages.who = K.pages.people;
let asked = cameIn(); // you pick or make a user on the start page, and come straight in to the main menu. The app has no start page, so there you are asked in here, once
K.on('enter', () => { K.state = 'menu'; frame(); home(); const U = K.users.users(); const ask = U.length > 1 ? 'people' : /^Player \d$/.test(U[0].name) ? 'keys' : ''; if (STORE && ask && !asked && !K.chosen && !K.sd.here) open(ask)(); asked = true; }); K.on('recentre', () => K.stand(0, 0, 0)); K.on('user', () => { for (const c of cards) c.draw(); });
K.on('leave', () => { K.state = 'title'; frame(); });
let t = 0; function tick(dt) {
  t += dt; if (K.xr() && shown) { let c = null; for (const h of K.hands) if (h.src && !c) { from(h); c = hit(); } point(c); }
  for (const c of cards) { const on = shown && c === hot; c.hot += ((on ? 1 : 0) - c.hot) * ease(14, dt); c.G.position.copy(c.home).addScaledVector(c.out, c.hot * 0.13); c.G.scale.setScalar(1 + c.hot * 0.05); c.back.material.opacity = c.hot; } was = K.page;
}

// ---------- in you come ----------
frame(); K.draw(); K.run(tick); onHeads(() => you.draw()); await K.ready();
try { squad = new Squad(scene, await loadWith([])); squad.blobs.visible = false; hero(K, { squad: () => squad, dress: () => you.draw(), you: (q, k) => new Hitter(q, { kind: k.who, kit: kitOf(k), stick: new THREE.Group(), end: 1, cap: hatOf(k) }) }); onHeads(() => { you.draw(); if (!shown) K.draw(); }); if (!shown) K.draw(); } catch (e) { console.warn('No player picker:', e.message); }
