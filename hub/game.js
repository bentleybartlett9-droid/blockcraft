// The main menu: you stand in the shed with the seven sports up in front of you. Point at one and pull the trigger.
import * as THREE from 'three';
import { boot, tex, canvas, clamp, ease, FAT, FONT } from '../sports/kit.js';
import { room } from '../sports/rooms.js';
import { hero, loadWith, kitOf, hatOf, myLook, head, nameIt, onHeads } from '../sports/hero.js';
import { Squad } from '../cricket/players.js';
import { Hitter } from '../tennis/foe.js';
import { sfx } from '../cricket/audio.js';
import { STORE, VERSION, pass, waitSign, cameIn } from '../sports/edition.js';
import * as Ed from '../sports/edition.js';
import { party } from '../sports/party.js';
import * as Gd from '../sports/guard.js';
import { lastCrash } from '../sports/guard.js';
import { AWARDS, NAMES, progress } from '../sports/awards.js';
import { cup } from '../sports/pop.js';
import * as B from '../sports/backup.js';
const travel = Ed.travel || ((url, ms = 0) => setTimeout(() => { if (url) location.href = url; else location.reload(); }, ms)); // just after an update a browser can still have the old edition.js

export const NAME = 'Shed Sports';
const LIST = [['cricket', 'Cricket', 'Real grounds. Real bowlers. Swing for the fence.', '#ffc93c'], ['bowling', 'Bowling', 'Ten pins, big hooks and a very silly telly.', '#ff6a3d'], ['tennis', 'Tennis', 'Clay, grass, hard court. Five rivals to beat.', '#d9f542'], ['baseball', 'Baseball', 'Step up to the plate and send one downtown.', '#ff5a4f'], ['tabletennis', 'Table tennis', 'Quick games, small space, plenty of spin.', '#ff8a2b'], ['darts', 'Darts', '501, round the clock and pub nights with mates.', '#3ed07f'], ['bowls', 'Lawn bowls', 'Curl it in close, or smash them all away.', '#8fd45a']];
const LOOK = { bg: '#1a120b', ink: '#ffffff', main: '#ffc93c', mainInk: '#10151f', soft: '#ffffff24', dark: '#21170e', panel: 'rgba(33,23,14,.97)', line: '#ffc93c', button: '#5a4126' };
const K = boot({ sport: 'hub', side: 'hand', title: NAME, key: 'hub1', look: LOOK, vr: 'Point anywhere here and pull the trigger to come in.', screen: 'Pick a sport. Best in a headset.', fresh: () => ({ hand: 'right', rumble: 1 }) });
const { S, scene, camera, rig } = K; window.__hub = K; const R = { x0: -4.3, x1: 4.3, z0: -5.4, z1: 3.6, h: 3.7 }, EYE = 1.62;

// ---------- the room ----------
const shed = room('shed', R); scene.add(shed); const l = shed.userData.light; scene.add(new THREE.HemisphereLight(l.tint, l.ground, l.hemi)); const sun = new THREE.DirectionalLight(l.tint, l.sun); sun.position.set(...l.from); scene.add(sun); K.renderer.shadowMap.enabled = false;

