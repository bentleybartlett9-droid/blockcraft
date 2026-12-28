// Head Pin VR: ten-pin bowling for a headset, a computer or a phone.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as Users from '../cricket/saves.js';
import { init, Lane, LANE_W, HEAD, TAIL, BALL_R, GUT } from './physics.js';
import { Card, isSplit, RUN } from './score.js';
import { BALLS, HELP, SKILL, launch, botThrow } from './aim.js';
import { buildAlley, PITCH, C, canvas, tex, drawPin, drawBall } from './alley.js';
import { loadPeople, Bowler, RUNUP, REST } from './people.js';
import { sfx, startAudio, listen, soundsReady, heard } from './audio.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (r, dt) => 1 - Math.exp(-r * dt), ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
// ---------- saves: names are shared with the cricket, everything else is bowling's own ----------
const FRESH = { help: 'easy', bumpers: false, glow: false, ball: 3, party: null, best: 0, quick: 0, games: 0, pins: 0, total: 0, strikes: 0, spares: 0, run: 0, wins: 0, tricks: 0, game: null };
const keyOf = id => 'headPin' + (id ? ':' + id : ''), read = id => { try { return { ...FRESH, ...JSON.parse(localStorage.getItem(keyOf(id)) || '{}') }; } catch { return { ...FRESH }; } }, write = (id, s) => { try { localStorage.setItem(keyOf(id), JSON.stringify(s)); } catch { /* private window */ } };
const me = () => Users.users().find(u => u.on); let S = read(me().id); const save = () => write(me().id, S);
// Help, ball, bumpers and records belong to whoever is bowling. O is that player's save, or S while the menus are open.
let O = S; const others = {}, ownerOf = p => !p || p.bot || p.u === me().id ? S : others[p.u] ??= read(p.u), saveO = () => { if (O === S) return save(); for (const u in others) if (others[u] === O) write(u, O); };
const rename = name => { const s = Users.load(); s.name = name; Users.store(s); };

// ---------- the room ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(0.5); $('view').append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 60), rig = new THREE.Group(); rig.add(camera); scene.add(rig); camera.position.set(0, 1.6, 3);
await init(); const lane = new Lane(), A = await buildAlley(scene, renderer); lane.rack(); A.showPins(lane); $('sheet').append(A.score);
const inXR = () => renderer.xr.isPresenting; let state = 'title', paused = false, G = null, time = 0;

// ---------- words in the air (headset) and on the screen ----------
const word = { c: canvas(1024, 320, () => {}), t: 0 }; word.tex = tex(word.c); word.m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8125), new THREE.MeshBasicMaterial({ map: word.tex, transparent: true, depthTest: false, depthWrite: false })); word.m.renderOrder = 20; word.m.visible = false; scene.add(word.m);
function say(big, small = '', color = '#ffd35c', secs = 2.2) {
  const g = word.c.getContext('2d'); g.clearRect(0, 0, 1024, 320); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = 'italic 900 150px "Arial Black", Arial, sans-serif'; g.lineWidth = 26; g.strokeStyle = '#0a1626'; g.strokeText(big, 512, 112, 960); g.fillStyle = color; g.fillText(big, 512, 112, 960);
  if (small) { g.font = '700 50px Arial, sans-serif'; g.lineWidth = 14; g.strokeText(small, 512, 252, 980); g.fillStyle = '#fff'; g.fillText(small, 512, 252, 980); } word.tex.needsUpdate = true; word.t = secs; word.said = [big, small]; const d = $('say'); d.children[0].textContent = big; d.children[0].style.color = color; d.children[1].textContent = small; d.style.opacity = 1;
}
const hush = () => { word.t = 0; word.m.visible = false; $('say').style.opacity = 0; };
const tip = s => { if ($('tip').textContent !== s) $('tip').textContent = s; };

// ---------- the scoreboard ----------
let lastSpeed = 0;
function sheet() {
  const c = A.score, g = c.getContext('2d'), W = 1280, H = 512; g.fillStyle = C.night; g.fillRect(0, 0, W, H); g.fillStyle = C.orange; g.fillRect(0, 0, W, 62); g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = 'italic 900 36px Arial, sans-serif';
  const T = { full: 'Full game', quick: 'Quick game', spares: 'Spares challenge', practice: 'Practice' }; g.fillText(G ? T[G.mode] : 'Head Pin Lanes', 22, 33, 520); g.textAlign = 'right'; g.font = '700 30px Arial, sans-serif'; if (lastSpeed) g.fillText(`Last ball ${Math.round(lastSpeed * 3.6)} km/h`, W - 22, 33);
  if (!G) { for (let i = 0; i < 5; i++) drawPin(g, 400 + i * 120, 470, 330 - Math.abs(i - 2) * 30, 0); A.scoreTex.needsUpdate = true; return; }
  if (G.mode === 'spares') { const n = SPARES.length; g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '900 60px Arial'; g.fillText(`${G.got} out of ${G.at}`, 30, 130); g.font = '600 34px Arial'; g.fillStyle = '#cfe3ee'; g.fillText(`Set ${Math.min(n, G.at + 1)} of ${n}. One ball for each.`, 30, 190); for (let i = 0; i < n; i++) { const x = 30 + i * 78; g.fillStyle = i < G.at ? (G.log[i] ? C.teal : C.wine) : i === G.at ? C.mustard : '#1f3a57'; g.beginPath(); g.roundRect(x, 420, 66, 62, 10); g.fill(); g.fillStyle = '#fff'; g.font = '900 38px Arial'; g.textAlign = 'center'; if (i < G.at) g.fillText(G.log[i] ? '/' : '-', x + 33, 453); } rackPicture(g, 1010, 110, 62, upNow()); A.scoreTex.needsUpdate = true; return; }
  const N = G.cards.length, F = G.cards[0].n, rh = N === 1 ? 170 : Math.min(150, (H - 78) / N), y0 = 72, nameW = N === 1 && F === 10 ? 170 : 210, totW = 130, fw = (W - nameW - totW - 20) / (F + 0.35);
  G.cards.forEach((card, r) => {
    const y = y0 + r * rh, on = r === G.i && state !== 'over', totals = card.totals; g.fillStyle = on ? '#1d4668' : '#132b44'; g.fillRect(8, y, W - 16, rh - 8); if (on) { g.fillStyle = C.mustard; g.fillRect(8, y, 8, rh - 8); }
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `800 ${rh > 120 ? 40 : 34}px Arial, sans-serif`; g.fillText(card.name, 28, y + rh * 0.45, nameW - 34);
    for (let f = 0; f < F; f++) { const last = f === F - 1, x = nameW + f * fw, w = last ? fw * 1.35 : fw, m = card.marks(f), k = last ? 3 : 2, bw = w / (last ? 3 : 2.1); g.strokeStyle = '#4c6c88'; g.lineWidth = 2; g.strokeRect(x, y + 4, w, rh - 16); if (on && !card.done && f === card.frame) { g.fillStyle = 'rgba(240,162,2,.22)'; g.fillRect(x, y + 4, w, rh - 16); }
      g.textAlign = 'center'; for (let i = 0; i < k; i++) { const s = m[i] ?? '', bx = x + w - bw * (k - i) + bw / 2, X = !last && m[0] === 'X' ? (i ? 'X' : '') : s; if (i || last) g.strokeRect(bx - bw / 2, y + 4, bw, rh * 0.36); g.fillStyle = X === 'X' ? '#ff8a5c' : X === '/' ? '#5fe0c8' : '#fff'; g.font = `900 ${Math.min(38, rh * 0.29)}px Arial, sans-serif`; g.fillText(X, bx, y + 6 + rh * 0.19); } if (totals[f] != null) { g.fillStyle = '#ffe7b0'; g.font = `800 ${Math.min(44, rh * 0.33)}px Arial, sans-serif`; g.fillText(String(totals[f]), x + w / 2, y + rh * 0.68, w - 8); } }
    g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = `900 ${Math.min(68, rh * 0.5)}px Arial, sans-serif`; g.fillText(String(card.total), W - 22, y + rh * 0.47, totW - 12);
  });
  if (N === 1) { const k = G.cards[0]; g.textAlign = 'left'; g.fillStyle = '#cfe3ee'; g.font = '600 34px Arial, sans-serif'; [[`Frame ${k.frame + 1} of ${F}, ball ${k.ball + 1}`, 290], [`Strikes ${k.strikes}   Spares ${k.spares}`, 345], [G.mode === 'practice' ? 'Bowl as long as you like' : `Best you can still get: ${k.best}`, 400]].forEach(([s, y]) => g.fillText(s, 30, y)); if (S.best && G.mode === 'full') g.fillText(`Your record: ${S.best}`, 30, 455); rackPicture(g, 1010, 272, 52, upNow()); }
  A.scoreTex.needsUpdate = true;
}
const upNow = () => { const j = lane.job; return j ? j.kind === 'again' ? j.up.map(u => u.p.n) : j.which || ALL : lane.standing().map(p => p.n); };
function rackPicture(g, x, y, d, up) { let n = 1; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++, n++) { const px = x + (i - r / 2) * d * 1.15, py = y + (3 - r) * d, on = up.includes(n); g.fillStyle = on ? C.cream : '#1f3a57'; g.beginPath(); g.arc(px, py + d * 0.5, d * 0.4, 0, 7); g.fill(); g.fillStyle = on ? C.orange : '#4c6c88'; g.font = `800 ${d * 0.44}px Arial`; g.textAlign = 'center'; g.fillText(String(n), px, py + d * 0.53); } }

