// Playing somebody on another headset. Two headsets talk straight to each other, over the same link the cricket uses.
// o: { sport, v (goes up whenever the messages change), rows(ui, y) the choices, about(), start() → what the host sends to set a match up, begin(opts, host), message(m), pose() → how you are standing, home() → leave a match }
// K.net: live (a match is on), up (joined), host, name, seen (how they are standing), lag (seconds one way), send(m) (it adds g, the number of the match, so do not use that name), done() when a match is finished, left() when you leave it.
import * as THREE from 'three';
import { openLink, findMatch, newCode } from '../cricket/net.js';
import { openVoice, askMic, micAllowed, canTalk } from '../cricket/voice.js';
import { sfx } from '../cricket/audio.js';
import * as Users from '../cricket/saves.js';
import { WHO } from './hero.js';

export const num = (v, lo, hi, or = 0) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
export const arr = (a, n, m = 60) => { if (!Array.isArray(a) || a.length !== n || a.some(v => !Number.isFinite(v) || Math.abs(v) > m)) throw Error('Bad message'); return a; };
export const cleanName = n => typeof n === 'string' ? n.replace(/[^\p{L}\p{N} '’-]/gu, '').trim().slice(0, 16) : '';
const colour = (c, or) => Number.isInteger(c) && c >= 0 && c <= 0xffffff ? c : or;
export const cleanLook = l => ({ who: WHO.includes(l?.who) ? l.who : 'fielder1', shirt: colour(l?.shirt, 0xd8342a), pants: colour(l?.pants, 0x15171c), trim: colour(l?.trim, 0xffffff), hat: l?.hat === null ? null : colour(l?.hat, 0xffffff), left: !!l?.left });
export const round = v => Math.round(v * 1000) / 1000;

export function online(K, o) {
  let link = null, room = null, note = '', typed = '', talkNote = '', box = [], poseT = 0, pingT = 0, since = 0, wasAway = false, mine = false, theirs = false;
  const N = K.net = { live: false, up: false, over: false, host: false, name: '', look: null, seen: null, lag: 0.04, game: 0, voice: null }, look = () => { if (K.menuOpen()) K.draw(); }, set = () => Users.load(), keep = f => { const s = Users.load(), n = Users.users().find(u => u.on).name; s.name = /^Player \d$/.test(n) ? '' : n; f(s); Users.store(s); };
  const raw = m => link?.send(m), who = () => N.name || (room?.quick ? 'Your opponent' : 'Your friend'); N.send = m => { if (N.live) raw({ ...m, g: N.game }); };
  const shut = () => { const l = link; N.voice?.close(); N.voice = null; sfx.duck(false); K.duck?.(false); link = null; room = null; N.up = N.live = N.over = false; N.seen = N.look = null; box = []; tag.visible = false; try { l?.close(); } catch { /* already gone */ } };
  N.left = () => { if (N.live || N.up) shut(); note = ''; }; // you went back to the menu
  // ---------- joining up ----------
  function join(host, code, quick) {
    shut(); typed = ''; note = quick ? 'Looking for a player' : host ? 'Waiting for your friend' : 'Connecting'; const me = room = { host, code, quick }; N.name = ''; mine = theirs = false; let met = false;
    const on = {
      wait: () => { if (room !== me) return; if (quick) note = 'Nobody is waiting yet. You are first in line.'; look(); },
      open: h => { if (room !== me) return; if (quick) me.host = h; N.host = me.host; N.up = true; since = 0; N.seen = null; note = 'Connected'; raw({ k: 'hi', v: o.v, n: quick || K.me() === 'You' ? '' : K.me(), look: { ...K.hero.look(), left: (K.S.bats || K.S.hand) === 'left' } }); if (!quick && canTalk()) { N.voice = openVoice(raw, N.host, { change: look }); N.voice.volume(set().hear ?? 1); talkOn(); } sfx.cheer(0.4, 1); look(); },
      message: m => { if (room !== me) return; try { since = 0;
        if (m.k === 'hi') { if (met) return; met = true; if (m.v !== o.v) { note = 'One of you has an older version of the game. Both close the page, open it again and have another go.'; const n = note; shut(); note = n; look(); return; } N.name = room.quick ? '' : cleanName(m.n); N.look = cleanLook(m.look); if (N.host) setTimeout(() => { if (room === me) startUp(); }, 900); look(); }
        else if (m.k === 'start') { if (!N.host && met) { N.game = m.g | 0; begin(m.o || {}); } } else if (m.k === 'again') { theirs = true; if (mine) startUp(); look(); }
        else if (m.k === 'p') { N.seen = m; if (N.look && m.l !== undefined && !!m.l !== N.look.left) { N.look.left = !!m.l; o.side?.(N.look.left); } /* they have changed hands */ } else if (m.k === 't') raw({ k: 'u', t: m.t }); else if (m.k === 'u') { const d = (performance.now() - m.t) / 2000; if (d >= 0 && d < 3) N.lag += (Math.min(0.4, d) - N.lag) * 0.3; }
        else if (m.k === 'vc') N.voice?.hear(m); else if (N.live && m.g === N.game && box.length < 400) box.push(m); } catch (e) { console.error(e); } },
      closed: why => { if (room !== me) return; const was = N.live, over = N.over; if (why === 'left') why = `${who()} left.`; shut(); if (was && !over) o.home(); note = why; /* going home wipes the note, so it is written after */ if (was && !over) K.go('online'); else look(); },
    };
    link = quick ? findMatch(`${o.sport}${o.v}`, on) : openLink(host, `${o.sport}-${code}`, on); look();
  }
  const begin = opts => { N.live = true; N.over = false; mine = theirs = false; box = []; wasAway = false; since = 0; note = ''; K.rp?.clear(); K.sd?.stop?.(); o.begin(opts, N.host); }, startUp = () => { if (!N.host || !N.up) return; const s = o.start(); N.game = (N.game + 1) % 1e6; raw({ k: 'start', g: N.game, o: s }); begin(s); };
  N.done = () => { N.over = true; }; N.who = who;
  // ---------- every frame, paused or not ----------
  N.tick = dt => {
    if (!N.up) return; const gap = since; since += dt; if (gap <= 5 && since > 5 && N.live && !N.over) K.say(`Waiting for ${who().replace(/^Your/, 'your')}`, 'They may have taken the headset off', '#ffc93c', 20); if (gap > 5 && since < 1) K.hush(); if (since > 45) { link.close(); const was = N.live && !N.over, w = `${who()} left.`; shut(); if (was) o.home(); note = w; if (was) K.go('online'); else look(); return; }
    if ((poseT += dt) > 0.04) { poseT = 0; const p = N.live ? o.pose() : null; raw({ k: 'p', z: K.paused ? 1 : 0, l: (K.S.bats || K.S.hand) === 'left' ? 1 : 0, ...(p || {}) }); } if ((pingT += dt) > 1) { pingT = 0; raw({ k: 't', t: performance.now() }); }
    const away = !!N.seen?.z; if (N.live && !N.over && away !== wasAway) { wasAway = away; if (away) K.say('Paused', `${who()} has stopped for a moment`, '#ffc93c', 600); else K.hush(); }
    if (!K.paused && N.live) for (const m of box.splice(0)) try { o.message(m); } catch (e) { console.error(e); } { const t = !!N.voice?.talking(dt); sfx.duck(t); K.duck?.(t); }
  };
  N.away = () => N.live && !N.over && (wasAway || since > 5);
  // Their name over their head, with a mark while they are talking.
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false })); tag.visible = false; tag.renderOrder = 7; K.scene.add(tag); let tagged = '';
  N.tag = (at, size = 0.5) => { tag.visible = !!at && N.live; if (!tag.visible) return; const talk = !!N.voice?.talking(0), k = who() + talk; if (k !== tagged) { tagged = k; const g = c.getContext('2d'); g.clearRect(0, 0, 512, 96); g.font = '800 50px system-ui,sans-serif'; const w = Math.min(500, g.measureText(who()).width + (talk ? 110 : 48)); g.fillStyle = 'rgba(8,14,30,.72)'; g.beginPath(); g.roundRect(256 - w / 2, 8, w, 80, 24); g.fill(); g.fillStyle = talk ? '#7df0ae' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(who(), 256 + (talk ? 28 : 0), 50, w - 40); if (talk) for (const [i, h] of [[0, 18], [1, 38], [2, 24]]) g.fillRect(256 - w / 2 + 24 + i * 13, 48 - h / 2, 8, h); tx.needsUpdate = true; } tag.position.set(at.x, at.y + 0.3, at.z); tag.scale.set(size, size * 96 / 512, 1); };
  // ---------- talking: with friends only, never with a stranger ----------
  async function talkOn() { const v = N.voice; if (!v || !set().talk) return; if (await micAllowed() !== 'granted' && K.xr()) { talkNote = 'Microphone not allowed yet'; look(); return; } await v.speak(true); }
  async function talk(yes) { talkNote = ''; if (yes && !set().talk) { const ok = await micAllowed(); if (ok !== 'granted' && K.xr()) { talkNote = ok === 'denied' ? 'The microphone is blocked in the browser.' : 'Turn it on from the web page first, before VR.'; look(); return; } talkNote = await askMic(); if (talkNote) { look(); button(); return; } } keep(s => { s.talk = yes; }); if (N.voice) await N.voice.speak(yes); button(); look(); }
  const label = () => `Voice chat with friends: ${set().talk ? 'on' : 'off'}`, el = document.getElementById('talk'), button = () => { if (!el) return; el.hidden = !canTalk(); el.textContent = label(); el.setAttribute('aria-pressed', !!set().talk); el.title = talkNote; }; if (el) el.onclick = () => talk(!set().talk); button(); K.also('user', button);
  const HEAR = [[1, 'loud'], [0.4, 'quiet'], [0, 'off']]; N.mic = ui => { if (!N.voice) return; ui.btn(N.voice.mine ? 'Mic on' : 'Mic off', 830, 24, 240, 76, () => talk(!N.voice.mine), { on: N.voice.mine, size: 32 }); const h = Math.max(0, HEAR.findIndex(q => q[0] === (set().hear ?? 1))); ui.btn(`Hear them: ${HEAR[h][1]}`, 1084, 24, 312, 76, () => { const v = HEAR[(h + 1) % 3][0]; keep(s => { s.hear = v; }); N.voice.volume(v); }, { size: 30 }); };
  // ---------- pages ----------
  K.pages.online = ui => {
    if (room) { const q = room.quick; ui.title(q ? 'Finding a player' : 'Play a friend'); if (N.up) ui.text(`${who()} is here. Starting`, 44, 260, 52, '#fff', 1300, 800); else if (q) ['The match starts by itself as soon as somebody turns up.', 'Go and practise while you wait if you like. They never see your name.'].forEach((s, i) => ui.text(s, 44, 220 + i * 56, 38)); else { ui.text(room.host ? 'Tell your friend this code' : 'Joining room', 44, 200, 38); ui.text(room.code, 44, 330, 170, '#ffc93c', 900, 900); if (room.host) ui.text('They open the same sport, press Play online and type it in.', 44, 448, 34); } ui.text(note, 44, 530, 38, '#ffc93c'); if (!q && canTalk()) { ui.btn(label(), 44, 600, 668, 84, () => talk(!set().talk), { on: !!set().talk, size: 32 }); ui.text(talkNote, 740, 642, 28, '#ffc93c', 650); } ui.btn('Cancel', 44, 812, 300, 92, () => { shut(); note = ''; }); if (o.practise && !N.up) ui.btn('Practise while you wait', 358, 812, 1038, 92, o.practise, { main: true, size: 44 }); return; }
    ui.title('Play online'); const y = o.rows(ui, 124) + 16; ui.btn('Find a player', 44, y, 640, 116, () => join(false, '', true), { main: true, size: 48, sub: 'Anybody else who is looking right now' }); ui.btn('Make a room for a friend', 44, y + 132, 640, 100, () => join(true, newCode()), { size: 42, sub: 'You get a code to tell them' }); if (canTalk()) ui.btn(label(), 44, y + 248, 640, 76, () => talk(!set().talk), { on: !!set().talk, size: 30 }); ui.text(talkNote || o.about(), 44, y + 356, 27, '#d5dcea', 640); if (note) ui.text(note, 44, y + 396, 27, '#ffc93c', 1350);
    ui.text('Got a code?', 760, y + 32, 34, '#fff', 260, 700); ui.text(typed.padEnd(5, '–').split('').join(' '), 1396, y + 34, 64, '#fff', 330, 900, 'right'); const h = Math.min(92, (796 - y - 76) / 4 - 10); ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Join'].forEach((k, i) => ui.btn(k, 760 + (i % 3) * 214, y + 76 + Math.floor(i / 3) * (h + 10), 202, h, () => { if (k === 'Clear') typed = ''; else if (k === 'Join') { if (typed.length === 5) join(false, typed); } else if (typed.length < 5) typed += k; }, { size: 40, main: k === 'Join' && typed.length === 5 })); K.back(ui);
  };
  // The buttons under a finished match.
  N.finish = (ui, y, home) => { if (N.up) { ui.btn(mine ? `Waiting for ${who().replace(/^Your/, 'your')}` : theirs ? `${who()} wants to play again` : 'Play again', 44, y, 1352, 116, () => { if (mine) return; mine = true; raw({ k: 'again' }); if (theirs) startUp(); }, { main: !mine, size: 44 }); ui.btn('Leave', 44, y + 132, 1352, 96, home, { size: 40 }); } else { ui.text(note, 44, y - 30, 32, '#ffc93c'); ui.btn('Find another player', 44, y, 1352, 116, () => { home(); join(false, '', true); K.go('online'); }, { main: true, size: 44 }); ui.btn('Menu', 44, y + 132, 1352, 96, home, { size: 40 }); } };
  // For a game that draws its own menus (bowling): the same buttons, without the drawing.
  N.own = { room: () => room, cancel: () => { shut(); note = ''; }, again: () => { if (mine || !N.up) return; mine = true; raw({ k: 'again' }); if (theirs) startUp(); }, mine: () => mine, theirs: () => theirs, canTalk, talking: () => !!set().talk, talk: () => talk(!set().talk), talkNote: () => talkNote, mic: () => N.voice && { on: N.voice.mine, flip: () => talk(!N.voice.mine), hear: HEAR[Math.max(0, HEAR.findIndex(q => q[0] === (set().hear ?? 1)))][1], louder: () => { const h = Math.max(0, HEAR.findIndex(q => q[0] === (set().hear ?? 1))), v = HEAR[(h + 1) % 3][0]; keep(s => { s.hear = v; }); N.voice.volume(v); } } };
  K.also('leave', () => { shut(); note = ''; }); Object.defineProperty(N, 'waiting', { get: () => !!room && !N.up }); N.join = join; N.note = () => note; N.code = () => room?.code; return N;
}