// ---------- the cards ----------
const cards = K.cards = [], fit = (g, s, w, px, f, k = 700) => { do g.font = `${k} ${px}px ${f}`; while (g.measureText(s).width > w && (px -= 2) > 12); };
const glowT = tex(256, 256, (g, W) => { const m = 44; for (let i = m; i > 0; i--) { g.fillStyle = `rgba(255,255,255,${0.05 * (1 - i / m)})`; g.beginPath(); g.roundRect(m - (m - i) - 0 + (m - m), i, W - 2 * i, W - 2 * i, 40); g.fill(); } });
// paint(g, W, H, hot). at: how far round to the side, and how high. Every card faces you.
function card(id, w, h, turn, y, r, tint, paint, act) {
  const W = Math.round(w * 860), H = Math.round(h * 860), t = tex(W, H, () => {}); t.generateMipmaps = true; const G = new THREE.Group(), a = turn * Math.PI / 180; G.position.set(Math.sin(a) * r, y, -Math.cos(a) * r); G.rotation.set(0, -a, 0); G.rotateX(Math.atan2(EYE - y, r) * -0.55);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.16, h + 0.16), new THREE.MeshBasicMaterial({ map: glowT, color: tint, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })), face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); back.position.z = -0.012; back.renderOrder = 6; face.renderOrder = 7; G.add(back, face); scene.add(G);
  const c = { id, G, face, back, act, hot: 0, home: G.position.clone(), out: new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), draw() { const g = t.image.getContext('2d'); g.clearRect(0, 0, W, H); g.save(); g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 42); g.clip(); g.textBaseline = 'middle'; paint(g, W, H); g.restore(); g.strokeStyle = '#ffffff24'; g.lineWidth = 3; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, 41); g.stroke(); t.needsUpdate = true; } };
  face.userData.card = c; cards.push(c); c.draw(); return c;
}
const pics = {}, dark = (g, W, H, a = '#232c3b', b = '#141a25') => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); };
const tintOf = k => LIST.find(l => l[0] === k)?.[3]; let going = null; const off = (k, n) => { if (going) return; K.save(); going = n; for (const c of cards) c.G.visible = false; K.panel.visible = false; card('wait', 1.5, 0.84, 0, 1.6, 2.2, '#ffc93c', (g, W, H) => { const p = pics[k]; if (p?.complete && p.naturalWidth) { const s = Math.max(W / p.naturalWidth, H / p.naturalHeight); g.drawImage(p, (W - p.naturalWidth * s) / 2, (H - p.naturalHeight * s) / 2, p.naturalWidth * s, p.naturalHeight * s); } waitSign(g, W, H, n, FONT, tintOf(k), 0.68); }, () => {}); sfx.cheer?.(0.3, 1); pass(); travel(`../${k}/`, 700); };
LIST.forEach(([k, name, what, tint], i) => {
  const c = card(k, 0.9, 0.66, i < 4 ? (i - 1.5) * 21.6 : (i - 5) * 21.6, i < 4 ? 1.98 : 1.26, 2.5, tint, (g, W, H) => { dark(g, W, H); const p = pics[k]; if (p?.complete && p.naturalWidth) { const s = Math.max(W / p.naturalWidth, H / p.naturalHeight); g.drawImage(p, (W - p.naturalWidth * s) / 2, (H - p.naturalHeight * s) / 2 - H * 0.03, p.naturalWidth * s, p.naturalHeight * s); }
    const q = g.createLinearGradient(0, H * 0.42, 0, H); q.addColorStop(0, 'rgba(12,16,24,0)'); q.addColorStop(0.55, 'rgba(12,16,24,.82)'); q.addColorStop(1, 'rgba(12,16,24,.97)'); g.fillStyle = q; g.fillRect(0, H * 0.42, W, H); g.fillStyle = tint; g.beginPath(); g.roundRect(40, H - 174, 64, 10, 5); g.fill(); g.textAlign = 'left'; g.fillStyle = '#fff'; fit(g, name, W - 80, 88, FAT, 900); g.fillText(name, 38, H - 108); g.fillStyle = '#b6bfd0'; const s = going === name ? 'Here we go' : what; fit(g, s, W - 80, 34, FONT, 600); g.fillText(s, 40, H - 42); }, () => off(k, name));
  const im = pics[k] = new Image(); im.onload = () => c.draw(); im.src = new URL(`./pics/${k}.webp`, import.meta.url).href;
});
const kept = () => { const w = window.__kept; return !w ? 'What is this?' : w.done >= w.all ? 'Saved. Plays without internet' : `Saving to your headset: ${Math.floor(w.done / w.all * 100)}%`; };
const open = p => () => { K.open(p); show(false); };
const you = card('you', 0.62, 1.1, -57, 1.66, 2.42, '#ffc93c', (g, W, H) => { dark(g, W, H); g.textAlign = 'center'; g.fillStyle = '#ffc93c'; g.font = `800 34px ${FONT}`; g.fillText('PLAYING AS', W / 2, 52); g.fillStyle = '#fff'; const n = K.me() === 'You' ? 'Player 1' : K.me(); fit(g, n, W - 50, 68, FAT, 900); g.fillText(n, W / 2, 116); const s = W - 150; head(g, myLook().who, 75, 176, s); g.fillStyle = '#fff'; const m = nameIt(myLook().who, 0); fit(g, m, W - 60, 60, FAT, 900); g.fillText(m, W / 2, 176 + s + 62); g.fillStyle = '#ffc93c'; g.beginPath(); g.roundRect(44, H - 232, W - 88, 176, 24); g.fill(); g.fillStyle = '#10151f'; g.font = `900 52px ${FAT}`; g.fillText('Change', W / 2, H - 170); g.font = `700 36px ${FONT}`; g.fillText('name or player', W / 2, H - 110); }, open('people'));
const small = (id, y, tint, big, sub, act) => card(id, 0.68, 0.33, 57, y, 2.42, tint, (g, W, H) => { dark(g, W, H); g.fillStyle = tint; g.beginPath(); g.roundRect(26, H * 0.26, 10, H * 0.48, 5); g.fill(); g.textAlign = 'left'; g.fillStyle = '#fff'; const b = typeof big === 'function' ? big() : big, s = sub(); fit(g, b, W - 90, 66, FAT, 900); g.fillText(b, 54, H * 0.38); g.fillStyle = '#b6bfd0'; fit(g, s, W - 90, 35, FONT, 600); g.fillText(s, 54, H * 0.72); }, act);
const me = () => K.users.users().find(u => u.on), tally = () => progress(me().id, me().name).filter(q => q.got).length;
small('showdown', 2.4, '#ff6a3d', 'Showdown', () => K.sd.on ? K.sd.sub() : '1 v 1 across all seven sports', open('showdown')); small('awards', 2.03, '#ffc93c', 'Achievements', () => `${tally()} of ${AWARDS.length} done`, open('awards')); small('settings', 1.66, '#4fc3ff', 'Settings', () => 'Sound, colours, your hand', open('settings')); small('backup', 1.29, '#b48cff', 'Save backup', () => 'Keep a copy of your saves', open('backup')); small('about', 0.92, '#3ed07f', 'About', () => kept(), open('about'));
const pty = party('hub', { save: () => K.save(), changed: () => { cards.find(c => c.id === 'party')?.draw(); if (K.page === 'party' && K.panel.visible) K.draw(); } }); let pin = '';
small('party', 0.55, '#ff7ac8', 'Party', () => { const p = pty.state(); return !p ? 'Play with a friend, together' : pty.up() ? 'Your friend is with you' : p.lead ? `Your code is ${p.code}` : 'Looking for the leader'; }, open('party'));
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
K.pages.party = ui => {
  const p = pty.state(); ui.title('Party');
  if (p) { ui.text(p.lead ? 'You are the leader. Tell your friend this code:' : 'You are in the party. The leader picks where you go.', 44, 200, 40, '#fff', 1352);
    if (p.lead) ui.text(p.code, 44, 340, 170, '#ffc93c', 900, 900);
    ui.text(pty.up() ? 'Your friend is connected.' : 'Waiting for the other headset.', 44, 450, 40, '#ffc93c', 1352);
    if (p.lead) ui.text('Pick a sport. In it, press Play online, then Play with your party.', 44, 520, 34, '#d5dcea', 1352);
    ui.btn('Leave party', 44, 620, 668, 110, () => pty.leave(), { size: 44 }); back(ui); return; }
  ui.btn('Start a party', 44, 200, 640, 140, () => pty.start(), { main: true, size: 52, sub: 'You lead. You get a code' });
  ui.text('Got a code?', 44, 440, 44, '#fff', 400, 700); ui.text(pin.padEnd(5, '–').split('').join(' '), 44, 540, 90, '#ffc93c', 640, 800);
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Del', '0', 'Join'].forEach((k, i) => ui.btn(k, 760 + (i % 3) * 214, 200 + (i / 3 | 0) * 138, 200, 124, () => { if (k === 'Del') pin = pin.slice(0, -1); else if (k === 'Join') { if (pin.length === 5) { pty.join(pin); pin = ''; } } else if (pin.length < 5) pin += k; }, { size: 44, main: k === 'Join' && pin.length === 5 }));
  back(ui); };