// ---------- menus ----------
const MW = 1000, MH = 1240, pageC = canvas(MW, MH, () => {}), pageT = tex(pageC), panel = new THREE.Mesh(new THREE.PlaneGeometry(1.29, 1.6), new THREE.MeshBasicMaterial({ map: pageT, transparent: true, depthTest: false })); panel.renderOrder = 30; panel.visible = false; scene.add(panel);
let page = '', buttons = [], hover = -1, typed = '', back = 'home'; const menuOpen = () => state === 'menu' || paused;
const SPARES = [[5], [10], [7], [2, 5], [3, 6, 10], [2, 4, 5], [6, 10], [2, 7], [3, 10], [4, 5]], PALS = { easy: 'Ricky', club: 'Priya', pro: 'Jules' };
const party = () => { const ids = Users.users(), list = (S.party || [{ u: me().id }]).filter(p => p.bot || ids.some(u => u.id === p.u)); return list.length ? list : [{ u: me().id }]; }, nameOf = p => p.bot ? PALS[p.bot] : Users.users().find(u => u.id === p.u)?.name || 'Player';
function drawMenu() {
  const g = pageC.getContext('2d'); buttons = []; g.clearRect(0, 0, MW, MH); g.fillStyle = 'rgba(10,22,38,.95)'; g.beginPath(); g.roundRect(4, 4, MW - 8, MH - 8, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = C.mustard; g.stroke(); g.textBaseline = 'middle';
  const text = (s, x, y, size = 40, color = '#dfe9f2', align = 'left', weight = 600, w = MW - 100) => { g.textAlign = align; g.font = `${weight} ${size}px Arial, sans-serif`; g.fillStyle = color; g.fillText(s, x, y, w); };
  const button = (label, x, y, w, h, fn, o = {}) => { const i = buttons.push({ label, x, y, w, h, fn }) - 1, hot = i === hover; g.fillStyle = o.on ? C.mustard : o.main ? C.orange : '#1d4668'; g.beginPath(); g.roundRect(x, y, w, h, 20); g.fill(); if (hot) { g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); } const ink = o.on ? '#11243a' : '#fff'; text(label, o.sub ? x + 30 : x + w / 2, y + h / 2 - (o.sub ? 20 : 0) + 2, o.size || 44, ink, o.sub ? 'left' : 'center', 800, w - 36); if (o.sub) text(o.sub, x + 30, y + h / 2 + 30, 32, o.on ? '#23384f' : '#dfe9f2', 'left', 600, w - 50); };
  const title = s => { g.font = 'italic 900 78px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = C.orange; g.fillText(s, MW / 2 + 5, 98, MW - 90); g.fillStyle = C.cream; g.fillText(s, MW / 2, 93, MW - 90); }, to = p => () => { page = p; hover = -1; };
  if (page === 'home') {
    title('Head Pin VR'); const who = party().map(nameOf); let y = 176; const row = (l, s, f, o) => { button(l, 60, y, 880, 128, f, { sub: s, ...o }); y += 146; };
    if (S.game) row('Carry on', `${S.game.cards.map(k => `${k.name} ${Card.load(k).total}`).join(', ')}`, resume, { on: true }); row('Full game', 'Ten frames, real scoring', () => start('full'), { main: true }); row('Quick game', 'Five frames', () => start('quick')); row('Spares challenge', `Ten sets of pins, one ball each. Best ${S.tricks}`, () => start('spares')); row('Practice', 'Bowl as long as you like', () => start('practice'));
    row(who.length > 1 ? `${who.length} players` : 'Add players', who.length > 1 ? who.join(', ') : `Bowling as ${who[0]}. Play friends or the computer.`, to('who')); [['Settings', () => { back = 'home'; page = 'settings'; hover = -1; }], ['Records', to('records')], ['Other sports', to('sports')]].forEach(([l, f], i) => button(l, 60 + i * 298, y, 284, 104, f, { size: 40 }));
  } else if (page === 'who') {
    title("Who's playing?"); text('Up to four. Pass the headset round.', MW / 2, 176, 36, '#cfe3ee', 'center'); const now = party(), has = p => now.findIndex(q => p.bot ? q.bot === p.bot : q.u === p.u), flipIt = p => () => { const i = has(p); if (i >= 0) { if (now.length > 1) now.splice(i, 1); } else if (now.length < 4) now.push(p); S.party = now; save(); };
    const L = Users.users(); L.forEach((u, i) => { const p = { u: u.id }, k = has(p); button(k >= 0 ? `${k + 1}. ${u.name}` : u.name, 60 + (i % 2) * 450, 230 + (i >> 1) * 118, 430, 100, flipIt(p), { on: k >= 0 }); }); const y = 230 + Math.ceil(L.length / 2) * 118; if (L.length < Users.MAX_USERS) button('Add a name', 60, y, 880, 92, () => { typed = ''; page = 'keys'; hover = -1; }, { size: 38 });
    text('Computer players', 60, y + 140, 36, '#cfe3ee'); Object.keys(SKILL).forEach((b, i) => { const p = { bot: b }, k = has(p); button(k >= 0 ? `${k + 1}. ${PALS[b]}` : PALS[b], 60 + i * 300, y + 175, 280, 130, flipIt(p), { on: k >= 0, sub: SKILL[b].name }); }); button('Done', 60, 1100, 880, 100, to('home'), { main: true });
  } else if (page === 'keys') {
    title('Type a name'); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(60, 180, 880, 120, 20); g.fill(); text(typed || 'Name', 90, 242, 60, typed ? '#11243a' : '#8fa0b0', 'left', 800); 'QWERTYUIOPASDFGHJKLZXCVBNM'.split('').forEach((k, i) => { const r = i < 10 ? 0 : i < 19 ? 1 : 2, q = i - [0, 10, 19][r]; button(k, 60 + r * 44 + q * 88, 350 + r * 140, 80, 124, () => { if (typed.length < 12) typed += typed ? k.toLowerCase() : k; }, { size: 48 }); });
    button('Delete', 60, 790, 430, 110, () => { typed = typed.slice(0, -1); }); button('Space', 510, 790, 430, 110, () => { if (typed && typed.length < 12) typed += ' '; }); button('Add', 60, 940, 880, 120, () => { const n = typed.trim(); if (!n) return; const id = Users.addUser(n), p = party(); if (id && p.length < 4) { S.party = [...p, { u: id }]; save(); } page = 'who'; hover = -1; }, { main: true }); button('Back', 60, 1090, 880, 100, to('who'));
  } else if (page === 'settings') {
    title(G && G.who.length > 1 ? `${nameOf(G.who.find(p => ownerOf(p) === O && !p.bot) || { u: me().id })}'s settings` : 'Settings'); let y = 170; const pick = (name, list, now, set) => { text(name, 60, y + 26, 38, '#cfe3ee', 'left', 700); const w = (880 - (list.length - 1) * 16) / list.length; list.forEach(([v, l], i) => button(l, 60 + i * (w + 16), y + 58, w, 100, () => { set(v); saveO(); save(); }, { on: v === now, size: 38 })); y += 182; };
    pick('Help with aiming', Object.entries(HELP).map(([k, h]) => [k, h.name]), O.help, v => { O.help = v; }); pick('Bumpers (no gutter balls)', [[true, 'Up'], [false, 'Down']], O.bumpers, v => { O.bumpers = v; if (G) setBumpers(); }); pick('Lights', [[false, 'Normal'], [true, 'Glow in the dark']], S.glow, v => { S.glow = v; A.glow(v); }); pick('Ball weight, pounds', BALLS.map((b, i) => [i, String(b.lb)]), O.ball, v => { O.ball = v; if (ball && ball !== A.balls[v]) swapBall(v); });
    text('Heavier hits harder. Lighter is easier to throw fast.', 60, y + 20, 34, '#cfe3ee'); text('Twist your wrist as you let go and the ball hooks.', 60, y + 68, 34, '#cfe3ee'); button('Back', 60, 1100, 880, 100, to(back), { main: true });
  } else if (page === 'sports') {
    title('Other sports'); [['cricket', 'Cricket'], ['tennis', 'Tennis'], ['baseball', 'Baseball']].forEach(([k, n], i) => button(n, 60, 200 + i * 160, 880, 140, () => { save(); location.href = `../${k}/`; }, { size: 56 })); button('Back', 60, 1100, 880, 100, to('home'), { main: true });
  } else if (page === 'records') {
    title(me().name); const avg = S.games ? Math.round(S.total / S.games) : 0; [['Best full game', S.best], ['Best quick game', S.quick], ['Average, full games', avg], ['Full games', S.games], ['Strikes', S.strikes], ['Spares', S.spares], ['Most strikes in a row', S.run], ['Spares challenge', `${S.tricks} of ${SPARES.length}`], ['Pins knocked down', S.pins]].forEach(([l, v], i) => { const y = 212 + i * 92; if (i % 2 === 0) { g.fillStyle = '#132b44'; g.fillRect(40, y - 44, MW - 80, 88); } text(l, 70, y, 42); text(String(v), MW - 70, y, 50, '#ffe08a', 'right', 900); }); button('Back', 60, 1100, 880, 100, to('home'), { main: true });
  } else if (page === 'pause') {
    title('Paused'); const row = (l, i, f, o) => button(l, 60, 200 + i * 150, 880, 126, f, o); row('Carry on', 0, unpause, { main: true }); row('Settings', 1, () => { back = 'pause'; page = 'settings'; hover = -1; }); row('Start again', 2, () => { paused = false; start(G.mode); }); row(G?.mode === 'practice' || G?.mode === 'spares' ? 'Finish' : 'Save and go to menu', 3, () => { paused = false; toMenu(); });
    if (inXR()) ['Hold the trigger to hold your ball. Swing, and let go.', 'Joystick: move. Press it in: face the lane again.', 'Want another ball? Grab one off the rack, behind you on the right.'].forEach((s, i) => text(s, MW / 2, 880 + i * 54, 34, '#cfe3ee', 'center'));
  } else if (page === 'over') {
    const R = G.result; title(R.title); R.rows.forEach(([n, v, sub], i) => { const y = 250 + i * 150; g.fillStyle = i ? '#132b44' : '#1d4668'; g.beginPath(); g.roundRect(60, y - 62, 880, 132, 20); g.fill(); text(n, 100, y - (sub ? 18 : 0), 54, '#fff', 'left', 800, 560); if (sub) text(sub, 100, y + 36, 32, '#cfe3ee', 'left', 600, 600); text(String(v), 900, y + 4, 86, '#ffe08a', 'right', 900); }); if (R.note) text(R.note, MW / 2, 250 + R.rows.length * 150 + 10, 42, C.mustard, 'center', 800); button('Play again', 60, 960, 880, 120, () => start(G.mode), { main: true }); button('Menu', 60, 1100, 880, 100, () => toMenu());
  }
  pageT.needsUpdate = true;
}
function openMenu(p) { page = p; hover = -1; panel.visible = true; hush(); tip(''); drawMenu(); if (inXR()) hangMenu(); lookScreen(); }
function hangMenu() { camera.updateWorldMatrix(true, false); const p = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), f = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld); f.y = 0; f.normalize(); panel.position.copy(p).addScaledVector(f, 1.75); panel.position.y = clamp(p.y - 0.12, 0.95, 1.7); panel.lookAt(p.x, panel.position.y, p.z); }
const closeMenu = () => { panel.visible = false; lookScreen(); };
function toMenu() { if (G && state !== 'over') keep(); state = 'menu'; G = null; O = S; settle(); lane.job = null; lane.dropBall(); lane.rack(); for (const p of pals) p.show(false); sheet(); openMenu('home'); }
function pause() { if (paused || state === 'menu' || state === 'title' || state === 'over') return; paused = true; held = null; drag = null; if (ball && where === 'hand') rest(); openMenu('pause'); }
function unpause() { paused = false; closeMenu(); }
const lookScreen = () => { if (inXR()) { A.mural.opacity = 1; A.mural.transparent = false; A.front.visible = true; } const play = !!G && !menuOpen() && !inXR(); A.screens.visible = inXR(); $('hud').hidden = inXR() || state === 'title'; $('sheet').hidden = $('menu').hidden = !play; $('spin').hidden = !(play && state === 'ready' && !bot()); };