K.pages.home = () => {}; const back = ui => ui.btn('Main menu', 44, 812, 360, 92, () => { quit(); home(); });
K.pages.people = ui => { ui.title('Who is playing?'); const U = K.users.users(); U.forEach((u, i) => ui.btn(u.name, 44 + (i % 2) * 438, 150 + (i >> 1) * 118, 426, 104, () => { if (!u.on) K.swap(u.id); home(); }, { on: u.on, size: 42 })); if (U.length < K.users.MAX_USERS) ui.btn('Add a player', 44 + (U.length % 2) * 438, 150 + (U.length >> 1) * 118, 426, 104, () => K.go('keys'), { size: 38, color: '#4d3c17' }); ui.text('Everyone has their own saves and records, in every sport.', 44, 560, 32, '#e4e9f2', 860); K.hero?.button(ui, 44, 620, 864, 120); K.hero?.show(ui, [940, 44, 456, 752]); back(ui); ui.btn('Pick a sport', 418, 812, 978, 92, home, { main: true, size: 46 }); };
K.pages.settings = ui => { ui.title('Settings'); ui.row(170, 'You play with your', [['right', 'Right hand'], ['left', 'Left hand']], S.hand, v => { S.hand = v; }); ui.row(260, 'Vibration', [[0, 'Off'], [0.5, 'Soft'], [1, 'Normal'], [1.6, 'Strong']], S.rumble, v => { S.rumble = v; }); ui.text('These are for the main menu. Each sport keeps its own hand, vibration and difficulty, on its', 44, 420, 32); ui.text('own Settings page. Sound and comfort is the same everywhere.', 44, 464, 32); back(ui); };
// Every achievement, a sport at a time. The bar shows how far along you are.
let shelf = 'cricket';
K.pages.awards = ui => { ui.title('Achievements'); const L = progress(me().id, me().name), T = Object.keys(NAMES), g = ui.g, w = 1352 / T.length; ui.text(`${L.filter(q => q.got).length} of ${L.length}`, 1396, 66, 46, '#ffc93c', 400, 800, 'right');
  T.forEach((k, i) => ui.btn(NAMES[k], 44 + i * w, 122, w - 8, 66, () => { shelf = k; }, { on: shelf === k, size: 27 })); const l = L.filter(q => q.sport === shelf), cols = l.length > 10 ? 3 : 2, W = (1352 - 14 * (cols - 1)) / cols, rows = Math.max(5, Math.ceil(l.length / cols)), H = (796 - 206 - 10 * (rows - 1)) / rows;
  l.forEach((q, i) => { const x = 44 + (i % cols) * (W + 14), y = 206 + Math.floor(i / cols) * (H + 10), on = !!q.got; g.fillStyle = on ? '#3a3118' : '#1a2230'; g.beginPath(); g.roundRect(x, y, W, H, 18); g.fill(); if (on) { g.strokeStyle = '#ffc93c80'; g.lineWidth = 3; g.stroke(); } cup(g, x + 48, y + H / 2, 30, on ? '#ffc93c' : '#4a5569'); ui.text(q.title, x + 96, y + (H > 90 ? 32 : 26), cols > 2 ? 29 : 34, on ? '#fff' : '#c2cad8', W - 112, 800); ui.text(q.how, x + 96, y + (H > 90 ? 66 : 54), cols > 2 ? 22 : 25, '#a3adbf', W - 112, 600); if (!on && q.need > 1) { const by = y + H - 17, bw = W - 230; g.fillStyle = '#0b1019'; g.beginPath(); g.roundRect(x + 96, by, bw, 8, 4); g.fill(); if (q.at) { g.fillStyle = '#ffc93c'; g.beginPath(); g.roundRect(x + 96, by, Math.max(8, bw * q.at / q.need), 8, 4); g.fill(); } ui.text(`${q.at} of ${q.need}`, x + W - 16, by + 3, 20, '#a3adbf', 116, 700, 'right'); } });
  back(ui); ui.text(l.every(q => q.got) ? 'All of these are done!' : 'Things you did before this list was here count too.', 430, 860, 29, '#b6bfd0', 960); };

// ---------- save backup ----------
let bk = { view: '', note: '', got: null, code: '', typed: '', list: [], stop: null }; const redo = () => { if (K.page === 'backup' && !shown) K.draw(); }, quit = () => { bk.stop?.(); bk = { view: '', note: '', got: null, code: '', typed: '', list: bk.list, stop: null }; }, gotOne = q => { bk.view = 'sure'; bk.got = q; bk.note = ''; redo(); };
const list = () => B.spares().then(l => { bk.list = l; redo(); });
const load = async () => { bk.note = 'Loading it'; redo(); try { const d = bk.got.data; K.save = () => {}; await B.restore(d); pass(); travel(''); } catch (e) { quit(); bk.note = e.message; redo(); } };
K.pages.backup = ui => { const say = (s, y, c = '#e4e9f2', px = 33) => ui.text(s, 44, y, px, c, 1352), no = (l = 'Back') => ui.btn(l, 44, 812, 360, 92, () => { quit(); }); ui.title(bk.view === 'sure' ? 'Load this copy?' : 'Save backup');
  if (bk.view === 'sure') { say(`From ${B.ago(bk.got.when)}.`, 190, '#ffc93c', 42); say(`Players: ${bk.got.names.join(', ')}`, 260, '#fff', 38); say('It takes the place of everything saved on here now: every player, career and record.', 360); say('A spare copy of what you have now is kept first, so you can go back.', 410); say(bk.note, 480, '#ffc93c'); if (K.xr()) say('You will drop out of VR for a moment. Just press Play in VR again.', 560); no('No, leave it'); ui.btn('Yes, load it', 418, 812, 978, 92, load, { main: true, size: 46 }); return; }
  if (bk.view === 'send') { say('On the other headset: main menu, Save backup, I have a code. Then type this in.', 170); ui.text(bk.code ? bk.code.replace(/(...)/, '$1 ') : '', 720, 420, 190, '#ffc93c', 1300, 800, 'center'); ui.text(bk.note, 720, 600, 38, '#e4e9f2', 1300, 700, 'center'); no(bk.sent ? 'Done' : 'Cancel'); return; }
  if (bk.view === 'code') { say('Type the code from the other headset.', 160); ui.text((bk.typed + '\u00b7'.repeat(6 - bk.typed.length)).replace(/(...)/, '$1 '), 360, 330, 110, '#ffc93c', 620, 800, 'center'); say(bk.note, 470, '#ffc93c'); '123456789'.split('').concat('0').forEach((k, i) => ui.btn(k, 780 + (i === 9 ? 1 : i % 3) * 206, 190 + (i === 9 ? 3 : Math.floor(i / 3)) * 146, 194, 134, () => { if (bk.stop || bk.typed.length > 5) return; bk.typed += k; bk.note = ''; if (bk.typed.length === 6) { bk.note = 'Looking for the other headset'; bk.stop = B.fetchFrom(bk.typed, (s, m) => { bk.stop = null; if (s === 'got') gotOne(m); else { bk.typed = ''; bk.note = m; redo(); } }); } }, { size: 60 })); ui.btn('Delete', 780, 628, 194, 134, () => { if (!bk.stop) bk.typed = bk.typed.slice(0, -1); }, { size: 34 }); no(); return; }
  if (bk.view === 'spares') { say('A spare is kept each day you play. The last five are here, and what you had before loading a copy.', 150); if (!bk.list.length) say('There are none yet. The first one is made today.', 240, '#b6bfd0'); bk.list.slice(0, 6).forEach((q, i) => { let l; try { l = B.look(q.data); } catch { return; } ui.btn(B.ago(l.when), 44, 200 + i * 98, 1352, 88, () => gotOne(l), { size: 36, sub: q.why || l.names.join(', ') }); }); no(); return; }
  say('Your saves live on this headset. If it is lost or wiped, they are gone, so keep a copy.', 160);
  ui.btn('Send to another headset', 44, 220, 668, 150, () => { bk.view = 'send'; bk.note = 'Getting a code'; bk.stop = B.send((s, m) => { if (s === 'wait') { bk.code = m; bk.note = 'It works once, for ten minutes. Leave this open.'; } else { bk.stop = null; bk.code = ''; bk.sent = true; bk.note = s === 'sent' ? 'Sent. They have a copy of your saves now.' : m; } redo(); }); }, { size: 42, sub: 'Shows a code to type in over there' }); ui.btn('I have a code', 728, 220, 668, 150, () => { bk.view = 'code'; }, { size: 42, sub: 'Bring saves over from another headset' });
  ui.btn('Save a copy as a file', 44, 390, 668, 150, () => { bk.note = `Saved in your Downloads as ${B.download()}`; }, { size: 42, sub: 'Goes in your Downloads' }); ui.btn('Load a file', 728, 390, 668, 150, () => { if (K.xr()) { bk.note = 'Files open outside VR. Leave VR, and Load a copy is under the Play button.'; return; } B.pickFile().then(gotOne, e => { bk.note = e.message; redo(); }); }, { size: 42, sub: 'A copy you saved before' });
  ui.btn('Go back to an earlier day', 44, 560, 1352, 120, () => { bk.view = 'spares'; list(); }, { size: 42, sub: 'Spare copies kept on this headset' }); say(bk.note, 740, '#ffc93c'); back(ui); };