// ---------- the game ----------
const cur = () => G.cards[G.i], bot = () => G?.who[G.i]?.bot || null, setBumpers = () => { A.bumpersUp = O.bumpers && !bot(); lane.setBumpers(A.bumpersUp); };
let ball = null, where = 'rack', held = null, drag = null, before = 10, wait = 0, quiet = 0, stand = 0.12, pals = [], neighbours = [], people = null;
function start(mode) {
  startAudio(); const solo = mode === 'spares' || mode === 'practice', list = solo ? [{ u: me().id }] : party(), n = mode === 'quick' ? 5 : 10;
  G = { mode, who: list, cards: list.map(p => new Card(nameOf(p), n)), i: 0, at: 0, got: 0, log: [] }; if (!solo) S.game = null; save(); begin(mode === 'spares' ? SPARES[0] : null);
}
function resume() { startAudio(); const g = S.game; G = { mode: g.mode, who: g.who, cards: g.cards.map(k => Card.load(k)), i: g.i, at: 0, got: 0, log: [] }; begin(G.cards[G.i].up < 10 ? g.left : null); }
function begin(pins) { state = 'wait'; paused = false; lastSpeed = 0; closeMenu(); lane.job = null; lane.dropBall(); lane.rack(pins || ALL); settle(); for (const p of pals) p.show(false); setBumpers(); sheet(); turn(true); }
const keep = () => { if (G && (G.mode === 'full' || G.mode === 'quick') && G.cards.some(k => k.rolls.length) && !G.cards.every(k => k.done)) S.game = { mode: G.mode, who: G.who, i: G.i, left: lane.job?.kind === 'new' ? ALL : lane.pins.filter(p => !p.down && lane.isUp(p)).map(p => p.n), cards: G.cards.map(k => k.save()) }; save(); };
function settle() { // every ball back on the rack
  for (const b of A.balls) { b.position.copy(b.userData.home.p); b.quaternion.copy(b.userData.home.q); b.visible = true; b.userData.flipBox.visible = false; b.userData.back = 0; } ball = null; where = 'rack'; held = null; drag = null; A.blob(16, 0, 0, 0); sfx.roll(0, 0, 0);
}
function turn(first) { // whoever is up next
  const b = bot(), card = cur(); if (!b) O = ownerOf(G.who[G.i]); setBumpers(); quiet = 0; if (b) { state = 'bot'; wait = first ? 0.6 : 0.9; const p = palFor(b); if (p) { for (const q of pals) q.show(q === p); if (!p.up) { p.x = REST.x; p.z = REST.z; } p.up = true; } stage('watch'); if (card.ball === 0 || first) say(`${card.name}'s turn`, inXR() ? 'Hold the trigger to speed up' : 'Press and hold to speed up', '#8fe3ff', 2); ball = A.balls[{ easy: 1, club: 4, pro: 5 }[b]]; if (ball === A.balls[O.ball]) ball = A.balls[2]; where = 'rack'; lookScreen(); return; }
  for (const q of pals) { q.show(false); q.up = false; } state = 'ready'; stage('bowl'); ball = A.balls[O.ball]; const many = G.who.filter(p => !p.bot).length > 1, fresh = card.ball === 0 && !(card.frame === card.n - 1 && card.rolls.length > 2 * card.n - 2);
  if (many && fresh) say(`${card.name}'s turn`, inXR() ? 'Pass the headset over, then hold the trigger' : 'Your go', '#8fe3ff', 5); else if (first && G.mode === 'spares') say('Knock them all down', 'One ball for each set', '#8fe3ff', 2.4); rest(); lookScreen(); hint();
}
function rest() { // the ball waits: on the rack in a headset, at your feet on a screen
  if (!ball) return; ball.userData.back = 0; ball.visible = true; if (inXR()) { where = 'rack'; ball.position.copy(ball.userData.home.p); ball.quaternion.copy(ball.userData.home.q); ball.userData.flipBox.visible = false; } else { where = 'floor'; ball.position.set(stand, BALL_R, 0.02); }
}
function swapBall(i) { if (state !== 'ready' || where === 'lane') return; const b = ball; b.position.copy(b.userData.home.p); b.quaternion.copy(b.userData.home.q); b.userData.flipBox.visible = false; ball = A.balls[i]; rest(); }
const hint = () => { if (inXR() || state !== 'ready') return tip(''); tip((cur().rolls.length || G.at) > 1 ? '' : matchMedia('(pointer:coarse)').matches ? 'Slide the ball sideways to line up, then flick it up the lane' : 'Drag the ball sideways to line up, then flick it up the lane and let go'); };
// Where you stand: at the line to bowl, or off to the side while the computer bowls.
let spot = ''; function stage(s) { if (spot === s && s !== 'bowl') return; const was = spot; spot = s; if (inXR() && was !== s) recentre(false); if (inXR() && was !== s) blink = 1; }
let blink = 0; const lid = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false })); lid.renderOrder = 99; lid.visible = false; camera.add(lid);

function letFly(L, who = 'you') { // the ball leaves the hand
  lane.setBumpers(A.bumpersUp); before = lane.standing().length; G.left = lane.standing().map(p => p.n); lane.hits.length = 0; const b = lane.throwBall(L); where = 'lane'; state = 'roll'; quiet = 0; lastSpeed = Math.hypot(L.vx, L.vz); G.line = L; b.landed = false; b.fell = Math.max(0, L.y - BALL_R); hush(); tip(''); lookScreen(); if (who === 'you') { buzz(0.7, 40); }
}
function finish() { // everything has stopped: count, call it, and send in the machine
  const left = lane.standing(), down = Math.max(0, before - left.length), names = left.map(p => p.n), gutter = !!lane.ball?.gutter; sfx.roll(0, 0, 0); lane.dropBall(); sendBack(); state = 'count'; if (!bot()) { O.pins += down; if (O !== S) setTimeoutGame(0.01, saveO); }
  if (G.mode === 'spares') { const all = !left.length; G.log.push(all); G.at++; if (all) { G.got++; sfx.spare(); say('Got it!', `${G.got} out of ${G.at}`, '#5fe0c8'); A.u.uFlash.value = 0.7; } else say(gutter && !down ? 'Gutter ball' : 'Not that one', `${left.length} left standing`, '#ffb199', 1.8); const end = G.at >= SPARES.length; G.then = end ? 'over' : 'same'; machine('new', end ? ALL : SPARES[G.at]); sheet(); return; }
  const card = cur(), frame = card.frame, first = card.up === 10, nth = card.ball; card.add(down); const strike = first && down === 10, spare = !first && !left.length, run = card.streak, human = !bot();
  if (strike) { say(RUN[Math.min(run, 12)], run > 1 ? `${run} strikes in a row` : ['Every pin down!', 'All ten!', 'What a ball!'][Math.floor(Math.random() * 3)], '#ff8a5c', 2.8); sfx.strike(run); A.u.uFlash.value = 1; if (run > 1 || card.total > 200) A.confetti(0, 2.4, inXR() ? -2.4 : -HEAD + 4); if (human) { O.strikes++; O.run = Math.max(O.run, run); buzz(1, 160); } }
  else if (spare) { say('Spare!', 'Cleaned them up', '#5fe0c8', 2.2); sfx.spare(); A.u.uFlash.value = 0.6; if (human) O.spares++; }
  else if (!down) say(gutter ? 'Gutter ball' : 'Missed', '', '#cfe3ee', 1.5); else if (first && isSplit(names)) say('Split!', names.join(' and ').replace(/ and (?=.* and )/g, ', '), '#ffb199', 2.2); else say(String(down), first ? `${left.length} left` : left.length === 1 ? 'One left' : `${left.length} left`, '#ffd35c', 1.5);
  const p = G.pal; if (p && bot()) p.cheer(strike || spare || down >= 8);
  if (G.mode === 'practice' && card.done) G.cards[0] = new Card(card.name, card.n);
  const over = G.cards.every(k => k.done), swap = card.done || card.frame !== frame, fresh = swap || card.up === 10; if (swap) { let n = G.i; do n = (n + 1) % G.cards.length; while (G.cards[n].done && n !== G.i); G.then = over ? 'over' : 'next'; G.nextI = n; } else G.then = 'same'; void nth; machine(fresh ? 'new' : 'again', ALL); if (over) keepNothing(); else if (G.mode !== 'practice') { const i = G.i; if (swap) G.i = G.nextI; keep(); G.i = i; } else save(); sheet();
}
const keepNothing = () => { S.game = null; };
function machine(kind, set) { setTimeoutGame(0.55, () => { if (!G) return; lane.cycle(kind, set); sfx.machine(); state = 'machine'; }); }
let timers = []; function setTimeoutGame(s, f) { timers.push({ t: s, f, g: G }); }
function afterMachine() {
  if (G.then === 'over') return over(); if (G.then === 'next') { G.i = G.nextI; } sheet(); turn(false);
}
function over() {
  state = 'over'; for (const p of pals) { p.show(false); p.up = false; } let note = '', title = 'Final scores', rows;
  if (G.mode === 'spares') { title = `${G.got} out of ${SPARES.length}`; const rec = G.got > S.tricks; if (rec) S.tricks = G.got; note = rec ? 'New record!' : `Your record: ${S.tricks}`; rows = [[me().name, G.got, 'Spares picked up']]; }
  else {
    const order = G.cards.map((k, i) => ({ k, p: G.who[i] })).sort((a, b) => b.k.total - a.k.total), top = order[0], tie = order[1]?.k.total === top.k.total; rows = order.map(({ k }) => [k.name, k.total, `${k.strikes} strike${k.strikes === 1 ? '' : 's'}, ${k.spares} spare${k.spares === 1 ? '' : 's'}`]); if (order.length > 1) title = tie ? "It's a tie!" : `${top.k.name} wins!`; else title = top.k.total >= 200 ? 'Brilliant!' : top.k.total >= 130 ? 'Great game!' : 'Good game!';
    order.forEach(({ k, p }) => { if (p.bot) return; const mine = p.u === me().id, s = ownerOf(p), f = G.mode === 'full' ? 'best' : 'quick'; if (k.total > s[f]) { if (s[f] || G.mode === 'full') note = order.length > 1 ? `New record for ${k.name}!` : 'New record!'; s[f] = k.total; } if (G.mode === 'full') { s.games++; s.total += k.total; } if (p === top.p && order.length > 1 && !tie) s.wins++; if (!mine) write(p.u, s); });
  }
  G.result = { title, rows, note }; S.game = null; save(); sheet(); sfx.win(); if (!bot()) A.confetti(0, 2.5, 0.5); stage('bowl'); openMenu('over');
}
function sendBack() { const b = ball; if (!b) return; b.visible = false; b.userData.flipBox.visible = false; A.blob(16, 0, 0, 0); b.userData.back = -1.6; where = 'gone'; }