// The same two on the start page, for a headset that is showing the page and not VR.
{ const d = document.createElement('p'), m = document.createElement('span'), b = (t, f) => { const e = document.createElement('button'); e.textContent = t; e.onclick = f; e.style.cssText = 'font-size:16px;padding:9px 18px;background:#ffffff14;margin:4px'; return e; }; d.id = 'copies'; d.style.cssText = 'margin:6px 0 0;font-size:16px;opacity:.9'; m.style.cssText = 'display:block;margin-top:6px'; m.setAttribute('role', 'status'); let sure = null; const yes = b('Yes, load it', async () => { yes.hidden = true; try { K.save = () => {}; await B.restore(sure.data); pass(); location.reload(); } catch (e) { m.textContent = e.message; } }); yes.hidden = true;
  d.append(b('Save a copy of your saves', () => { m.textContent = `Saved in your Downloads: ${B.download()}`; }), b('Load a copy', () => B.pickFile().then(q => { sure = q; yes.hidden = false; m.textContent = `From ${B.ago(q.when)}. Players: ${q.names.join(', ')}. It takes the place of everything saved here now.`; }, e => { yes.hidden = true; m.textContent = e.message; })), m, yes); document.getElementById('start').append(d); const cut = Gd.lastTrip?.(); if (cut) { const q = document.createElement('p'); q.id = 'cut'; q.style.cssText = 'margin:8px 0 0;font-size:15px;opacity:.85;user-select:text'; q.textContent = cut; document.getElementById('start').append(q); } }