// ---------- the other bowlers ----------
const KITS = { easy: ['fielder4', { shirt: '#f2542d', pants: '#2a2d36', trim: '#f5dfbb', ink: '#fff' }], club: ['spinner', { shirt: '#7a2be0', pants: '#20242e', trim: '#f0a202', ink: '#fff' }], pro: ['bowler', { shirt: '#0e9594', pants: '#20242e', trim: '#f0a202', ink: '#fff' }] };
function palFor(b) { if (!people) return null; let p = pals.find(q => q.skill === b); if (!p) { p = new Bowler(scene, people, KITS[b][0], KITS[b][1], PALS[b]); p.skill = b; pals.push(p); } return G.pal = p; }
loadPeople().then(P => {
  people = P; for (const [l, kind, kit, name] of [[-1, 'fielder1', { shirt: '#d8283c', pants: '#23252c', trim: '#f5dfbb', ink: '#fff' }, 'Mick'], [1, 'fielder4', { shirt: '#1d5fe0', pants: '#2b2f3a', trim: '#ffffff', ink: '#fff' }, 'Deano']]) { const b = new Bowler(scene, P, kind, kit, name, l * PITCH), m = A.makeBall(l < 0 ? 0 : 5); m.visible = false; scene.add(m); neighbours.push({ b, l, ball: m, t: 2 + Math.random() * 4, step: 'wait', sweep: 9 }); if (l > 0) { b.x = -0.45; } }
}).catch(e => console.warn('The other bowlers did not load:', e.message));
const homeOf = n => n.l > 0 ? -0.45 : REST.x; // the ball return is between you and the lane on your right
function nextDoor(dt) {
  for (const n of neighbours) { const b = n.b; b.update(dt); A.blob(100 + (n.l > 0), b.lane + b.x, b.z, 0.75); n.t -= dt;
    if (n.step === 'wait' && n.t < 0) { n.step = 'run'; n.tape = A.tapes[Math.floor(Math.random() * A.tapes.length)]; if (!n.tape) { n.step = 'none'; continue; } n.ball.visible = true; b.bowl(0.18, () => { n.step = 'roll'; n.t = 0; n.at = 0; n.rang = false; }); }
    if (n.step === 'run') n.ball.position.copy(b.hand);
    if (n.step === 'roll') { n.at += dt; A.play(n.tape, n.at, n.l, n.ball); if (!n.rang && n.ball.position.z < -HEAD + 0.2) { n.rang = true; sfx.next(n.l * PITCH, -HEAD, n.tape.down); } if (n.at > n.tape.n / 30 + 0.3) { n.step = 'sweep'; n.t = 0; n.at = 0; n.ball.visible = false; A.blob(18 + (n.l > 0), 0, 0, 0); b.cheer(n.tape.down >= 9); b.goal = { x: homeOf(n), z: REST.z, face: Math.PI }; } }
    if (n.step === 'sweep') { const t = n.at += dt, k = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, m = A.sweeps[n.l]; m.position.set(n.l * PITCH, 1 - 0.885 * (k(t / 0.4) - k((t - 3.4) / 0.4)), -HEAD + 0.42 - (TAIL - HEAD + 0.5) * (k((t - 0.5) / 0.8) - k((t - 1.4) / 0.7))); if (t > 1.2 && !n.clean) { n.clean = true; n.up = 0.8; } if (n.clean && t > 1.3) A.reset(n.l, 0.8 * (1 - k((t - 2.2) / 0.7))); else if (t > 0.6) { A.play(n.tape, 99, n.l, n.ball); n.ball.visible = false; if (t > 0.95) A.reset(n.l, 0.8); } if (t > 3.9) { A.reset(n.l); n.clean = false; n.step = 'wait'; n.t = 3 + Math.random() * 9; } }
  }
}

// ---------- controllers ----------
const past = [], ray = new THREE.Raycaster(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), GRIP = new THREE.Vector3(-0.78, -0.62, -0.06).normalize().multiplyScalar(BALL_R + 0.012).add(new THREE.Vector3(-0.004, -0.035, 0));
const lineG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -3)]);
const hands = [0, 1].map(i => {
  const c = renderer.xr.getController(i), grip = renderer.xr.getControllerGrip(i), h = { c, grip, src: null, was: [], line: new THREE.Line(lineG, new THREE.LineBasicMaterial({ color: 0xffe08a })) }; h.line.visible = false; c.add(h.line); rig.add(c, grip);
  c.addEventListener('connected', e => { h.src = e.data; if (h.model) h.model.scale.x = e.data.handedness === 'left' ? -1 : 1; }); c.addEventListener('disconnected', () => { h.src = null; if (held === h) drop(); });
  for (const k of ['select', 'squeeze']) { c.addEventListener(k + 'start', () => { if (menuOpen()) { if (k === 'select') { aimFrom(h); clickMenu(); } return; } grab(h, k); }); c.addEventListener(k + 'end', () => { if (held === h && h.by === k) release(h); }); } return h;
});
new GLTFLoader().loadAsync(new URL('../cricket/models/hand.glb', import.meta.url).href).then(({ scene: s }) => { // a gloved hand, fingers round the ball (WebXR Input Profiles, MIT, see ../cricket/models/HAND-LICENSE.md)
  const J = {}; let skin; s.traverse(n => { if (n.isBone) J[n.name] = n; if (n.isSkinnedMesh) skin = n; }); s.updateMatrixWorld(true); const F = ['index', 'middle', 'ring', 'pinky'], bend = (n, a) => { const b = J[n], q = b.getWorldQuaternion(new THREE.Quaternion()), w = b.parent.getWorldQuaternion(new THREE.Quaternion()); q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, -1), a)); b.quaternion.copy(w.invert().multiply(q)); s.updateMatrixWorld(true); };
  for (const f of [...F, 'thumb']) { const k = f === 'thumb' ? ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'] : ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(e => `${f}-finger-${e}`); for (let i = 1; i < k.length; i++) J[k[i - 1]].attach(J[k[i]]); } s.updateMatrixWorld(true);
  for (const f of F) { bend(f + '-finger-phalanx-proximal', 0.42); bend(f + '-finger-phalanx-intermediate', 0.5); bend(f + '-finger-phalanx-distal', 0.35); } bend('thumb-metacarpal', 0.45); bend('thumb-phalanx-distal', 0.3);
  const g = skin.geometry.clone(), p = g.attributes.position, v = new THREE.Vector3(); skin.skeleton.update(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); skin.applyBoneTransform(i, v); v.applyMatrix4(skin.matrixWorld); p.setXYZ(i, v.x, v.y, v.z); } for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g.computeVertexNormals();
  for (const h of hands) { h.model = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x33363f, roughness: 0.6, envMap: A.env, envMapIntensity: 0.6, side: THREE.DoubleSide })); if (h.src?.handedness === 'left') h.model.scale.x = -1; h.grip.add(h.model); }
}).catch(e => console.warn('Hand not loaded:', e.message));
const buzz = (s, ms, h = held || lastHand) => { try { h?.src?.gamepad?.hapticActuators?.[0]?.pulse(s, ms); } catch { /* no rumble */ } }; let lastHand = null;
function inHand(h, p, q) { h.grip.updateWorldMatrix(true, false); h.grip.matrixWorld.decompose(v1, q, v2); p.copy(GRIP); if (h.src?.handedness === 'left') p.x *= -1; return p.applyQuaternion(q).add(v1); }
function grab(h, by) {
  if (state !== 'ready' || held || !h.src || !['rack', 'floor'].includes(where)) return; inHand(h, v2, q1); const pick = A.balls.findIndex(b => b.visible && b.userData.back === 0 && b.position.distanceTo(v2) < 0.2); if (pick >= 0 && pick !== O.ball) { swapBall(pick); O.ball = pick; saveO(); say(`${BALLS[pick].lb} pounds`, '', '#8fe3ff', 1); }
  held = h; lastHand = h; h.by = by; where = 'hand'; past.length = 0; ball.userData.flipBox.visible = false; if (word.said?.[1]?.startsWith('Pass')) hush(); buzz(0.5, 40, h); sfx.pick(); startAudio();
}
const drop = () => { held = null; if (state === 'ready' && ball) rest(); };
function track(dt) { // remember the last moments of the swing
  const h = held; if (!h) return; if (h.grip.visible) { inHand(h, ball.position, ball.quaternion); past.push({ t: time, p: ball.position.clone(), q: ball.quaternion.clone() }); while (past.length > 40) past.shift(); }
}
// How the ball leaves the hand: the quickest part of the swing, the way it was going then, and how the wrist was turning.
export function readSwing(P, now) {
  const L = P.filter(s => now - s.t < 0.2); if (L.length < 3) return null; let best = 0; const V = []; for (let i = 2; i < L.length; i++) { const d = L[i].t - L[i - 2].t; if (d > 0.004) V.push({ t: L[i - 1].t, v: L[i].p.clone().sub(L[i - 2].p).divideScalar(d) }); } if (!V.length) return null;
  V.sort((a, b) => a.t - b.t); for (const s of V) best = Math.max(best, Math.min(9, s.v.length())); const v = new THREE.Vector3(); let w = 0; for (const s of V) { const k = s.v.length() ** 2 * Math.exp(-(now - s.t) * 9); v.addScaledVector(s.v, k); w += k; } if (w) v.divideScalar(w); const end = V.at(-1).v;
  const a = L[Math.max(0, L.length - 8)], b = L.at(-1), dq = b.q.clone().multiply(a.q.clone().invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const ang = 2 * Math.acos(clamp(dq.w, -1, 1)), s = Math.sqrt(Math.max(1e-9, 1 - dq.w * dq.w)), twist = b.t > a.t ? dq.z / s * ang / (b.t - a.t) : 0; // turning about the line down the lane
  return { speed: best * 0.6 + v.length() * 0.4, v, end, yaw: Math.atan2(v.x, -v.z), twist };
}
function release(h) {
  const r = readSwing(past, time); held = null; if (state !== 'ready') return; const p = ball.position.clone(); past.length = 0;
  if (!r || r.speed < 1.1) { where = 'rack'; rest(); say('Swing it', 'Let go as your hand comes through', '#8fe3ff', 1.8); return; }
  if (r.v.z > 0.4 * r.speed) { oops = 2.4; letFly({ x: p.x, y: p.y, z: p.z, vx: r.v.x * 0.5, vy: clamp(r.v.y, -1, 1), vz: Math.min(4, r.v.z), side: 0, roll: r.v.z * 5, kg: BALLS[O.ball].kg }); state = 'oops'; say('Wrong way!', 'Have another go', '#ffb199', 2.2); return; } // behind you
  if (p.z > 1.6 && r.speed < 1.6) { rest(); return; } letFly(launch({ x: clamp(p.x, -0.75, 0.75), y: Math.min(p.y, 0.8), z: p.z, speed: r.speed, yaw: r.yaw, twist: r.twist, vy: r.end.y }, { help: O.help, kg: BALLS[O.ball].kg, left: lane.standing().map(q => q.n), hand: h.src?.handedness === 'left' ? -1 : 1 }));
}
let oops = 0;
function recentre(turnToo = true) { // put your head where you should stand, looking down the lane
  if (!inXR()) return; const f = v1.set(0, 0, -1).applyQuaternion(camera.quaternion), u = v2.set(0, 1, 0).applyQuaternion(camera.quaternion); f.multiplyScalar(Math.max(0, u.y)).addScaledVector(u, -f.y); const a = turnToo ? Math.atan2(f.x, -f.z) : rig.rotation.y; rig.rotation.y = a; const p = camera.position.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a), watch = spot === 'watch'; rig.position.set((watch ? -1.05 : 0) - p.x, 0, (watch ? 2.5 : 0.75) - p.z); rig.updateMatrixWorld(true); if (panel.visible) hangMenu();
}
let fresh = 0;
function controls(dt) {
  let x = 0, z = 0; for (const h of hands) { const g = h.src?.gamepad; h.line.visible = menuOpen() && !!h.src; if (!g) continue; x += g.axes[2] || 0; z += g.axes[3] || 0; const press = i => { const p = !!g.buttons[i]?.pressed, r = p && !h.was[i]; h.was[i] = p; return r; }; if (press(5) || press(4)) { if (paused) unpause(); else pause(); } if (press(3)) recentre(); }
  if (!menuOpen() && Math.hypot(x, z) > 0.2) { camera.updateWorldMatrix(true, false); const p = v1.setFromMatrixPosition(camera.matrixWorld), mx = clamp(p.x + x * dt * 0.9, -1.5, 1.35) - p.x, mz = clamp(p.z + z * dt * 1.1, 0.15, 4.4) - p.z; rig.position.x += mx; rig.position.z += mz; rig.updateMatrixWorld(true); }
  if (menuOpen()) for (const h of hands) if (h.src && (aimFrom(h), hover >= 0)) break; if (fresh > 0 && (fresh -= dt) <= 0) recentre();
}
function aimFrom(h) { h.c.updateWorldMatrix(true, false); ray.ray.origin.setFromMatrixPosition(h.c.matrixWorld); ray.ray.direction.set(0, 0, -1).transformDirection(h.c.matrixWorld); aimMenu(); }
function aimMenu() { panel.updateWorldMatrix(true, false); const hit = ray.intersectObject(panel)[0]; let n = -1; if (hit) { const x = hit.uv.x * MW, y = (1 - hit.uv.y) * MH; n = buttons.findIndex(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); } if (n !== hover) { hover = n; if (n >= 0) sfx.hover(); drawMenu(); } }
function clickMenu() { const b = buttons[hover]; if (!b) return; sfx.click(); b.fn(); if (menuOpen() || state === 'over') { if (!inXR()) hover = -1; drawMenu(); } }