K.pages.about = ui => { ui.title('About'); [`${NAME}, version ${VERSION}. Seven sports in one shed.`, kept() === 'What is this?' ? 'Everything you do is saved in this browser.' : `${kept()}.`, 'Nobody can see your saves. They stay on this headset.', 'Playing with friends goes straight from headset to headset, and needs internet.', 'Made for adults: some of the jokes are about drugs, drink and smoking.', 'People: Microsoft Rocketbox. Hands: WebXR Input Profiles. Ten-pin physics: Rapier. Lettering: Figtree.', 'Voices: Chatterbox, from the VCTK Corpus (CC BY 4.0), and Tarrant as himself. Music: Dvideoguy, BaDoink, Destructo20, Alex_hears_things and freemanwalking.', 'Clear two metres each way before you swing. Mind the telly.', [lastCrash(), Gd.lastTrip?.(true)].filter(Boolean).join(' ')].forEach((s, i) => ui.text(s, 44, 170 + i * 74, 36, i ? '#e4e9f2' : '#ffc93c', 1350, i ? 600 : 800)); back(ui); };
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
K.on('enter', () => { setTimeout(() => B.daily(), 1500); K.state = 'menu'; frame(); home(); const U = K.users.users(); const ask = U.length > 1 ? 'people' : /^Player \d$/.test(U[0].name) ? 'keys' : ''; if (STORE && ask && !asked && !K.chosen && !K.sd.here) open(ask)(); asked = true; }); K.on('recentre', () => K.stand(0, 0, 0)); K.on('user', () => { for (const c of cards) c.draw(); });
K.on('leave', () => { K.state = 'title'; frame(); });
let t = 0; function tick(dt) {
  t += dt; if (K.xr() && shown) { let c = null; for (const h of K.hands) if (h.src && !c) { from(h); c = hit(); } point(c); }
  for (const c of cards) { const on = shown && c === hot; c.hot += ((on ? 1 : 0) - c.hot) * ease(14, dt); c.G.position.copy(c.home).addScaledVector(c.out, c.hot * 0.13); c.G.scale.setScalar(1 + c.hot * 0.05); c.back.material.opacity = c.hot; } was = K.page;
}

// ---------- in you come ----------
frame(); K.draw(); K.run(tick); onHeads(() => you.draw()); await K.ready();
try { squad = new Squad(scene, await loadWith([])); squad.blobs.visible = false; hero(K, { squad: () => squad, dress: () => you.draw(), you: (q, k) => new Hitter(q, { kind: k.who, kit: kitOf(k), stick: new THREE.Group(), end: 1, cap: hatOf(k) }) }); onHeads(() => { you.draw(); if (!shown) K.draw(); }); if (!shown) K.draw(); } catch (e) { console.warn('No player picker:', e.message); }