// ---------- mouse and touch: the ball follows your finger, and a flick sends it ----------
const el = renderer.domElement, mouse = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BALL_R), setMouse = e => mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
el.addEventListener('contextmenu', e => e.preventDefault());
el.addEventListener('pointerdown', e => {
  if (inXR() || state === 'title') return; setMouse(e); if (panel.visible) { ray.setFromCamera(mouse, camera); aimMenu(); clickMenu(); return; } if (state !== 'ready' || where === 'lane' || drag) return; try { el.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, bx: ball.position.x, path: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }] }; where = 'hand'; startAudio(); sfx.pick();
});
el.addEventListener('pointermove', e => { if (inXR()) return; setMouse(e); if (panel.visible) { ray.setFromCamera(mouse, camera); aimMenu(); el.style.cursor = hover >= 0 ? 'pointer' : ''; return; } if (drag?.id === e.pointerId) { const all = e.getCoalescedEvents?.(); for (const q of all?.length ? all : [e]) drag.path.push({ t: q.timeStamp, x: q.clientX, y: q.clientY }); drag.x = e.clientX; drag.y = e.clientY; } });
export function readFlick(path, H, goal) { // the last moments of the drag. goal: which way the pins are, on the screen
  const e = path.at(-1), L = path.filter(p => e.t - p.t < 110); if (L.length < 2) return null; const a = L[0], d = Math.max(8, e.t - a.t) / 1000, vx = (e.x - a.x) / d / H, vy = (a.y - e.y) / d / H, up = Math.hypot(vx, vy); let yaw = Math.atan2(vx, vy) - goal; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); return { up: vy, speed: clamp(1.6 + up * 1.35, 1.6, 6.8), yaw: yaw * 0.6 };
}
const letGoMouse = e => {
  if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (state !== 'ready') return; d.path.push({ t: e.timeStamp, x: e.clientX, y: e.clientY }); const b = v1.copy(ball.position).project(camera), t = v2.set(ball.position.x * 0.5, 0.2, -HEAD).project(camera), r = readFlick(d.path, innerHeight, Math.atan2((t.x - b.x) * innerWidth, (t.y - b.y) * innerHeight));
  if (!r || r.up < 0.55) { stand = clamp(ball.position.x, -0.42, 0.42); rest(); return; } const x = clamp(ball.position.x, -0.45, 0.45); stand = x; letFly(launch({ x, y: BALL_R + 0.02, z: Math.min(0, ball.position.z), speed: r.speed, yaw: r.yaw, twist: spinNow() }, { help: O.help, kg: BALLS[O.ball].kg, left: lane.standing().map(q => q.n) }));
};
el.addEventListener('pointerup', letGoMouse); el.addEventListener('pointercancel', () => { if (drag) { drag = null; rest(); } });
const slider = $('spin').querySelector('input'), spinNow = () => { const v = +slider.value; return Math.abs(v) < 0.06 ? 0 : -Math.sign(v) * (2 + Math.abs(v) * 17); };
$('menu').onclick = pause; const keys = new Set(); addEventListener('keydown', e => { if (e.target === $('name')) return; if (e.key === 'Escape') { if (paused) unpause(); else pause(); } keys.add(e.key); if (e.key.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => keys.clear());
function dragBall(dt) {
  if (keys.size && where === 'floor') { const m = keys.has('ArrowRight') - keys.has('ArrowLeft'); if (m) { stand = clamp(stand + m * dt * 0.5, -0.42, 0.42); ball.position.x = stand; } }
  if (!drag) return; const k = 1.15 / innerHeight, dx = (drag.x ?? drag.x0) - drag.x0, dy = (drag.y ?? drag.y0) - drag.y0; ball.position.set(clamp(drag.bx + dx * k, -0.45, 0.45), BALL_R + clamp(dy * k * 0.35, 0, 0.35), 0.02 + clamp(dy * k * 2.4, -0.55, 0.85)); ball.rotation.x = ball.position.z * 6;
}

// ---------- every frame ----------
const look = new THREE.Vector3(0, 0.8, -9), eye = new THREE.Vector3(0, 1.5, 3.1);
function screenCamera(dt) { // on a screen, the camera follows the ball down and watches the pins fall
  const tall = clamp(1.15 - camera.aspect, 0, 0.7); let e = v1, l = v2, r = 3; const b = lane.ball?.body.translation(), far = ['roll', 'count', 'machine', 'bot'].includes(state);
  if (menuOpen() || state === 'title' || state === 'over') { const a = time * 0.12; e.set(Math.sin(a) * 1.4, 1.75, 3.2 + Math.cos(a) * 0.5); l.set(0, 1.0, -9); }
  else if (state === 'bot' && !b) { e.set(-0.5 + tall * 0.3, 1.7, 6.1 + tall); l.set(0.15, 0.8, -4); r = 3.5; }
  else if (far && (b || where === 'gone')) { const z = b ? Math.max(b.z, -HEAD) : -HEAD; e.set((b?.x || 0) * 0.35 - (bot() ? 0.75 * clamp((z + 9) / 5, 0, 1) : 0), 1.5 + 0.35 * clamp(-z / HEAD, 0, 1), Math.max(z + 3.3, -HEAD + 2.7 + tall * 1.7)); l.set(0, 0.12, Math.max(z - 7, -HEAD - 0.42)); r = 5; if (state === 'machine' && lane.job && lane.job.t > (lane.job.kind === 'new' ? 2.2 : 3.1)) { e.set(stand * 0.5, 1.45, 2.8); l.set(0, 0.2, -7); r = 3.2; } }
  else { e.set((ball && where !== 'gone' ? stand : 0) * 0.55, 1.42 + tall * 0.2, 2.6 + tall * 1.1); l.set(0, 0.1 - tall * 0.1, -7); r = 4; }
  if (dt > 0.5) { eye.copy(e); look.copy(l); } eye.lerp(e, ease(r, dt)); look.lerp(l, ease(r, dt)); camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld();
  const near = clamp((camera.position.z + HEAD - 3.8 - tall * 1.7) / 2.5, 0, 1); A.mural.opacity = near; A.mural.transparent = near < 1; A.front.visible = near > 0.02; // the wall over the pins clears so you can see them
  if (panel.visible) { const h = Math.tan(camera.fov * Math.PI / 360) * 2, d = Math.max(1.6 / h, 1.29 / (h * camera.aspect)) * 1.04; panel.position.set(0, 0, -d).applyMatrix4(camera.matrixWorld); panel.quaternion.copy(camera.quaternion); }
}
let film = 0;
function tick(dt) {
  dt = Math.min(dt, 0.06); time += dt; A.tick(dt); nextDoor(dt); const live = !menuOpen();
  if (inXR()) { controls(dt); if (live) track(dt); } else if (live && state === 'ready') dragBall(dt);
  if (live && G) {
    for (const t of timers.slice()) if ((t.t -= dt) <= 0) { timers.splice(timers.indexOf(t), 1); if (t.g === G) t.f(); }
    const job = lane.job; lane.update(dt); const b = lane.ball;
    if (b) {
      const p = b.body.translation(), q = b.body.rotation(), v = b.body.linvel(), sp = Math.hypot(v.x, v.z); ball.position.set(p.x, p.y, p.z); ball.quaternion.set(q.x, q.y, q.z, q.w); ball.visible = p.z > -TAIL - 1; const u = ball.userData; u.flipBox.visible = ball.visible && Math.abs(p.x) < LANE_W / 2; u.flip.position.copy(ball.position); u.flip.quaternion.copy(ball.quaternion); A.blob(16, p.x, p.z, p.y > 0.09 && p.z > -TAIL ? 0.36 / (1 + p.y * 1.5) : 0);
      if (!b.landed && p.y < BALL_R + 0.012) { b.landed = true; sfx.drop(Math.sqrt(2 * 9.81 * Math.max(0.01, b.fell)), p.x, p.z); } if (b.gutter && !b.clunk) { b.clunk = true; sfx.gutter(p.x, p.z); } sfx.roll(b.landed && p.z > -TAIL ? sp : 0, p.x, p.z, b.gutter);
      if (b.hit && !b.rang) { b.rang = true; sfx.crash(sp, Math.max(0, before - 2), -HEAD); buzz(0.45, 70); }
      if (state === 'oops') { if ((oops -= dt) < 0 || p.z > 4.6) { lane.dropBall(); sfx.roll(0, 0, 0); state = 'ready'; rest(); lookScreen(); } }
      else if (state === 'roll') { const done = p.z < -TAIL || p.y < -0.25 || (b.gutter && p.z < -HEAD - 0.6) || b.t > 16; if (done) { quiet += dt; if ((quiet > 0.9 && lane.settled()) || quiet > 4.5) finish(); } }
    } else if (ball && where === 'floor') { const u = ball.userData; u.flipBox.visible = ball.position.z < 0; u.flip.position.copy(ball.position); A.blob(16, ball.position.x, ball.position.z, 0.36); } else if (where === 'hand') A.blob(16, ball.position.x, ball.position.z, 0.34 / (1 + ball.position.y * 1.6)); else A.blob(16, 0, 0, 0);
    for (const h of lane.hits.splice(0)) sfx.knock(h.J, h.x, h.z); if (job && !lane.job && state === 'machine') afterMachine(); if (job && Math.floor(job.t * 4) !== Math.floor((job.t - dt) * 4) && G) sheet();
    if (state === 'bot' && (wait -= dt) <= 0 && !lane.job) { const p = G.pal && people ? G.pal : null, k = bot(); if (!p) { wait = 1e9; ball.visible = true; letFly(botThrow(lane.standing().map(q => q.n), k), 'bot'); } else if (!p.goal && Math.hypot(p.x - REST.x, p.z - REST.z) < 0.4 && p.t < 0) { wait = 1e9; const T = botThrow(lane.standing().map(q => q.n), k); ball.userData.back = 0; ball.visible = true; where = 'hand'; p.bowl(T.x, at => letFly({ ...T, y: Math.min(0.3, at.y), z: at.z }, 'bot')); } else if (!p.goal && p.t < 0) p.go(REST.x, REST.z, Math.PI); }
    if (state === 'machine' && G.pal?.up && G.pal.t < 0 && !G.pal.goal && !(G.pal.mood > 0)) G.pal.go(REST.x, REST.z, Math.PI);
  }
  pals.forEach((p, i) => { if (p.root.visible && live) { p.update(dt); if (p.holding && ball) ball.position.copy(p.hand); } A.blob(103 + i, p.x, p.z, p.root.visible ? 0.75 : 0); });
  for (const b of A.balls) if (b.userData.back) { const u = b.userData, t = u.back += dt; if (t > 0) { if (!b.visible && !u.rolled) { b.visible = true; u.rolled = true; sfx.back(); } const k = Math.min(1, t / 1.5), z0 = A.rack.z0 - 0.3, z = z0 + (u.home.p.z - z0) * (1 - (1 - k) ** 2); b.position.set(u.home.p.x, u.home.p.y, z); b.quaternion.setFromAxisAngle(v1.set(1, 0, 0), (z - u.home.p.z) / BALL_R).multiply(u.home.q); if (k === 1) { u.back = 0; u.rolled = false; } } else if (u.back === 0) u.back = 0.001; }
  A.showPins(lane); if (word.t > 0) { word.t -= dt; const on = inXR(); word.m.visible = on; if (on) { word.m.position.set(0, 0.95, state === 'bot' || spot === 'watch' ? -2.5 : -3.6); const s = Math.min(1, word.t * 5); word.m.scale.setScalar(0.9 + 0.1 * s); word.m.material.opacity = s; } if (word.t <= 0) hush(); }
  if (blink > 0) { blink = Math.max(0, blink - dt * 2.8); lid.material.opacity = blink; } lid.visible = blink > 0;
  if (!inXR()) screenCamera(dt); camera.updateWorldMatrix(true, false); v1.setFromMatrixPosition(camera.matrixWorld); listen(v1, v2.set(0, 0, -1).transformDirection(camera.matrixWorld), new THREE.Vector3(0, 1, 0).transformDirection(camera.matrixWorld)); if (inXR()) pace(dt);
}
// If the headset cannot keep up, blur the edges of the view a little more.
let slow = 0, frames = 0, spent = 0; function pace(dt) { frames++; spent += dt; if (frames < 144) return; const want = renderer.xr.getSession()?.frameRate || 72, got = frames / spent; frames = spent = 0; slow = got < want * 0.9 ? slow + 1 : 0; if (slow === 2) renderer.xr.setFoveation(1); }
function render() { film++; const busy = lane.ball || lane.job; if (film % (busy ? 2 : 20) === 0 && (inXR() || camera.position.z > -5)) A.film(); renderer.render(scene, camera); }
const clock = new THREE.Clock(); const hurry = () => G && !menuOpen() && bot() && (pressing || hands.some(h => h.src?.gamepad?.buttons[0]?.pressed)); let pressing = false; addEventListener('pointerdown', () => { pressing = true; }); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => { pressing = false; });
const loop = () => { const dt = clock.getDelta(); tick(dt); if (hurry()) for (let i = 0; i < 3; i++) tick(Math.min(dt, 0.02)); render(); }; renderer.setAnimationLoop(loop);
const fit = () => { camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 66 : 55; camera.updateProjectionMatrix(); if (!inXR()) renderer.setSize(innerWidth, innerHeight); }; addEventListener('resize', fit); fit(); screenCamera(9);
A.glow(S.glow); sheet();

// ---------- the front page ----------
const field = $('name'), first = me(); field.value = /^Player \d$/.test(first.name) ? '' : first.name; const enter = () => { const n = field.value.trim(); if (n && n !== me().name) { if (/^Player \d$/.test(me().name)) rename(n); else { const was = Users.users().find(u => u.name.toLowerCase() === n.toLowerCase()), id = was ? was.id : Users.addUser(n); if (id !== null && Users.pickUser(id)) { S = O = read(id); for (const k in others) delete others[k]; } } } /* a different name is a different person, with their own save */ startAudio(); Users.keepSafe(); };
$('pc').disabled = false; $('pc').onclick = () => { enter(); $('start').hidden = true; state = 'menu'; openMenu('home'); };
const ready = async () => { let ok = false; try { ok = await navigator.xr?.isSessionSupported('immersive-vr'); } catch { /* not allowed here */ } $('vr').disabled = !ok; $('vr').hidden = !ok; $('msg').textContent = ok ? 'Hold the trigger to hold your ball, swing your arm, and let go.' : 'Open this page in a headset to bowl for real, or play right here.'; }; ready(); navigator.xr?.addEventListener?.('devicechange', ready);
navigator.xr?.addEventListener?.('sessiongranted', async () => { await ready(); $('vr').click(); }); // came here from the cricket without taking the headset off
$('vr').onclick = async () => { enter(); try { const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] }); await renderer.xr.setSession(s); $('start').hidden = true; if (state === 'title') state = 'menu'; if (state === 'menu') openMenu('home'); else if (G && !paused && state !== 'over') { rest(); } fresh = 0.35; lookScreen(); s.addEventListener('end', () => { rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); held = null; if (state === 'ready') { rest(); pause(); } $('start').hidden = false; $('hud').hidden = true; fit(); }); } catch (e) { $('msg').textContent = 'VR did not start: ' + e.message; } };
addEventListener('pagehide', () => { if (G && state !== 'over' && state !== 'menu') keep(); });
window.__bowl = { get state() { return state; }, get G() { return G; }, get S() { return S; }, get buttons() { return buttons; }, get page() { return page; }, get where() { return where; }, get ball() { return ball; }, get paused() { return paused; }, lane, A, camera, rig, renderer, scene, tick, render, start, pause, letFly, launch, heard, hands, grab, release, track, past, word, soundsReady, neighbours, pals, panel, drawMenu, get O() { return O; }, press(l) { const b = buttons.find(q => q.label.startsWith(l)); if (!b) throw new Error('no button ' + l + ' in ' + buttons.map(q => q.label)); b.fn(); if (menuOpen() || state === 'over') drawMenu(); }, get people() { return !!people; } };
