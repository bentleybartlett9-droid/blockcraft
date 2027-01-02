import * as THREE from 'three';
import { batSheet } from './batsheet.js';
import * as P from './physics.js';
import { Trail } from './trail.js';
import { buildWorld, tex } from './world.js';
import { FACE, sheet, box as shape, slot as groove } from '../sports/style.js';
import { TV } from '../sports/tv.js';
import { buildTracking } from './tracking.js';
import { buildReplay, Body } from './replay.js';
import { buildBat, BATS, MARKS } from './bats.js';
import { GROUNDS, growVillage } from './grounds.js';
import { FINISH } from './look.js';
import { faceBall, releaseFrom, steer, learnArm, alike } from './duel.js';
import { worldOn, newCard, topOf, mineOn, send, forget } from './board.js';
import { openVoice, askMic, micAllowed, canTalk } from './voice.js';
import { openLink, findMatch, openHub, newCode, newTourCode, isTourCode } from './net.js';
import { newTour, report, simGame, settle, table, waiting, readTour, roundName, isFinal, canTie, lastRound, cleanName, cleanTitle } from './tour.js';
import { showdown } from '../sports/showdown.js';
import { gloveHand } from '../sports/kit.js';
import { readSticks, turnRig } from '../sports/stick.js';
import { rows as comfortRows, NOTE as COMFORT, seat, rise, hue, clearColours } from '../sports/comfort.js';
import { mood } from '../sports/music.js';
import { pops } from '../sports/pop.js';
import { coach } from '../sports/coach.js';
import { Timing } from './timing.js';
import { CATCH, feed, stepCatch, near, palmSize } from './catching.js';
import { users, load as loadSave, store, pickUser, addUser, dropUser, keepSafe, MAX_USERS } from './saves.js';
import { Squad, loadPeople } from './players.js';
import { buildDogs, reached, RUNS } from './dogs.js';
import * as learn from './learn.js';
import { steady as safely } from '../sports/steady.js';
import { early, shown, lamp } from '../sports/early.js';
import { guard, warmUp, prime } from '../sports/guard.js';
import { soon } from '../sports/soon.js';
import { buildBagTime } from './bagtime.js';
import { STORE, mainMenu, leaving, waitSign, cameIn } from '../sports/edition.js';
import { party as friends } from '../sports/party.js';
friends('cricket', { name: () => { const u = users().find(q => q.on); return u?.name; } }); // follow the party leader out of cricket as well as into it
import { photos } from '../sports/menus.js';
import { growTrees } from './scenery.js';
import { TRICKS, WRIST, trickOf, trickAfter, TASTES, tasteOf, suits, landed as howClose } from './bowling.js';
import { Guide } from './bowlguide.js';
import { warmSurfaces } from './outback.js';
import { buildPages } from './pages.js';
import { buildLouisTime, streak, STREAK } from './louistime.js';
import { buildCovers } from './covers.js';
import { STARS } from './stars.js';
import { WHO, lookOf, myLook, wearing } from '../sports/hero.js';
import { buildYou, nameOf } from './you.js';
import { Game, MODES, bestKey, PARTS, partOf, TEAMS, LENGTHS, lengthOf, CAMPAIGN, stage, stageResult, isOpen, today, seeded, dailyPlan, dailyGame, showGame, dailyCode, readCode, dailyDone, myMatch, goalText, goalDone, bossLevel } from './formats.js';
import { CLUBS, NATIONS, INFO as SIDES, kitsFor, barsFor, teamPage, drawShirt, HOMES } from './teams.js';
import { TIERS, clubOf, BALLS as KIT_BALLS, VINCE, newCareer, playTests, upgradeCareer, fixture, careerResult, sitOut, gear, careerBat, matchFor, E, SKILLS, TOP, stars as starsOf } from './career.js';
import { careerPage, careerOver, goTab } from './careerpage.js';
import { drillDone, hallPage, showPlaque } from './epicpage.js';
import * as COMP from './comps.js';
import { buildActing } from './acting.js';
import { jobs } from './fielding.js';
import { compPage, cupCards, drawCup, fresh as compFresh } from './comppage.js';
import { buildTrophyRoom } from './trophyroom.js';
import { remembers, edge } from './life.js';
import { startAudio, sfx } from './audio.js';
import * as box from './caller.js';
import { Party } from './party.js';

const assets = await loadPeople(undefined, true).catch(e => { document.getElementById('msg').textContent = `The players could not be loaded (${e.message}). Check your connection and reload.`; throw e; });

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp;

// ---------- settings ----------
const fresh = () => ({ pick: { by: 'fast', kmh: 0, ball: 'mix', length: 'any', line: 'any' }, mode: 't20', pace: 'all', level: 'club', bowling: 'mix', hand: 'right', lean: 0, bests: {}, saved: null, saves: [], ground: 'mcg', bat: 'classic', role: 'both', field: 'balanced', own: null, round: false, weather: 'sun', voice: true, ball: 'pace', career: null, savedCareer: null, careers: [], hall: [], name: '', two: false, twoRef: null, ctrl: null, sx: 0, sz: 0, rumble: 2, show: 2, track: true, replay: 1, overs: 2, together: false, campaign: { open: 1, stars: {} }, daily: null, real: null, goal: { runs: 60, overs: 5, wickets: 5 }, goldOvers: 10, gold: false, tour: null, savedTour: null, tset: null, pid: '', talk: false, hear: 1, card: null, tops: {}, team: '', foe: '' }), S = {};
// Pass the bat: the second player has their own hand, controller, grip and bat. While they are in, the first player's are put to one side.
const SETUP = ['hand', 'ctrl', 'two', 'twoRef', 'lean', 'bat', 'real'], setup = () => Object.fromEntries(SETUP.map(k => [k, S[k]]));
let sd = null; // a Showdown across the four sports: see ../sports/showdown.js
let testsOn = false; const MAX_CAREERS = 5, careerName = c => c?.name || S.name || 'You';
// Put one career away and get out another.
function swapCareer(i) { const q = S.careers[i]; if (!q) return; const was = S.career && { c: S.career, m: S.savedCareer }; if (was) S.careers[i] = was; else S.careers.splice(i, 1); S.career = q.c; S.savedCareer = q.m; save(); }
function dropCareer(i) { if (i < 0) { S.career = S.savedCareer = null; if (S.careers.length) swapCareer(0); } else S.careers.splice(i, 1); save(); }
const MAX_SAVES = 5, newSid = () => Math.random().toString(36).slice(2, 10);
function openSave() { // the save of whoever is playing now
  for (const k of Object.keys(S)) delete S[k]; Object.assign(S, fresh(), loadSave()); for (const k of ['angle', 'twist', 'turn', 'grip', 'hold']) delete S[k]; if (!S.straight) { S.straight = true; S.twoRef = null; S.lean = 0; } // angles saved by older versions
  if (!S.everyBall) { S.everyBall = true; S.pace = 'all'; if (S.saved) S.saved.pace = 'all'; } // skipping overs used to be the default, and looked like runs and wickets out of nowhere
  if (S.him) { S.clones = true; const w = S.him === true ? 'tarrant' : S.him; if (WHO.includes(w)) wearing({ ...myLook(), who: w }); S.him = null; } // the pick used to be on a page of its own
  if (!Array.isArray(S.careers)) S.careers = []; S.careers = S.careers.map(q => ({ c: upgradeCareer(q?.c, q?.m), m: q?.m || null })).filter(q => q.c).slice(0, MAX_CAREERS - 1); // the careers you are not playing just now, each with its own half-finished match
  S.career = upgradeCareer(S.career, S.savedCareer); if (S.savedCareer && S.savedCareer.role !== 'bat') S.savedCareer = null; // careers are for batters now
  if (S.mine) { S[S.seat === 2 ? 'guest2' : 'guest'] = { ...setup(), id: S.seatId }; Object.assign(S, S.mine); S.mine = null; S.seat = 0; } // closed while the second player was in
  if (S.team && !SIDES[S.team]) S.team = ''; if (S.foe && S.foe !== '*' && !SIDES[S.foe]) S.foe = '';
  if (!S.tough) { S.tough = 1; S.oldTops = { ...S.tops }; for (const k of Object.keys(S.tops || {})) if (MODES[k.split('-')[1]]?.tough) delete S.tops[k]; } // the challenges got harder: scores from before do not go up against the new ones
  if (S.saved?.career) S.saved = null; // the old career only knew team totals
  if (!Array.isArray(S.saves)) S.saves = []; if (S.saved) { S.saves.unshift({ ...S.saved, sid: newSid(), at: Date.now() }); S.saved = null; } S.saves = S.saves.filter(d => d && d.sid && MODES[d.mode]).slice(0, MAX_SAVES); // there used to be room for one
}
openSave(); const slot = g => g.comp ? g.comp === 'cup' ? 'savedCup' : 'savedSeries' : g.career ? 'savedCareer' : g.tour !== undefined ? 'savedTour' : 'saves', kept = g => !g.solo || g.mode === 'own'; /* a career match, a tournament one and a quick one are kept apart. Practice is not kept */
function putBy(g, d) { // up to five matches, the latest first. One that hasn't had a ball bowled yet doesn't take a place
  const k = slot(g); if (k !== 'saves') { S[k] = d; return; } g.sid ??= newSid(); const had = S.saves.some(q => q.sid === g.sid); S.saves = S.saves.filter(q => q.sid !== g.sid);
  if (d && (had || g.card.length || g.innings?.balls || g.innings?.runs)) S.saves = [{ ...d, sid: g.sid, at: Date.now() }, ...S.saves].slice(0, MAX_SAVES); }
const theirs = id => { const d = id === undefined ? {} : loadSave(id), f = fresh(); return d.hand ? Object.fromEntries(SETUP.map(k => [k, d[k] ?? f[k]])) : null; }; // how somebody with a save of their own likes to bat
// Who has the bat: 0 (or false) whoever the save belongs to, 1 or 2 somebody else. id: that person's own save, if they have one.
function guestBats(on, id) {
  const i = +on || 0, at = S.mine ? S.seat || 1 : 0, box = n => n === 2 ? 'guest2' : 'guest'; if (i === at) return; if (at) S[box(at)] = { ...setup(), id: S.seatId }; else S.mine = setup();
  if (i) { const g = S[box(i)], { id: was, ...set } = g || {}; Object.assign(S, g && was === id ? set : theirs(id) || (g ? set : S.mine)); S.seat = i; S.seatId = id; } else { Object.assign(S, S.mine); S.mine = null; S.seat = 0; } bat.userData.set(S.bat); batFresh = false; save(); castYou();
}
let canSave = true, pop = null; const save = () => { pop?.saved(); canSave = store(S); }; addEventListener('pagehide', save);
const bowling = () => !!game?.bowling, lvl = () => game?.level ?? S.level, team = () => !!net && game?.mode === 'team', watching = () => team() && !!match?.striker && match.striker.p !== (net.host ? 0 : 1), catching = () => game?.f.hands, off = () => (game?.f.hands ? 1 : bowling() ? net?.side ?? 1 : watching() ? net.hand ?? 1 : S.hand === 'right' ? 1 : -1); // which way the batter's off side is: +1 for a right-hander
let match = null, last = { speed: '', name: '' }, game = null, gate = null, caption = '';

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = FINISH; renderer.toneMappingExposure = 1.15; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); seat(renderer);
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 420), rig = new THREE.Group();
rig.add(camera); scene.add(rig); const picture = () => renderer.render(scene, camera), care = guard(renderer, { sport: 'Cricket', scene, doing: () => [state, match?.mode, S.ground, replay?.on ? 'replay' : '', net ? 'online' : ''].filter(v => typeof v === 'string' && v).join(', ') });
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const world = buildWorld(scene, renderer), bat = buildBat(); scene.add(bat); bat.userData.set(S.bat); const tv = world.tv = new TV(renderer, scene); tv.spare = () => world.screen;
const shelf = buildBat(true); shelf.userData.gloves.visible = false; shelf.scale.setScalar(1.25); scene.add(shelf); // the bat on show beside the menu

// ---------- ball ----------
const ballTex = tex(256, 128, g => { g.fillStyle = '#fbfbf7'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#9aa39a'; g.lineWidth = 3; for (const y of [54, 64, 74]) { g.setLineDash(y === 64 ? [] : [6, 5]); g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } });
const ball = new THREE.Mesh(new THREE.SphereGeometry(P.BALL_R * 1.15, 20, 14), new THREE.MeshLambertMaterial({ map: ballTex, emissive: 0x555555 })); ball.castShadow = true; ball.visible = false; scene.add(ball);
const trail = new Trail(scene);
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.07, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.4, depthWrite: false })); scene.add(blob);
const mark = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.085, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.8, depthWrite: false })); mark.position.y = 0.018; mark.visible = false; scene.add(mark);

// ---------- the show: flames, rockets, running lights and numbers in the sky ----------
const party = new Party(scene, P.FIELD, sfx); let toast = null; // toast: the milestone the big screen is shouting about
const hexes = k => [k.shirt, k.trim], showing4 = dir => { party.level = S.show ?? 2; return { dir, cols: hexes(kits().you), me: { x: S.sx || 0, z: S.sz || 0 }, small: !!yard().r }; };
const fireworks = () => party.win(showing4()), whereTo = () => { const p = path?.pts?.at(-1) || { x: 0, z: -60 }; return { x: p.x, z: p.z }; };

// ---------- players ----------
const squad = new Squad(scene, assets); world.setGround(S.ground);
const KITS = {
  colour: { you: { shirt: 0x2355dd, pants: 0x1c44b5, trim: 0xffc93c, cap: 0x12307f, ink: '#ffd23c', sponsor: 'HOWZAT' }, foe: { shirt: 0xd32b3a, pants: 0xb52231, trim: 0x2a1016, cap: 0x7c1720, ink: '#ffffff', sponsor: 'GOOGLY' } },
  white: { you: { shirt: 0xfffdf4, pants: 0xfffdf4, trim: 0x2b4a9c, cap: 0x14245a, ink: '#23408c' }, foe: { shirt: 0xfffdf4, pants: 0xfffdf4, trim: 0x2f7a4d, cap: 0x14532d, ink: '#1f6a3e' } },
  umpire: { shirt: 0xf4f4f0, pants: 0x1d212c, trim: 0xd9d9d4, cap: 0xf4f0e2 },
};
const FIELDS = {
  balanced: { pace: [[25, 30], [60, 27], [95, 27], [150, 48], [-22, 30], [-62, 28], [-95, 56], [-145, 48], [18, 62]], spin: [[25, 58], [62, 27], [95, 27], [140, 22], [-22, 60], [-62, 28], [-95, 56], [-140, 30], [68, 60]] },
  attack: { pace: [[25, 32], [62, 28], [92, 27], [158, 14.5], [163, 14], [133, 16], [-24, 32], [-64, 30], [-140, 48]], spin: [[25, 32], [62, 28], [95, 30], [150, 5.5], [-60, 6], [-24, 34], [-64, 32], [-95, 52], [-28, 60]] },
  defend: { pace: [[22, 62], [62, 61], [98, 58], [145, 47], [-22, 62], [-60, 60], [-98, 58], [50, 28], [-50, 28]], spin: [[20, 62], [58, 61], [95, 58], [135, 48], [-20, 62], [-55, 61], [-95, 58], [62, 27], [-70, 27]] },
};
const FIELD_NAMES = { attack: 'Attacking', balanced: 'Balanced', defend: 'Defensive', own: 'My own field' };
const ownField = () => S.own ??= FIELDS.balanced.pace.map(q => [...q]), fieldOf = (style, kind) => style === 'own' ? ownField() : FIELDS[style][kind];
// Whose shirts: the side you picked, and the side you are up against. The campaign's sides wear a club's colours.
const sidesOn = () => game ? [game.side || '', game.mode === 'campaign' ? CLUBS[(game.stage * 7 + 1) % CLUBS.length] : game.foe] : [S.team, S.foe], kits = (white = game?.f.white) => kitsFor(...sidesOn(), white, KITS);
const teamSheet = teamPage({ you: () => S.team, foe: () => S.foe, plain: KITS, back: () => { page = wasPage; }, set: (k, n) => { if (k === 'you') { S.team = n; if (n && S.foe === n) S.foe = ''; } else { S.foe = n; if (n && S.team === n) S.team = ''; } save(); dress(); } });
const yard = () => GROUNDS[world.ground], fielders = [], K = KITS.colour;
const dogs = buildDogs(scene, (k, vol) => sfx.bark(k, vol)); let romp = 0; // the dogs of Orroroo, and the score that is about to let them on
const bagTime = buildBagTime({ scene, squad, yell: (w, vol) => { if (sfx.yell(w ? 'bagwho' : 'bagtime', vol)) box.hush(0.1); }, load: () => assets.models.tarrant || fetchHim(), bat: () => !STORE && (lent || batNow() === 'saturday') && bat.visible && !bowling() ? bat : null, sniff: T => { sfx.sniff(T); for (let i = 0; i < T * 8; i++) setTimeout(() => buzz(0.22, 50), i * 125); } }); // for two hundred, at any ground
const louisTime = buildLouisTime({ scene, squad, load: () => assets.models.louis || fetchHim('louis'), bark: (k, vol) => sfx.bark(k, vol) }); // for three boundaries in a row, at any ground
const covers = buildCovers({ scene, squad }); let dusk = 1, holdUp = null; // dusk: how much light is left. holdUp: rain or bad light has stopped the game
const calm = () => { covers.stop(); holdUp = null; heavy(false); };
const inCareer = () => !!(game?.career || game?.drill || game?.look); // a match, the nets, or a look around your old club
function toGround(id) { if (id === 'village') { const c = inCareer() && S.career; growVillage(c?.ground, c?.old); } if (world.setGround(id)) prime(renderer, scene, camera); party.clear(); toast = null; crew(); romp = 0; dogs.stop(); bagTime.stop(); louisTime.stop(); calm(); dusk = 1; if (id === 'orroroo') dogs.ready(); }
function crew() { const men = yard().men; fielders.forEach((f, i) => { if (f.role === 'field') { const on = !men || men.includes(i); if (!!f.hidden === on) f.show(on); } }); sfx.size(yard().r ? 0.2 : 1); for (const f of fielders) { const q = P.radius(f.pos), m = P.FIELD.r - 3; if (q > m) { f.pos.x *= m / q; f.pos.z = P.FIELD.cz + (f.pos.z - P.FIELD.cz) * m / q; } } } // only five turn up in the backyard
for (let i = 0; i < 9; i++) fielders.push(squad.add({ kind: `fielder${i % 6 + 1}`, role: 'field', x: 0, z: -30, kit: K.foe }));
const keeper = squad.add({ kind: 'keeper', role: 'keeper', x: 0, z: 9, kit: K.foe }); fielders.push(keeper);
const bowler = squad.add({ kind: 'bowler', role: 'bowler', x: 0.6, z: -34, kit: K.foe }); fielders.push(bowler);
const umpire = squad.add({ kind: 'umpire', role: 'umpire', x: -0.9, z: -23.5, kit: KITS.umpire });
umpire.face = { x: 0, z: 0 };
const striker = squad.add({ kind: 'batter', role: 'striker', x: -0.42, z: -1.05, kit: K.foe }); striker.rest = 'stance'; striker.setMode('stance'); striker.face = { x: -0.42, z: -20 }; striker.show(false);
// When you bowl, their batter runs his runs.
function runLeg(n) { // the n-th run of this ball, there in time for it to be counted
  if (striker.hidden) return; const z = n % 2 === 0 ? -17.2 : -3; striker.runTo(-0.95, z, Math.abs(z - striker.pos.z) / Math.max(0.5, (n + 1) * R.per + 0.1 - T), 'idle', true); // the bat reaches the rest of the way
}
// Everyone wears their own name. The number is worked out from it, so it never changes.
const surname = n => String(n || '').trim().split(/\s+/).at(-1).slice(0, 11), numberOf = n => { let h = 7; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h % 99 + 1; };
// The boss. He is only fetched when somebody plays him, and takes over the bowler and the batter for that match.
const stars = {}, bossOn = () => game?.mode === 'boss';
const fetchHim = (who = 'tarrant') => stars[who] ??= loadPeople([who, who + 'bat'].filter(k => !assets.models[k])).then(q => { for (const k in q.tex) assets.tex[k] ??= q.tex[k]; Object.assign(assets.models, q.models); return true; }).catch(() => { delete stars[who]; return false; });
function bossUp() { const boss = bossOn() && !net; if (boss && !assets.models.tarrantbat) { fetchHim().then(ok => ok && bossUp()); return; } bowler.become(boss && !bowling() ? 'tarrant' : 'bowler'); striker.become(boss && bowling() ? 'tarrantbat' : 'batter'); castYou(); names(); }
// Whoever you picked is who everybody sees when you play: in replays, on the big screens and on a friend's headset. Each person sharing this headset has a pick of their own.
const myWho = () => S.mine ? S.seatId === undefined ? 'fielder4' : lookOf(S.seatId).who : myLook().who;
function castYou() { const who = myWho(); if (!assets.models[who + 'bat'] || !assets.models[who]) { fetchHim(who).then(ok => ok && myWho() === who && castYou()); return; } replay.as(who + 'bat'); }
const cast = {}; function friendAs(slot, who) { // somebody else's body, batting or bowling
  const kind = WHO.includes(who) ? slot === 'bat' ? who + 'bat' : who : slot === 'bat' ? 'batter' : 'fielder1', k = slot + kind, now = pals[slot]; if (now.kind === kind) return now; if (!assets.models[kind]) { fetchHim(who); return now; }
  now.p.show(false); const b = cast[k] ??= Object.assign(new Body(squad, K.foe, kind), { kind }); return pals[slot] = b;
}
function names() { const put = (p, n) => n && p.print(surname(n), numberOf(n)); if (!match?.field) return; fielders.forEach((f, i) => put(f, match.catcher(i))); put(striker, match.striker?.n); }
let look = '';
const DULL = { sun: 1, cloud: 0.74, rain: 0.6 };
function dress(mode = game?.mode ?? S.mode) { // daylight and whites, or floodlights and colours; the sides swap kit when you bowl
  const f = game?.mode === mode ? game.f : MODES[mode], bw = bowling() || (!!f.hands && !!game), key = [!!f.day, !!f.white, bw, S.weather, mode === 'zones', dusk, inCareer() ? S.career.ball : '', ...sidesOn()].join(); if (key === look) return; look = key;
  world.setTheme(!!f.day, !!f.white, DULL[S.weather] * dusk); rain.visible = S.weather === 'rain'; sfx.rain(rain.visible); squad.night(!f.day); const k = kits(f.white); fielders.forEach(p => p.kit(bw ? k.you : k.foe)); striker.kit(k.foe);
  striker.show(bw && !net && mode !== 'zones'); ball.material.color.set(hue(f.day ? 0xb3161f : 0xe0202c, 0xffffff)); ball.material.emissive.set(hue(f.day ? 0x3a0408 : 0x8a0f18, 0x8a8a8a)); // red in every match, brighter under the lights
  const own = inCareer() && S.career.ball !== 'match' && KIT_BALLS[S.career.ball]; if (own && !clearColours()) { ball.material.color.set(own.col); ball.material.emissive.set(own.glow); }
}
// Rain: streaks that fall for ever round the player.
const rain = (() => {
  const n = 1100, p = []; for (let i = 0; i < n; i++) { const x = rnd(-16, 16), y = rnd(0, 14), z = rnd(-16, 16); p.push(x, y, z, x, y + 0.55, z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const id = new Float32Array(n * 2); for (let i = 0; i < n; i++) id[i * 2 + 1] = 1; g.setAttribute('top', new THREE.BufferAttribute(id, 1));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: world.time, k: { value: 1 }, c: { value: new THREE.Vector3() } }, vertexShader: 'attribute float top;uniform float t;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=top*.55;p.y=mod(p.y-t*13.,14.)+top*.55;a=.09+.13*top;p.xz+=floor(c.xz);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float a;uniform float k;void main(){gl_FragColor=vec4(.8,.87,.95,min(.6,a*k));}' }));
  m.frustumCulled = false; m.visible = false; scene.add(m); return m;
})();
const heavy = on => { rain.material.uniforms.k.value = on ? 2.3 : 1; }; // it comes down harder while they are off

const STYLE = {
  pace: { clip: 'pace', time: 3.1, v: 6.2, slow: 1, leap: 1, stride: 3.1, effort: 1, zRel: -19.45, x: 0.62 },
  spin: { clip: 'spin', time: 1.9, v: 2.7, slow: 1.3, leap: 0.35, stride: 2.1, effort: 0.35, zRel: -19.35, x: 0.62 },
};
for (const k of ['pace', 'spin']) STYLE[k + 'Left'] = { ...STYLE[k], x: -STYLE[k].x, left: true };
for (const k of Object.keys(STYLE)) STYLE[k + 'Round'] = { ...STYLE[k], x: -STYLE[k].x * 1.25 }; // round the wicket: the same arm from the other side of the stumps, and wider
// No two run in alike: a tearaway charges in off a long one, a medium pacer ambles, a looping spinner takes his time.
const GAIT = { express: { time: 3.5, v: 6.9, leap: 1.2, stride: 3.3, effort: 1.2 }, fast: { time: 3.3, v: 6.5, leap: 1.1 }, leftfast: { time: 3.2, v: 6.4 }, swing: { time: 2.8, v: 5.7 }, leftswing: { time: 2.8, v: 5.7 }, seam: { time: 2.9, v: 5.9 }, medium: { time: 2.3, v: 4.8, leap: 0.65, stride: 2.7, effort: 0.75 }, cutter: { time: 2.4, v: 5, leap: 0.7, effort: 0.8 }, leg: { time: 2.1, v: 2.5 }, flight: { time: 2.2, v: 2.3, slow: 1.45 }, leftwrist: { time: 2.1, v: 2.7, leap: 0.45 }, quick: { time: 2, v: 3.6, slow: 1.1 }, darts: { time: 1.7, v: 3.2, slow: 1.1 } };
const action = d => { const a = STYLE[d.kind + (d.left ? 'Left' : '') + (d.round ? 'Round' : '')], o = GAIT[d.by]; return o ? { ...a, ...o } : a; }; // the run-up and arm this ball is bowled with
// What a thinking quick does next: a yorker after the short one, the one that comes back after two that went away.
let lately = [];
function setUp(kind, st) {
  const has = k => P.STYLES[st]?.balls.includes(k), [a, b] = lately; if (kind !== 'pace' || lvl() === 'rookie' || Math.random() > 0.55) return null;
  const next = a === 'Bouncer' ? 'yorker' : a === 'Slower ball' ? 'bouncer' : a === 'Outswinger' && b === 'Outswinger' ? 'in' : a === 'Inswinger' && b === 'Inswinger' ? 'out' : a === 'Yorker' ? 'slower' : null;
  return next && has(next) ? next : null;
}

// ---------- text panels ----------
const FONT = FACE;
const popTex = tex(1024, 320, () => {}), popup = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.44), new THREE.MeshBasicMaterial({ map: popTex, transparent: true, depthTest: false, toneMapped: false })); popup.position.set(0, 5.7, -12); popup.renderOrder = 8; popup.visible = false; scene.add(popup);
let popT = 0;
const tracker = buildTracking(scene, tex);
const popHome = new THREE.Vector3(0, 5.7, -12);
function show(big, small = '', color = '#fff', time = 2.6) {
  popup.position.copy(popHome); popup.scale.setScalar(1);
  const { g } = popTex.userData; g.clearRect(0, 0, 1024, 320); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#0a1230';
  g.font = `900 150px ${FONT}`; g.lineWidth = 22; g.strokeText(big, 512, 112, 980); g.fillStyle = color; g.fillText(big, 512, 112, 980);
  g.font = `700 58px ${FONT}`; g.lineWidth = 14; g.strokeText(small, 512, 250, 980); g.fillStyle = '#fff'; g.fillText(small, 512, 250, 980);
  popTex.needsUpdate = true; popup.visible = true; popT = time;
}
// You are out: a red board in front of wherever you are looking, with how it happened and what the batter made.
function showOut(how, why, made, time) {
  const { g } = popTex.userData; g.clearRect(0, 0, 1024, 320); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#b3121d'; g.beginPath(); g.roundRect(6, 6, 1012, 308, 36); g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff';
  g.font = `900 140px ${FONT}`; g.fillText('OUT!', 512, 88, 960); g.font = `800 54px ${FONT}`; g.fillText(`${how}: ${why}`, 512, 194, 960); g.font = `600 44px ${FONT}`; g.fillText(made, 512, 264, 960);
  popTex.needsUpdate = true; popup.visible = true; popT = time; popup.scale.setScalar(1.15); popup.position.copy(popHome);
  if (renderer.xr.isPresenting) { const at = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), to = camera.getWorldDirection(new THREE.Vector3()); to.y = 0; if (to.length() > 0.1) popup.position.copy(at).addScaledVector(to.normalize(), 7).setY(at.y + 0.9); }
}
const hudTex = tex(1024, 600, () => {}), hud = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.289), new THREE.MeshBasicMaterial({ map: hudTex, transparent: true, toneMapped: false })); hud.rotation.order = 'YXZ'; scene.add(hud);
function need() {
  const m = match; if (!m) return ''; if (game.drill) { const q = E.DRILLS[game.drill], n = game.got || 0, w = q.at.find(a => n < a), b = m.maxBalls - m.balls; return `${n} ${q.unit[+(n !== 1)]}. ${w ? `${w} for ${['one star', 'two stars', 'three stars'][q.at.indexOf(w)]}` : 'Three stars!'}. ${b} ball${b === 1 ? '' : 's'} left`; } if (game.moment?.k === 'save') { const b = m.maxBalls - m.balls; return `Stay in for ${b} more ball${b === 1 ? '' : 's'}`; } const md = game.mode, b = m.maxBalls - m.balls, bw = bowling(), who = game.f.duel ? `${game.name(m.who)} needs` : bw ? 'They need' : 'Need';
  if (md === 'trio' && m.target === null) return game.seats.map((q, i) => q === m ? '' : `${game.names[i]} ${q.runs}`).filter(Boolean).join(', ') + `. ${b} to go`;
  if (md === 'nets') return 'Nets: play your shots'; if (md === 'pick') return `${P.STYLES[S.pick.by].name}${S.pick.ball === 'mix' ? '' : `, ${P.BALL_NAMES[S.pick.ball].toLowerCase()}`}`; if (md === 'round') return `${(m.lit || []).length} of 8 parts. ${b} balls left`; if (game.f.hands) return `${m.maxWickets - m.wickets} drop${m.maxWickets - m.wickets === 1 ? '' : 's'} left`; if (md === 'bowlnets') return 'Nets: bowl away'; if (md === 'zones') return `Land it in the box. ${b} ball${b === 1 ? '' : 's'} left`; if (md === 'survival') return 'Do not get out'; if (md === 'rearguard') return `Survive ${b} more ball${b === 1 ? '' : 's'}`;
  if (game.f.test) return m.target !== null ? `${who} ${Math.max(0, m.target - m.runs)} to win` : `Day ${Math.min(5, Math.floor((2700 - game.ballsLeft + m.balls) / 540) + 1)}, ${Math.max(0, Math.floor(b / 6))} overs left`;
  if (b === Infinity) return m.target !== null ? `${who} ${Math.max(0, m.target - m.runs)} more. No limit on overs` : 'No limit on overs. Stay in!';
  return m.target !== null ? `${who} ${Math.max(0, m.target - m.runs)} from ${b} ball${b === 1 ? '' : 's'}` : `${b} ball${b === 1 ? '' : 's'} left${game.powerplay ? ', powerplay' : ''}`;
}
const oversOf = (b, set) => set === 5 ? `${b}` : `${Math.floor(b / 6)}.${b % 6}`;
const teamName = who => !game ? '' : game.f.duel ? game.name(who) : who === 'foe' ? game.foe : game.many ? game.name('you') : game.side || 'Your team';
const BALLS = { get W() { return hue('#e0303e', '#d55e00'); }, get 4() { return hue('#1c9a5f', '#0072b2'); }, 6: '#8a4dff', Wd: '#c98a00' };
// The television scoreboard: the total, both batters with runs and balls, the bowler's figures and this over.
function board(g, H, foot) {
  const m = match, W = 1024, t = (s, x, y, size, col = '#fff', align = 'left', w = 600, weight = 700) => { g.textAlign = align; g.fillStyle = col; g.font = `${weight} ${size}px ${FONT}`; g.fillText(s, x, y, w); }, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  g.clearRect(0, 0, W, H); g.textBaseline = 'middle'; box(0, 0, W, H, '#0b1536'); if (!m) { t('CRICKET', W / 2, H / 2, 96, '#ffc93c', 'center', 960, 900); return; }
  if (game.f.hands) { catchBoard(t, box, W, H); return; } box(0, 0, W, 118, barsFor(...sidesOn())[m.who]); box(0, 118, W, 6, '#ffc93c');
  t(teamName(m.who).toUpperCase(), 30, 38, 34, '#ffffffd8', 'left', 440, 800); t(game.f.name, 30, 82, 32, '#ffffffb0', 'left', 440, 600);
  t(m.maxWickets < 99 ? `${m.runs}/${m.wickets}` : `${m.runs}`, 700, 62, 104, '#fff', 'right', 330, 900); t(m.overs, 990, 44, 54, '#fff', 'right', 200, 800); t(m.set === 5 ? 'BALLS' : 'OVERS', 990, 90, 26, '#ffffffb0', 'right', 200, 700);
  // batters
  t('R', 740, 146, 24, '#8fa3dc', 'right'); t('B', 840, 146, 24, '#8fa3dc', 'right'); t('4s', 920, 146, 24, '#8fa3dc', 'right'); t('6s', 994, 146, 24, '#8fa3dc', 'right');
  const s = m.striker, pair = !s ? [] : [...new Set(m.on)].sort((a, b) => a - b).map(i => m.bats[i]);
  pair.forEach((p, i) => { const y = 188 + i * 62, on = p === s; if (on) box(14, y - 29, W - 28, 58, '#223a86'); if (on) { g.fillStyle = '#ffc93c'; g.beginPath(); g.moveTo(28, y - 14); g.lineTo(50, y); g.lineTo(28, y + 14); g.fill(); } t(p.n, 64, y, 42, on ? '#fff' : '#b9c5ea', 'left', 560, on ? 800 : 600); t(p.r, 740, y, 46, '#fff', 'right', 100, 900); t(p.b, 840, y, 38, '#c9d4f4', 'right', 90, 600); t(p.f, 920, y, 34, '#8fa3dc', 'right', 70, 600); t(p.s, 994, y, 34, '#8fa3dc', 'right', 70, 600); });
  // bowler
  const q = m.bowler; box(14, 286, W - 28, 60, '#141f4a'); if (q) { t('BOWLING', 30, 316, 24, '#ffc93c', 'left', 130, 800); const st = !bowling() && !net && P.STYLES[facing(m).st]?.name; t(q.n, 166, 316, 40, '#fff', 'left', st ? 340 : 470); if (st) t(st, 650, 318, 28, '#8fa3dc', 'right', 130, 700); t(`${q.w}-${q.r}`, 800, 316, 46, '#fff', 'right', 150, 900); t(`${oversOf(q.b, m.set)} ${m.set === 5 ? 'balls' : 'ov'}`, 990, 316, 34, '#c9d4f4', 'right', 180, 600); }
  // this over, and what is needed
  const L = m.over.slice(-9); t('THIS OVER', 30, 384, 24, '#8fa3dc', 'left', 130, 800); if (!L.length) t('New over', 172, 384, 30, '#8fa3dc', 'left', 300, 600);
  L.forEach((k, i) => { const x = 196 + i * 66; g.fillStyle = BALLS[k] || '#33447f'; g.beginPath(); g.arc(x, 384, 28, 0, 7); g.fill(); t(k === '0' ? '\u2022' : k, x, 386, 28, '#fff', 'center', 50, 800); });
  t(m.balls ? `Rate ${(m.runs / m.balls * 6).toFixed(1)}` : '', 990, 384, 30, '#c9d4f4', 'right', 170, 600);
  if (H > 560 && game.mode === 'round') partMap(g, 850, 508, 78); const chart = H > 560 && prints.length && !bowling() && game.mode !== 'round'; const half = chart || game.mode === 'round'; t(need(), 30, 446, 42, '#ffc93c', 'left', half ? 560 : 960, 800); if (foot) t(foot, 30, H - (H > 560 ? 70 : 24), 34, '#c9d4f4', 'left', half ? 560 : 960, 600);
  if (chart) { // where on the bat you have been hitting it: handle to the left, toe to the right
    const x0 = 700, x1 = 990, yc = 508, h = 32, B = BATS[batNow()], yb = P.BLADE.yBot - (B.len - 1) * 0.575, X = y => x0 + (P.BLADE.yTop - y) / (P.BLADE.yTop - yb) * (x1 - x0);
    t('WHERE YOU HIT IT', 990, 446, 24, '#8fa3dc', 'right', 300, 800); g.fillStyle = '#c0263a'; g.beginPath(); g.roundRect(620, yc - 9, 92, 18, 8); g.fill(); g.fillStyle = '#e8d2a0'; g.beginPath(); g.roundRect(x0, yc - h, x1 - x0, h * 2, [22, 12, 12, 22]); g.fill();
    g.fillStyle = 'rgba(28,154,95,.35)'; g.beginPath(); g.ellipse(X(P.BLADE.sweet), yc, 48 * Math.sqrt(B.sweet), h * 0.72, 0, 0, 7); g.fill();
    prints.forEach((q, i) => { const last = i === prints.length - 1, x = X(q.y), y = yc + q.x * (h - 5); g.fillStyle = q.quality > 0.82 ? '#12834f' : q.quality > 0.55 ? '#c98a00' : '#c0263a'; g.globalAlpha = last ? 1 : 0.55; g.beginPath(); g.arc(x, y, last ? 11 : 7, 0, 7); g.fill(); if (last) { g.strokeStyle = '#0b1536'; g.lineWidth = 4; g.stroke(); } g.globalAlpha = 1; });
    t({ face: '', back: 'Back of the bat', edge: 'Edge' }[prints.at(-1).side], 990, 566, 26, '#c9d4f4', 'right', 300, 700);
  }
}
// The big screens in the stands: fewer things, in letters you can read from the middle. A four, a six or a wicket takes the whole screen.
function bigBoard(g, foot) {
  const m = match, W = 1024, H = 512, t = (s, x, y, size, col = '#fff', align = 'left', w = 600, weight = 800) => { g.textAlign = align; g.fillStyle = col; g.font = `${weight} ${size}px ${FONT}`; g.fillText(s, x, y, w); }, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  g.clearRect(0, 0, W, H); g.textBaseline = 'middle'; box(0, 0, W, H, '#0b1536'); if (!m) { t('CRICKET', W / 2, H / 2, 230, '#ffc93c', 'center', 960, 900); return; }
  if (intro) { nameBoard(g, t, box, W, H); return; } if (game.f.hands) { catchBoard(t, box, W, H); return; }
  if (toast) { // fifties and hundreds get the whole screen, with your name on it
    const ton = toast.n >= 100, q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, ton ? '#a8660a' : '#123a8c'); q.addColorStop(0.5, ton ? '#f2b632' : '#3f7fe0'); q.addColorStop(1, ton ? '#8c4f06' : '#0d2a6b'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H * 0.55); g.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(-60, -800); g.lineTo(60, -800); g.fill(); } g.restore();
    t(String(toast.who || '').toUpperCase(), W / 2, 74, 84, ton ? '#2b1a04' : '#fff', 'center', 940, 900); t(toast.n, W / 2, 262, 300, '#fff', 'center', 900, 900); t(`from ${toast.b} balls`, W / 2, 446, 70, ton ? '#2b1a04' : '#d6e4ff', 'center', 900, 800); return;
  }
  const shout = { 4: ['FOUR!', '#12834f', '#fff'], 6: ['SIX!', '#6b2fe0', '#ffe45c'], 10: ['OUT!', '#c0263a', '#fff'] }[world.call.value];
  if (shout) { box(0, 0, W, H, shout[1]); g.save(); g.translate(W / 2, H / 2); g.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -800); g.lineTo(90, -800); g.fill(); } g.restore(); t(shout[0], W / 2, 224, 300, shout[2], 'center', 960, 900); t(`${teamName(m.who)}  ${m.maxWickets < 99 ? `${m.runs}/${m.wickets}` : m.runs}`, W / 2, 436, 76, '#fff', 'center', 960, 800); return; }
  box(0, 0, W, 176, barsFor(...sidesOn())[m.who]); box(0, 176, W, 8, '#ffc93c');
  t(teamName(m.who).toUpperCase(), 30, 60, 60, '#fff', 'left', 440, 800); t(`${m.overs} ${m.set === 5 ? 'balls' : 'overs'}`, 30, 128, 52, '#ffffffd0', 'left', 440, 700); t(m.maxWickets < 99 ? `${m.runs}/${m.wickets}` : `${m.runs}`, 994, 94, 176, '#fff', 'right', 520, 900);
  const k = m.striker; (!k ? [] : [...new Set(m.on)].sort((a, b) => a - b).map(i => m.bats[i])).forEach((p, i) => { const y = 232 + i * 78, on = p === k; if (on) { box(0, y - 38, W, 76, '#223a86'); box(0, y - 38, 14, 76, '#ffc93c'); } t(p.n, 36, y + 2, 60, on ? '#fff' : '#b9c5ea', 'left', 600, on ? 800 : 700); t(p.r, 820, y + 2, 70, '#fff', 'right', 160, 900); t(p.b, 994, y + 4, 50, '#9fb2ea', 'right', 130, 700); });
  const q = m.bowler; if (q) { box(0, 350, W, 72, '#141f4a'); t(q.n, 36, 387, 52, '#ffc93c', 'left', 600, 700); t(`${q.w}-${q.r}`, 820, 387, 60, '#fff', 'right', 180, 900); t(oversOf(q.b, m.set), 994, 388, 46, '#9fb2ea', 'right', 130, 700); }
  t(need() || foot, 36, 468, 56, '#fff', 'left', 950, 800);
}
function drawScore() { if (game?.mode === 'show' && match) sd.live(Math.max(0, match.runs - 5 * match.wickets));
  const ball = () => [last.speed, last.name].filter(Boolean).join('   '); soon('hud', () => { board(hudTex.userData.g, 600, caption || ball()); hudTex.needsUpdate = true; }); soon('screen', () => { bigBoard(world.screen.userData.g, ball()); world.screen.needsUpdate = true; });
}

// ---------- menu ----------
const MW = 1440, MH = 940, menuTex = tex(MW, MH, () => {}), menu = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3 * MH / MW), new THREE.MeshBasicMaterial({ map: menuTex, toneMapped: false, transparent: true })); scene.add(menu);
let card = null; // the innings open in the scorecard, or null
const ptr = { x: 0, y: 0 }; let moving = null, choosing = false; // where you are pointing on the menu, and the fielder you are moving (null: the page for it is closed)
const NONE = -2, litUp = lamp(menu, MW, MH); // the button you point at is lit by a sheet of its own, not drawn into the menu
let buttons = [], hover = -1, state = 'title', paused = false, result = null, page = 'play';
const menuOpen = () => state === 'menu' || paused; let mid = '', wasPage = 'play'; // the page open while the game is paused: bat, hands, settings, or none
// Changing hands moves you to the other side of the pitch, so while a ball is on its way it waits until that ball is over.
let swap = null; const canSwap = () => state === 'menu' || (!net && ['ready', 'guard', 'aim'].includes(state));
function swapHands(side, ctrl) { if (canSwap()) { swap = null; if (side === S.hand && ctrl === holder()) return; setSide(side, ctrl); if (state !== 'menu') { if (state === 'ready') again = true; menuHere(); } } else swap = side === S.hand && ctrl === holder() ? null : { side, ctrl }; }
let again = false; const swapNow = () => { if (!swap) return false; const q = swap; swap = null; setSide(q.side, q.ctrl); return true; };
const carryOn = () => { paused = false; mid = ''; if (again) { again = false; if (state === 'ready') { state = 'guard'; toGuard(); } } };
const batPic = photos(renderer, id => { const b = buildBat(true, true); b.remove(b.userData.gloves); b.userData.set(id); return b; }, { raw: true, w: 150, h: 300, tilt: [-0.05, 0.35, -0.12] });
const sheetPic = batSheet(() => relook()), onePic = id => sheetPic(id) || batPic.soon(id, relook); // one new photo at a time, made on the side, so that the page opens at once
const pages = buildPages({ bats: BATS, pic: onePic, mine: (k, b) => game?.career && paused ? S.career.bats.includes(k) : !b.career, bat: batNow, setBat: id => { if (game?.career && paused) S.career.bat = id; else S.bat = id; lent = false; bat.userData.set(id); save(); }, hands: () => ({ side: swap?.side || S.hand, ctrl: swap?.ctrl || holder(), set: swapHands, later: !!swap, bowling: paused && bowling() }), two: () => S.two, real: () => !!S.real?.on, lean: () => S.lean, setLean: v => { S.lean = v ? clamp(S.lean + v, -30, 30) : 0; save(); },
  setTwo: v => { if (v === 'real') { page = 'realbat'; return; } S.two = v === 'two'; if (S.real) S.real = { ...S.real, on: false }; batFresh = false; if (paused && state === 'ready') again = true; save(); }, paused: () => paused, on: () => carryOn(), back: () => { if (paused) mid = ''; else page = wasPage; }, done: () => { page = wasPage; } });
const bossPic = new Image(); bossPic.src = new URL('../sports/heads/tarrant.webp', import.meta.url).href;
const GROUPS = { Matches: ['t20', 'odi', 'test', 't10', 'five', 'hundred', 'super', 'cup', 'golden'], Cups: [], Challenges: ['sixes', 'chase', 'death', 'targets', 'boundary', 'express', 'spinweb', 'survival', 'rearguard'], Bowling: ['wickets', 'allout', 'defend', 'zones', 'bowlnets'], Fielding: ['slips', 'high'], Practice: ['nets', 'pick', 'round', 'own'], 'With mates': ['duel', 'trio', 'tour'], Tarrant: ['boss'] };
const BADGE = { boss: ['BOSS', '#ee3fa0'], pick: ['PICK', '#e0561f'], round: ['360', '#7b3ff2'], slips: ['SLIPS', '#0f9bb0'], high: ['HIGH', '#1f8fe0'], allout: ['10W', '#a3182b'], own: ['SET', '#e0561f'], golden: ['1W', '#c79a1e'], tour: ['DRAW', '#7b3ff2'], t20: ['T20', '#7b3ff2'], odi: ['50', '#1f8fe0'], test: ['TEST', '#c0392f'], t10: ['T10', '#e0561f'], hundred: ['100', '#d61f7a'], super: ['S/O', '#e09a00'], cup: ['CUP', '#c79a1e'], duel: ['1v1', '#14997a'], trio: ['1v1v1', '#d61f7a'], sixes: ['6', '#7b3ff2'], chase: ['18', '#e0561f'], five: ['T5', '#0f9bb0'], death: ['DEATH', '#a3182b'], boundary: ['4+6', '#1c9a5f'], express: ['FAST', '#e09a00'], spinweb: ['SPIN', '#14997a'], rearguard: ['SAVE', '#4a63c9'], targets: ['+10', '#16a05a'], survival: ['1W', '#c0392f'], nets: ['BAT', '#1f8fe0'], bowlnets: ['BOWL', '#14997a'], zones: ['SPOT', '#16a05a'], defend: ['6', '#c0392f'], wickets: ['W', '#d61f7a'] };
// The nets where you choose: who bowls, how quick, which ball, and where it lands.
function pickRows(next) {
  const q = S.pick, st = P.STYLES[q.by] || P.STYLES[q.by = 'fast'], balls = ['mix', ...P.ballsOf(q.by)], sp = P.pickSpeeds(st.kind), set = k => v => { S.pick = { ...S.pick, [k]: v }; }; if (!balls.includes(q.ball)) q.ball = 'mix'; if (!sp.includes(q.kmh)) q.kmh = 0;
  next('Bowler', Object.keys(P.STYLES), q.by, st.name, `${st.left ? 'Left' : 'Right'} arm, ${st.kind === 'pace' ? 'pace' : 'spin'}`, v => { S.pick = { ...S.pick, by: v, ball: 'mix', kmh: P.STYLES[v].kind === st.kind ? q.kmh : 0 }; }); next('Speed', sp, q.kmh, q.kmh ? `${q.kmh} km/h` : 'Their usual speed', q.kmh ? '' : 'Goes with your difficulty', set('kmh'));
  next('Ball', balls, q.ball, q.ball === 'mix' ? 'A bit of everything' : P.BALL_NAMES[q.ball], '', set('ball')); next('Where it lands', Object.keys(P.PICK_LENGTH), q.length, P.PICK_LENGTH[q.length][0], '', set('length')); next('Line', Object.keys(P.PICK_LINE), q.line, P.PICK_LINE[q.line][0], '', set('line'));
}
let group = Object.keys(GROUPS).find(k => GROUPS[k].includes(S.mode)) || 'Matches';
let guideAt = 0;
function drawMenu() { litUp();
  paintMenu(); 
}
function paintMenu() {
  const { g } = menuTex.userData; buttons = []; youUp.hide();
  if (leaving()) { g.clearRect(0, 0, MW, MH); waitSign(g, MW, MH, 'Main menu', FONT); menuTex.needsUpdate = true; return; }
  g.clearRect(0, 0, MW, MH); sheet(g, MW, MH, '#ffc93c'); g.textBaseline = 'middle';
  const text = (t, x, y, size, col = '#b6bfd0', w = MW - 80, weight = 500, align = 'left') => { g.textAlign = align; g.fillStyle = col; g.font = `${weight} ${size}px ${FONT}`; g.fillText(t, x, y, w); };
  const plate = (x, y, w, h, a, b, rad = Math.min(24, h * 0.36)) => { if (a === b) { shape(g, x, y, w, h, { fill: a, rad }); return; } const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill(); };
  const btn = (x, y, w, h, label, on, fn, big, size, col) => { const hot = buttons.push({ x, y, w, h, fn, label }) - 1 === NONE, tab = col === 'tab', ink = shape(g, x, y, w, h, { on, main: big, red: col && !tab, tab, hot }); text(label, x + w / 2, y + h / 2 + 2, size || (big ? 46 : 32), ink, w - 20, big ? 800 : 700, 'center'); };
  // Choices side by side in one slot. list: [[label, on, fn]]
  const tabs = (x, y, w, h, list, size) => { groove(g, x, y, w, h); const W = w / list.length; list.forEach(([l, on, fn], i) => btn(x + i * W, y, W, h, l, on, fn, 0, size, 'tab')); };
  // A game mode: coloured badge, name, and what it is.
  const tile = (x, y, w, h, k) => {
    const m = MODES[k], [tag, col] = BADGE[k], on = S.mode === k, i = buttons.push({ x, y, w, h, label: m.name, fn: () => { S.mode = k; save(); dress(k); } }) - 1, hot = i === NONE, best = S.bests[bestKey(k, S.level)];
    shape(g, x, y, w, h, { pick: on, hot });
    plate(x + 16, y + 16, 116, 62, col, col, 12); text(tag, x + 74, y + 48, 34, '#fff', 104, 900, 'center'); text(m.name, x + 146, y + 48, 35, '#fff', w - 162, 800); wrap(m.blurb, x + 18, y + 95, w - 36, 24); if (best) text(`Best ${best}`, x + w - 18, y + h - 14, 22, '#ffc93c', 150, 800, 'right');
  };
  const wrap = (t, x, y, w, size, col = '#b6bfd0') => { g.font = `500 ${size}px ${FONT}`; let line = ''; for (const q of t.split(' ')) { if (line && g.measureText(line + q).width > w) { text(line, x, y, size, col, w); line = ''; y += size * 1.25; } line += q + ' '; } text(line, x, y, size, col, w); return y + size * 1.25; };
  const draws = () => ({ g, text, btn, tabs, wrap, plate, MW, buttons: () => buttons, last: () => buttons.at(-1) }), d = draws();
  // One setting: arrows either side of the current choice, with what it means underneath.
  const cycle = (x, y, w, name, keys, cur, label, sub, set, open) => {
    const i = Math.max(0, keys.indexOf(cur)), go = d => () => { set(keys[(i + d + keys.length) % keys.length]); save(); }; text(name, x + 6, y + 18, 27, '#8b96aa', w, 600);
    groove(g, x, y + 38, w, 80, 0); btn(x, y + 38, 74, 80, '\u2039', 0, go(-1), 0, 60, 'tab'); btn(x + w - 74, y + 38, 74, 80, '\u203a', 0, go(1), 0, 60, 'tab'); if (open) shape(g, x + 82, y + 44, w - 164, 68, { hot: buttons.push({ x: x + 82, y: y + 38, w: w - 164, h: 80, label, fn: open }) - 1 === NONE }); text(label, x + w / 2, y + (sub ? 65 : 80), 36, '#fff', w - 180, 800, 'center'); if (sub) text(sub, x + w / 2, y + 100, 23, '#b6bfd0', w - 180, 500, 'center');
  };
  const row = (y, name, opts, cur, set, h = 68) => { text(name, 44, y + h / 2 + 1, 32, '#b6bfd0', 330, 600); const list = opts.map(([v, l]) => [l, v === cur, () => { set(v); save(); }]); if (cur !== null) tabs(404, y + 5, 988, h - 10, list); else list.forEach(([l, on, fn], i) => { const W = 996 / list.length; btn(400 + i * W, y, W - 12, h, l, on, fn); }); };
  const live = match && { who: match.who, runs: match.runs, wkts: match.wickets, balls: match.balls, bats: match.bats, bowl: match.bowl, extras: match.extras, set: match.set, shots: match.shots };
  const sheets = !game ? (page === 'career' ? S.career?.sheet || [] : []) : [...game.card.filter(c => c.bats), ...(live?.bats && (paused || game.solo) ? [live] : [])];
  const settings = () => {
      let y = 132; const next = (...a) => { row(y, ...a, 64); y += 72; }, yes = [[true, 'On'], [false, 'Off']]; if (!paused) next('Your player', [['me', nameOf(myLook().who)], ['all', 'Change your player']], 'me', v => { if (v === 'all') pickYou('settings'); });
      next('Bat and hands', [['bat', `Bat: ${BATS[batNow()].name}`], ['hands', 'Your hands and how you hold it']], null, v => { if (paused) mid = v; else { wasPage = 'settings'; page = v; } });
      next('Vibration', [[0, 'Off'], [1, 'Gentle'], [2, 'Strong']], S.rumble, v => { S.rumble = v; feel({ quality: 1, batSpeed: 20 }); }); next('Effects', [[2, 'Big'], [1, 'Small'], [0, 'Off']], S.show ?? 2, v => { S.show = v; }); next('Ball tracking', yes, S.track, v => S.track = v); next('Replays', Object.entries(REPLAYS).map(([k, l]) => [+k, l]), S.replay, v => S.replay = v);
      next('Sound and comfort', [['go', 'Music, volume, turning, colours']], null, () => { if (paused) mid = 'comfort'; else page = 'comfort'; }); next('Spoken commentary', yes, S.voice, v => { S.voice = v; if (!v) box.hush(); });
      if (paused) { btn(44, 828, 300, 92, 'Back', 0, () => { mid = ''; }, 0, 38); btn(358, 828, MW - 402, 92, 'Carry on playing', 0, carryOn, 1, 44); } y = Math.min(y + 8, 740); text('Flick one stick sideways to turn, push the other to walk. With two hands on the bat, hold the', 44, y + 18, 26); text('other controller next to the first when you take guard. Everything saves by itself.', 44, y + 50, 26);
  };
  if (moving !== null) fieldPage(g, text, btn);
  else if (choosing) { text('Pick your ball', 44, 60, 56, '#fff', 900, 900); let i = 0; pickRows((...a) => { cycle(44 + (i % 2) * 682, 170 + Math.floor(i / 2) * 180, 670, ...a); i++; }); text('The next ball is this one.', 44, 760, 32, '#ffc93c'); btn(44, 816, MW - 88, 100, 'Bowl it', 0, () => { choosing = paused = false; if (state === 'ready') nextBall(); }, 1); }
  else if (card !== null && sheets.length) {
    card = clamp(card, 0, sheets.length - 1); const c = sheets[card], set = c.set || 6; wheel.on &&= !!c.shots?.length;
    text(`${c.n || teamName(c.who)}  ${c.runs}/${c.wkts}`, 44, 60, 56, '#fff', 620, 900); text(`${oversOf(c.balls, set)} ${set === 5 ? 'balls' : 'overs'}`, 690, 62, 34, '#b6bfd0', 250);
    if (sheets.length > 1) { btn(960, 20, 90, 74, '\u2039', 0, () => { card = Math.max(0, card - 1); }, 0, 56); text(`${card + 1} of ${sheets.length}`, 1110, 58, 30, '#fff', 110, 700, 'center'); btn(1170, 20, 90, 74, '\u203a', 0, () => { card++; }, 0, 56); } btn(1276, 20, 128, 74, result?.end && !paused ? 'Next' : 'Back', 0, () => { card = null; }, 1, 32);
    if (wheel.on) { shotMap(g, c, text, btn); menuTex.needsUpdate = true; return; } if (c.shots?.length) btn(950, 816, 446, 100, 'Shot map', 0, () => { wheel.on = true; wheel.who = -1; }, 0, 38);
    const N = c.bats.slice(-11), col = (l, x, y, s = 24, k = '#8b96aa', wt = 700) => text(l, x, y, s, k, 90, wt, 'right');
    text('Batter', 44, 148, 24, '#8b96aa', 300, 700); [['R', 700], ['B', 772], ['4s', 834], ['6s', 896]].forEach(([l, x]) => col(l, x, 148));
    N.forEach((b, i) => { const y = 190 + i * 56, not = !b.out; if (i % 2 === 0) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(34, y - 28, 880, 56); } text(b.n, 44, y, 30, '#fff', 290, not ? 800 : 600); text(b.out || (b.outs ? `out ${b.outs} time${b.outs > 1 ? 's' : ''}` : 'not out'), 346, y, 23, not ? '#7df0ae' : '#8b96aa', 290); col(b.r, 700, y, 32, '#fff', 900); col(b.b, 772, y, 27, '#b6bfd0'); col(b.f, 834, y, 27, '#b6bfd0'); col(b.s, 896, y, 27, '#b6bfd0'); });
    text(`Extras ${c.extras || 0}`, 44, 196 + N.length * 56, 27, '#b6bfd0', 400, 700);
    text('Bowler', 950, 148, 24, '#8b96aa', 200, 700); [[set === 5 ? 'B' : 'O', 1250], ['R', 1322], ['W', 1394]].forEach(([l, x]) => col(l, x, 148));
    c.bowl.filter(b => b.b || b.r).forEach((b, i) => { const y = 190 + i * 56; text(b.n, 950, y, 28, '#fff', 230, 600); col(oversOf(b.b, set), 1250, y, 27, '#b6bfd0'); col(b.r, 1322, y, 27, '#b6bfd0'); col(b.w, 1394, y, 32, '#ffc93c', 900); });
  } else if (paused && mid === 'bat') pages.bat(d);
  else if (paused && mid === 'hands') pages.hands(d);
  else if (paused && mid === 'comfort') comfortPage(text, btn, row, () => { mid = 'settings'; });
  else if (paused && mid === 'settings') { text('Settings', 44, 60, 56, '#fff', 900, 900); settings(); }
  else if (paused) {
    if (sheets.length) btn(1010, 20, 386, 74, 'Scorecard', 0, () => { card = 99; }, 0, 36);
    text('Paused', 44, 60, 62, '#fff', net?.voice ? 270 : 940, 900); if (net?.voice) { btn(330, 20, 300, 74, net.voice.mine ? 'Mic on' : S.talk && talkNote ? 'Mic not allowed' : 'Mic off', net.voice.mine, () => setTalk(!net.voice.mine), 0, 34); btn(642, 20, 356, 74, `${mate()}: ${hearing()[1]}`, 0, () => { S.hear = HEAR[(HEAR.indexOf(hearing()) + 1) % 3][0]; net.voice.volume(S.hear); save(); }, 0, 32); }
    text(need(), 44, 152, 36, '#ffc93c', MW - 88, 700); btn(44, 184, MW - 88, 104, 'Carry on', 0, carryOn, 1, 52); const head = (t, y) => text(t, 44, y, 28, '#ffc93c', 900, 800), idle = ['ready', 'guard', 'aim'].includes(state), bw = bowling(), list = [], add = (l, fn) => list.push([l, () => { paused = false; again = false; fn(); }]), to = k => () => { mid = k; };
    head('Change while you play', 318); pages.line(d, [...(catching() || watching() ? [] : [pages.batCard(d, to('bat'), 'Change bat'), pages.handCard(d, to('hands'), 'Change hands')]), ['Settings', 'Sound, turning and more', to('settings'), { draw: pages.cog(d) }]], 340, 156);
    if (game.mode === 'pick') add('Change the ball', () => { choosing = paused = true; }); if (game.mode === 'nets') { add('Bag time', () => showOff()); add('Louis time', () => showOff('louis')); } add(catching() ? 'Put me back in my place' : bw ? 'Reset my position' : 'Take guard again', toGuard);
    if (!game.solo && !game.part && !game.f.whole && !net) add(idle ? 'Simulate the next over' : 'Simulate an over (after this ball)', () => { if (idle) simulateOver(); else simNext = true; });
    if (bw && game.mode !== 'zones') { add(`Field: ${FIELD_NAMES[S.field]}. Tap to change`, () => { const k = Object.keys(FIELD_NAMES); S.field = k[(k.indexOf(S.field) + 1) % k.length]; save(); refield(); paused = true; }); add('Move my fielders', () => { moving = -1; paused = true; }); }
    if (bw) add(S.round ? 'Bowling round the wicket. Tap to change' : 'Bowling over the wicket. Tap to change', () => { S.round = !S.round; save(); if (renderer.xr.isPresenting) recentre(false); if (state === 'aim') nextBall(); paused = true; });
    if (game.f.test && !bw && !game.part && match.target === null) add(idle ? 'Declare' : 'Declare (after this ball)', () => { if (idle) { game.declare(); endInnings(); } else declareNext = true; });
    if (/nets|survival|pick|slips|high/.test(game.mode) || (match.maxBalls === Infinity && !game.f.test && !bw)) add('Finish', () => { match.done = true; endInnings(); });
    head('This game', 524); const two = list.length > 1 ? 2 : 1, wide = (MW - 88 - 14 * (two - 1)) / two, tall = list.length > 6 ? 58 : 76; list.forEach(([l, fn], i) => btn(44 + (i % two) * (wide + 14), 546 + Math.floor(i / two) * (tall + 10), i === list.length - 1 && i % two === 0 ? MW - 88 : wide, tall, l, 0, fn, 0, 32));
    if (game.part) { const me = myMatch(game), y = 546 + Math.ceil(list.length / two) * (tall + 10) + 30; (game.goals || []).forEach((q, i) => { const n = goalDone(q, me); text(`${n >= q.n ? '\u2713' : '\u2022'} Goal: ${goalText(q)}. ${n} so far.`, 44, y + i * 50, 34, n >= q.n ? '#7df0ae' : '#b6bfd0'); }); }
    btn(44, 816, MW - 88, 100, game.mode === 'show' ? 'Back to the Showdown (this go will not count)' : !kept(game) || net ? 'Quit to menu' : 'Save and quit', 0, () => { paused = again = false; playOut(); page = backTo(); if (net) leaveNet(); toMenu(); home(); }, 0, 40, 1);
  } else if (result?.career) careerOver(d, { c: S.career, sub: `${result.sub || ''} ${game.sum().slice(0, 2).join('.  ')}`.trim(), menu: () => { page = 'play'; home(); }, go: () => { page = 'career'; goTab('next'); home(); } });
  else if (result) {
    text(result.title, 44, 60, 70, result.win ? '#ffc93c' : '#fff', MW - 420, 900); if (sheets.length) btn(1090, 20, 306, 74, 'Scorecard', 0, () => { card = 99; }, 0, 36); text(result.sub || '', 44, 176, 42, '#fff'); if (result.stars !== undefined) for (let i = 0; i < 3; i++) star(g, 1120 + i * 110, 330, 50, i < result.stars);
    const pick = (game.f.duel || (game.hs && game.many && match?.who === 'you')) && !result.end && !result.restart; (result.lines || []).slice(0, pick ? 2 : 8).forEach((l, i) => text(l, 44, 250 + i * (pick ? 54 : 66), pick ? 36 : 42, '#b6bfd0', MW - 88, 600));
    if (pick) { // each player sets themselves up before they bat
      text(`${game.name(match.who)}, choose how you bat`, 44, 366, 38, '#ffc93c', 900, 800); const K = Object.keys(BATS).filter(k => !BATS[k].career), i = K.indexOf(S.bat);
      row(400, 'You bat', [['right', 'Right-handed'], ['left', 'Left-handed']], S.hand, v => setSide(v, S.ctrl)); row(488, 'Bat controller', [['left', 'Left controller'], ['right', 'Right controller']], holder(), v => setSide(S.hand, v));
      row(576, 'Hold the bat with', [[false, 'One hand'], [true, 'Two hands']], S.two, v => { S.two = v; if (S.real) S.real = { ...S.real, on: false }; }); row(664, 'Bat', [[-1, '\u2039'], [0, BATS[S.bat].name], [1, '\u203a']], null, v => { S.bat = K[(i + v + K.length) % K.length]; bat.userData.set(S.bat); });
    }
    if (result.end && (WB[game.mode] || game.mode === 'daily')) btn(44, 688, 500, 92, 'Leaderboard', 0, () => { const m = game.mode; page = 'play'; home(); openBoards(m); }, 0, 38);
    if (game.drill) { const back = () => { page = 'career'; goTab('nets'); home(); }, more = S.career.nets > 0; btn(44, 800, more ? 660 : MW - 88, 104, 'Back to your career', 0, back, !more); if (more) btn(718, 800, 678, 104, 'Have another go', 0, () => drill(game.drill), 1); }
    else if (result.end) { const tour = game.tour !== undefined || !!game.comp, alone = !net && !tour && /versus|team/.test(game.mode), out = () => { page = backTo(); if (net) leaveNet(); home(); }; if (tour || alone) btn(44, 800, MW - 88, 104, tour ? game.comp === 'cup' ? 'Back to the cup' : game.comp ? 'Back to the series' : 'Back to the tournament' : 'Menu', 0, out, 1); else btn(44, 800, 500, 104, 'Menu', 0, out); if (tour || alone) { /* one way on */ } else if (net) { if (net.host) btn(568, 800, MW - 612, 104, 'Rematch', 0, netStart, 1); else text(`${mate()} can start a rematch.`, 600, 852, 34); } else btn(568, 800, MW - 612, 104, result.next ? `Next: ${GROUNDS[CAMPAIGN[result.next].ground].name}` : game.career ? 'Next match' : 'Play again', 0, game.career ? careerMatch : game.mode === 'campaign' ? () => playStage(result.next ?? game.stage) : game.mode === 'daily' ? playDaily : newMatch, 1); }
    else btn(44, 800, MW - 88, 104, result.go, 0, () => { const again = result.restart; result = null; if (again) begin(game.start()); else { match = game.innings; toGuard(); } }, 1);
  } else if (page === 'showdown') {
    sd.draw({ W: MW, H: MH, g, title: s => text(s, 44, 70, 62, '#ffc93c', MW - 88, 900), text: (s, x, y, size, c, al, w, wt) => text(s, x, y, size, c, w, wt, al), btn: (l, x, y, w, h, fn, b = {}) => { const ink = b.main ? '#10151f' : '#fff'; btn(x, y, w, h, b.sub ? '' : l, b.on, fn, b.main, b.size || 36); if (b.sub) { buttons.at(-1).label = l; text(l, x + w / 2, y + h / 2 - 16, b.size || 38, ink, w - 28, 900, 'center'); text(b.sub, x + w / 2, y + h / 2 + 28, 26, b.main ? '#3a3410' : '#b6bfd0', w - 28, 600, 'center'); } } });
  } else {
    if (page !== 'bat' && page !== 'hands' && page !== 'teams' && page !== 'comfort') { text('Cricket', 44, 60, 56, '#fff', 420, 800); tabs(516, 24, 880, 70, [['play', 'Play'], ['campaign', 'Campaign'], ['career', 'Career'], ['friends', 'Online'], ['settings', 'Settings']].map(([k, l]) => [l, page === k || (k === 'play' && /setup|saves|daily|tour|tname|world|you|more|comp/.test(page)) || (k === 'settings' && /user|realbat/.test(page)) || (k === 'career' && /create|hall/.test(page)), () => { page = k; if (k === 'campaign') rung = Math.min(S.campaign.open, CAMPAIGN.length) - 1; }]), 32); } // those two have a heading of their own
    const m = MODES[S.mode], both = !m.solo && !m.duel, own = S.mode === 'own', K = Object.keys, L = P.LEVELS, B = BATS[S.bat], G = GROUNDS[S.ground], sv = S.saves[0], n = sv?.innings;
    if (page === 'play') { // pick a game
      const from = k => () => { wasPage = 'play'; page = k; }; K(GROUPS).forEach((k, i, a) => { const w = (MW - 88) / a.length, x = 44 + i * w, on = k === group; btn(x, 124, w, 64, k, 0, () => { group = k; if (k === 'Tarrant') fetchHim(); }, 0, 32, 'tab'); if (on) { text(k, x + w / 2, 158, 32, '#fff', w - 20, 800, 'center'); g.fillStyle = '#ffc93c'; g.beginPath(); g.roundRect(x + w / 2 - 34, 186, 68, 6, 3); g.fill(); } });
      if (group === 'Cups') cupCards(d, compList()); GROUPS[group].forEach((k, i) => tile(44 + (i % 3) * 454, 212 + Math.floor(i / 3) * 148, 440, 140, k)); if (group === 'Tarrant') { btn(498, 243, 898, 78, `You are ${nameOf(myLook().who)}. Change your player`, 0, () => pickYou('play'), 0, 34); if (bossPic.complete && bossPic.naturalWidth) { g.save(); g.beginPath(); g.roundRect(44, 364, 284, 284, 24); g.clip(); g.fillStyle = '#ee3fa0'; g.fillRect(44, 364, 284, 284); g.drawImage(bossPic, 44, 364, 284, 284); g.restore(); } [STARS.tarrant.ABOUT, 'He bowls every ball: fast, then spin, then very fast.', 'You have three wickets each. Get him out three times.', `Always a step harder than your own setting: ${P.LEVELS[bossLevel(S.level)].name}.`, S.boss ? `You have beaten him ${S.boss[0]} time${S.boss[0] === 1 ? '' : 's'}. He has won ${S.boss[1]}.` : 'Nobody has beaten him yet.'].forEach((l, i) => text(l, 360, 392 + i * 56, i ? 32 : 38, i === 4 ? '#ffc93c' : !i ? '#ff8fd0' : '#e4e9f2', 1030, 600)); }
      text('Difficulty', 44, 690, 32, '#ffc93c', 170, 800); tabs(212, 664, 826, 52, K(L).map(k => [L[k].name, S.level === k, () => { S.level = k; save(); }]), 30); btn(1062, 662, 334, 56, `Name: ${users().find(u => u.on).name}`, 0, () => { sureUser = null; page = 'users'; }, 0, 28);
      const five = (MW - 88 - 48) / 5; youUp.button(d, 44, 728, five, 88, () => pickYou('play')); [['Teams', S.foe === '*' ? 'v any country' : S.foe ? `v ${S.foe}` : S.team || 'Pick who plays', () => { teamSheet.ask('foe'); from('teams')(); }, { draw: (x, y, w, h) => drawShirt(g, kitsFor(S.team, S.foe, false, KITS)[S.foe && S.foe !== '*' ? 'foe' : 'you'], x, y + (h - w) / 2, w) }], pages.batCard(d, from('bat')), pages.handCard(d, from('hands')), ['Ground, rules', G.name, from('setup'), { size: 33 }]].forEach(([l, u, f, o], i) => pages.card(d, l, u, 44 + (i + 1) * (five + 12), 728, five, 88, f, o));
      const row = [...(sv ? [S.saves.length > 1 ? [`Saved (${S.saves.length})`, () => { page = 'saves'; full = null; sureSave = ''; }, 0, 38] : [`Continue ${MODES[sv.mode].name}${n ? ` ${n.runs}/${n.wickets}` : ''}`, () => resume(), 0, 34]] : []), ['Main menu', () => { save(); mainMenu(); }, 0, 38], ['More to play', from('more'), 0, 38], ['Play', newMatch, 1, 58]], u = (MW - 88 - 14 * row.length) / (row.length + 1); row.forEach(([l, f, big, z], i) => btn(44 + i * (u + 14), 828, big ? u * 2 + 14 : u, 92, l, 0, f, big, z));
    } else if (page === 'more') {
      const c = [['Daily 12', 'The same 12 balls for everybody, once a day', () => { page = 'daily'; pal = { typed: '', note: '' }; }], ['Leaderboards', 'The best scores in every challenge', () => openBoards()], [sd.on ? 'Carry on Showdown' : 'Showdown', 'All the sports, one against one', () => sd.show()], ['Bag time', STORE ? 'He has lost his kit bag again' : 'Tarrant runs out looking for the bag', () => showOff()], ['Louis time', 'Louis pinches the ball and goes for a run', () => showOff('louis')], ['Learn to play', 'A few easy jobs in the nets, one at a time', () => teach.begin(JOBS)], ['Who is playing?', 'Everyone has their own saves and scores', () => { sureUser = null; page = 'users'; }], ['Guide to each mode', 'What you do in every one', () => { guideAt = 0; page = 'guide'; }]];
      text('More to play', 44, 172, 56, '#fff', 900, 900); c.forEach(([l, t, f], i) => { const x = 44 + (i % 2) * 683, y = 218 + Math.floor(i / 2) * 150; btn(x, y, 669, 138, '', 0, f, 0, 1); buttons.at(-1).label = l; text(l, x + 32, y + 50, 44, '#fff', 610, 900); text(t, x + 32, y + 98, 29, '#b6bfd0', 610, 600); }); btn(44, 828, 440, 92, 'Back', 0, () => { page = 'play'; }, 0, 38);
    } else if (page === 'guide') {
      const L = Object.values(MODES).filter(m => !m.hidden), pages = Math.ceil(L.length / 7); text('Guide to each mode', 44, 172, 56, '#fff', 900, 900); text(`${guideAt + 1} of ${pages}`, 1396, 172, 34, '#b6bfd0', 240, 700, 'right');
      L.slice(guideAt * 7, guideAt * 7 + 7).forEach((m, i) => { const y = 250 + i * 80; text(m.name, 44, y, 36, '#ffc93c', 1300, 900); text(m.blurb, 44, y + 36, 29, '#fff', 1350, 600); }); btn(44, 828, 440, 92, 'Back', 0, () => { page = 'more'; }, 0, 38); btn(956, 828, 440, 92, 'Next page', 0, () => { guideAt = (guideAt + 1) % pages; }, 0, 38);
    } else if (page === 'setup') { // and how to play it
      const [tag, col] = BADGE[S.mode], W = 440, at = [...Array(9)].map((_, i) => [44 + (i % 3) * 454, 262 + Math.floor(i / 3) * 172, W]); let i = 0; const next = (...a) => cycle(...at[i++], ...a), set = k => v => { S[k] = v; };
      plate(44, 138, 150, 92, col, col, 14); text(tag, 119, 186, 40, '#fff', 138, 900, 'center'); text(m.name, 216, 164, 46, '#fff', 1100, 900); text(m.blurb, 216, 212, 28, '#b6bfd0', 1150);
      if (own) { // your own target: big steps with the arrows, or straight to a round number
        const q = S.goal, step = q.runs < 30 ? 5 : q.runs < 100 ? 10 : 25, list = [...new Set([q.runs, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 125, 150, 175, 200, 250, 300, 350, 400, 500])].sort((a, b) => a - b); next('Your target', list, q.runs, `${q.runs} runs`, q.overs ? `${(q.runs / q.overs).toFixed(1)} an over` : 'Take as long as you like', v => { S.goal = { ...q, runs: v }; });
        next('Overs', [1, 2, 3, 5, 10, 20, 50, 0], q.overs, q.overs ? `${q.overs} over${q.overs === 1 ? '' : 's'}` : 'No limit', '', v => { S.goal = { ...q, overs: v }; }); next('Wickets', [1, 2, 3, 5, 10], q.wickets, q.wickets === 1 ? 'Golden wicket' : `${q.wickets} wickets`, q.wickets === 1 ? 'Out once and it is over' : '', v => { S.goal = { ...q, wickets: v }; });
      }
      if (S.mode === 'golden') next('Overs each', [5, 10, 20, 50, 0], S.goldOvers, S.goldOvers ? `${S.goldOvers} overs` : 'No limit', 'One wicket each', set('goldOvers'));
      next('Difficulty', K(L), S.level, L[S.level].name, m.hands ? 'How hard they come at you' : `Bowling up to ${Math.round(39 * L[S.level].pace * 3.6)} km/h`, set('level'));
      if (!m.hands) next('Bat', K(BATS).filter(k => !BATS[k].career), S.bat, B.name, 'Tap to see all the bats', v => { S.bat = v; bat.userData.set(v); }, () => { wasPage = 'setup'; page = 'bat'; });
      if (!m.duel && !/pick|boss|tour/.test(S.mode)) next('You play against', ['', '*', ...CLUBS, ...NATIONS].filter(n => !n || n !== S.team), S.foe, S.foe === '*' ? 'Any country' : S.foe || (m.cup ? 'Any country' : 'Any club'), S.team ? `You are ${S.team}` : 'Tap to see all the teams', v => { S.foe = v; dress(); }, () => { teamSheet.ask('foe'); wasPage = 'setup'; page = 'teams'; });
      if (S.mode === 'pick') pickRows(next);
      next('Ground', K(GROUNDS).filter(k => isOpen(k, S.campaign)), S.ground, G.name, `${G.city}. ${P.PITCHES[S.ground]?.note || ''}`, v => { S.ground = v; const { g } = menuTex.userData; waitSign(g, MW, MH, GROUNDS[v].name, FONT, '#ffc93c', 1, 'Getting the ground ready.'); menuTex.needsUpdate = true; if (!renderer.xr.isPresenting) toGround(v); else { building = v; setTimeout(() => { if (building !== v) return; building = ''; if (state === 'menu' && S.ground === v) toGround(v); if (menuOpen()) drawMenu(); }, 90); } });
      if (both) next('You play', ['both', 'bat', 'bowl'], S.role, { both: 'Bat and bowl', bat: 'Batting', bowl: 'Bowling' }[S.role], S.role === 'both' ? '' : 'The rest is played out for you', set('role'));
      if (both && !m.whole) next('Skipping', ['all', 'key'], S.pace, { key: 'Skip some', all: 'Every ball' }[S.pace], S.pace === 'key' ? 'The computer plays the rest' : 'Only what you do counts', set('pace'));
      if (!m.bowl && !m.face && !m.hands && S.mode !== 'pick') next('Bowling you face', K(P.BOWLERS), S.bowling, P.BOWLERS[S.bowling], '', set('bowling'));
      next('Weather', ['sun', 'cloud', 'rain'], S.weather, { sun: 'Clear', cloud: 'Overcast', rain: 'Rain' }[S.weather], { sun: '', cloud: 'The ball swings more', rain: 'Can cut a match short' }[S.weather], v => { S.weather = v; dress(S.mode); });
      if (m.bowl || both) next('Your field', K(FIELD_NAMES), S.field, FIELD_NAMES[S.field], S.field === 'own' ? 'Point here to move them' : 'When you bowl', set('field'), S.field === 'own' && (() => { moving = -1; }));
      btn(44, 816, 440, 100, 'Back', 0, () => { page = 'play'; }, 0, 38); btn(498, 816, 898, 100, S.mode === 'tour' ? 'Tournament' : 'Play', 0, newMatch, 1, 58);
    } else if (page === 'campaign') campaignPage(g, text, btn, plate, wrap);
    else if (page === 'comp') compPage(d, compFor());
    else if (page === 'daily') dailyPage(text, btn);
    else if (page === 'world') worldPage(g, text, btn);
    else if (page === 'realbat') realPage(text, btn);
    else if (page === 'career') {
      const c = S.career; if (!c) { text('Play as one cricketer', 44, 190, 60, '#fff', 1000, 900); ['Two clubs in the village league want you. Pick one of them.', 'You start with a two dollar bat from the op shop.', 'Make runs and meet your goals to earn coins.', 'Spend them on training, better bats and new balls.', 'Play 9 matches a season, then a final. Play well and bigger clubs want you.', 'You start at 17. When you retire, you go in the Hall of Fame.', 'There are 50 clubs. Get past the state league and you play for Australia.', 'You are the batter. The bowling is played out for you.'].forEach((l, i) => text(l, 44, 276 + i * 60, 36)); const wall = S.hall.length; if (wall) btn(44, 816, 420, 100, 'Hall of Fame', 0, () => { page = 'hall'; }, 0, 38); btn(wall ? 478 : 44, 816, wall ? 918 : MW - 88, 100, 'Create your player', 0, () => { draft = S.name; page = 'create'; }, 1); }
      else careerPage(d, { c, name: careerName(c), fix: fixture(c, S.level), base: S.level, sheet: () => { card = 0; }, saved: !!S.savedCareer, bats: BATS, pic: onePic, modes: MODES, goal: goalText, ground: id => GROUNDS[id].name, note: id => P.PITCHES[id]?.note || '', level: id => P.LEVELS[id].name, face: (g, x, y, s) => youUp.face(g, x, y, s), save, wear: () => {}, ding: () => sfx.coin(), no: () => sfx.nope(),
        play: () => { if (S.savedCareer) resume(S.savedCareer); else careerMatch(); }, room: intoRoom, others: S.careers, max: MAX_CAREERS, nameOf: careerName, swap: swapCareer, drop: dropCareer, add: () => { draft = ''; page = 'create'; }, hall: S.hall, visit: f => intoRoom(f), drill, look: lookAround, rebuild: () => { if (world.ground !== 'village') return; growVillage(c.ground, c.old); world.setGround('village'); },
        hang: () => { S.hall = E.hang(S.hall, E.fame(c, careerName(c))); showPlaque(0); dropCareer(-1); page = 'hall'; fireworks(); sfx.cheer(1, 5); } });
    } else if (page === 'hall') {
      text('Hall of Fame', 44, 172, 62, '#ffc93c', 900, 900); text(S.hall.length ? `${S.hall[0].n} will coach your next career.` : '', 44, 228, 31, '#b6bfd0', 1352); hallPage(d, { hall: S.hall, visit: f => intoRoom(f) }); btn(44, 826, 660, 94, S.career ? 'Back to your careers' : 'Back', 0, () => { page = 'career'; goTab('next'); }, 0, 40); btn(718, 826, 678, 94, 'New career', 0, () => { if (S.careers.length >= MAX_CAREERS - 1 && S.career) { page = 'career'; goTab('careers'); return; } draft = ''; page = 'create'; }, 1, 44);
    } else if (page === 'you') youUp.page(draws(), { MW, MH, foot: who => {
      const n = nameOf(who); text('Names in your team', 44, 712, 30, '#b6bfd0', 290, 700); [[false, 'Normal names'], [true, `Everyone is ${n}`]].forEach(([v, l], i) => btn(340 + i * 292, 680, 282, 64, l, !!S.clones === v, () => { S.clones = v; save(); }, 0, 28));
      text('You see your player in replays and on the big screens.', 44, 776, 27, '#8b96aa', 880); btn(44, 816, 300, 100, 'Back', 0, () => { page = youFrom; }, 0, 38); btn(364, 816, MW - 408, 100, `Play as ${n}`, 0, () => { page = youFrom; }, 1, 46); } });
    else if (page === 'teams') teamSheet(d);
    else if (page === 'comfort') comfortPage(text, btn, row, () => { page = 'settings'; });
    else if (page === 'bat') pages.bat(d);
    else if (page === 'hands') pages.hands(d);
    else if (page === 'users') usersPage(text, btn);
    else if (page === 'saves') savesPage(text, btn);
    else if (page === 'create' || page === 'newuser' || page === 'tname') { // make your player: works with the pointer in the headset, or by typing
      text(page === 'tname' && naming !== 9 ? 'Name' : 'Your name', 44, 160, 34, '#8b96aa', 300, 700); plate(250, 126, 1146, 70, '#0b0f17', '#0b0f17', 12); text(draft ? draft + '|' : 'Point at the letters, or type', 276, 162, 42, draft ? '#fff' : '#6b768a', 1090, 800);
      ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((l, q) => [...l].forEach((k, i) => btn(44 + q * 50 + i * 135, 212 + q * 84, 126, 76, k, 0, () => typeName(k), 0, 40))); btn(1089, 380, 150, 76, 'Space', 0, () => typeName(' ')); btn(1248, 380, 148, 76, 'Delete', 0, () => typeName(''));
      if (page === 'newuser') { text('They get their own career, settings and best scores.', 44, 560, 36); btn(44, 816, 400, 100, 'Back', 0, () => { page = 'users'; }, 0, 38); btn(468, 816, MW - 512, 100, 'Save player', 0, () => { const id = draft.trim() && addUser(draft.trim()); if (id) { switchUser(id); page = 'settings'; } }, 1); }
      else if (page === 'tname') { text(naming < 0 ? 'What is the tournament called?' : naming === 9 ? named === 'world' ? 'Everyone in the world sees this name. A nickname is a good idea.' : 'The others in a tournament see this name.' : 'Who is playing?', 44, 560, 36); btn(44, 816, 400, 100, 'Back', 0, () => { page = named; }, 0, 38); btn(468, 816, MW - 512, 100, 'Done', 0, () => { const n = cleanName(draft); if (naming === 9) { S.name = n; } else if (naming < 0) S.tset.title = n; else S.tset.names[naming] = n; save(); page = named; }, 1); }
      else {
      text('You bat', 44, 542, 34, '#8b96aa', 200, 700); [['right', 'Right-handed'], ['left', 'Left-handed']].forEach(([v, l], i) => btn(250 + i * 577, 500, 565, 84, l, S.hand === v, () => setSide(v, S.ctrl)));
      text('Bat held in', 44, 638, 34, '#8b96aa', 200, 700); [['left', 'Left controller'], ['right', 'Right controller']].forEach(([v, l], i) => btn(250 + i * 577, 596, 565, 84, l, holder() === v, () => setSide(S.hand, v)));
      text('Matches', 44, 732, 34, '#8b96aa', 200, 700); [[false, 'All kinds'], [true, 'Test cricket. Two innings']].forEach(([v, l], i) => btn(250 + i * 577, 692, 565, 80, l, testsOn === v, () => { testsOn = v; }));
      text(`${S.hall[0] ? `${S.hall[0].n} will be your coach. ` : ''}Next, you choose between two clubs that want you.${S.career ? ' Your other careers are kept.' : ''}`, 44, 794, 26, '#b6bfd0');
      btn(44, 816, 400, 100, 'Back', 0, () => { page = 'career'; }, 0, 38); btn(468, 816, MW - 512, 100, 'Start career', 0, () => { if (S.career) { if (S.careers.length >= MAX_CAREERS - 1) { page = 'career'; return; } S.careers.unshift({ c: S.career, m: S.savedCareer }); } const n = draft.trim(); if (!S.name) S.name = n; S.savedCareer = null; S.career = newCareer(S.hall[0]); S.career.name = n || S.name; playTests(S.career, testsOn); testsOn = false; goTab('next'); save(); page = 'career'; }, 1);
      }
    } else if (page === 'friends') friendsPage(text, btn, row);
    else if (page === 'tour') tourPage(g, text, btn, row, plate);
    else {
      settings();
    }
  }
  menuTex.needsUpdate = true; litUp(buttons[hover]);
}
// The daily challenge: play it once, then swap codes.
let pal = { typed: '', note: '' };
function dailyPage(text, btn) {
  const day = today(), d = S.daily, done = d?.day === day, p = dailyPlan(day), date = new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
  text('Daily 12', 44, 168, 60, '#fff', 640, 900); text(`${date}. ${GROUNDS[p.ground].name}.`, 44, 226, 30, '#ffc93c', 660, 700); ['Everyone gets the same 12 balls today, at Pro', 'pace. Being out costs you 5 runs. Your first', 'go each day is the one that counts.'].forEach((l, i) => text(l, 44, 284 + i * 42, 31, undefined, 660));
  if (done) { text('Your score', 44, 452, 30, '#8b96aa', 300, 700); text(String(d.score), 44, 532, 116, '#fff', 260, 900); text('Your code', 330, 452, 30, '#8b96aa', 340, 700); text(dailyCode(d.day, d.score), 330, 532, 84, '#ffc93c', 360, 900); text(`${d.streak} day${d.streak === 1 ? '' : 's'} in a row. Best ever: ${d.best}.`, 44, 636, 30, '#b6bfd0', 660); } else { text('Not played yet today.', 44, 470, 38, '#fff', 660, 800); if (d) text(`Best ever: ${d.best}.`, 44, 524, 30); }
  btn(44, 712, 654, 84, "Today's leaderboard", 0, () => openBoards('daily'), 0, 36); btn(44, 816, 220, 100, 'Back', 0, () => { page = 'play'; }, 0, 38); btn(278, 816, 420, 100, done ? 'Play for fun' : 'Play', 0, playDaily, 1, done ? 42 : 58);
  text("Type a friend's code", 760, 168, 38, '#fff', 400, 800); text(pal.typed.padEnd(6, '\u2013').split('').join(' '), 760, 246, 72, '#ffc93c', 620, 900); if (pal.note) text(pal.note, 760, 326, 32, '#fff', 630, 700);
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Compare'].forEach((k, i) => btn(760 + (i % 3) * 214, 380 + Math.floor(i / 3) * 112, 202, 100, k, 0, () => { if (k === 'Clear') pal = { typed: '', note: '' }; else if (k !== 'Compare') { if (pal.typed.length < 6) pal.typed += k; pal.note = ''; } else { const q = readCode(pal.typed, day); pal.note = q.bad || (!done ? `They got ${q.score}. Now play yours.` : q.score === d.score ? `They got ${q.score}. It is a tie!` : `They got ${q.score}. ${d.score > q.score ? 'You win' : 'They win'} by ${Math.abs(d.score - q.score)}!`); } }, k === 'Compare' && pal.typed.length === 6));
}
// Leaderboards: the world's, and everyone's who plays on this headset. Only games that are the same for everybody count.
const WB = { sixes: 90, boundary: 140, survival: 3000, targets: 400, express: 140, spinweb: 140, zones: 400, round: 150, slips: 500, high: 500 }; // and the most anybody could really score in one
const wb = { world: true, board: 'daily', level: 'club', at: 0, list: null, me: null, note: '', key: '' };
const wbPath = () => (wb.board === 'daily' ? `days/${today()}` : `best/c-${wb.board}-${wb.level}`);
// Learn to play: only from the More to play page, when you ask for it. Rookie bowling in the nets, then a few balls of your own.
const practise = m => launch(new Game(m, 'rookie', 'all', m === 'nets' ? 'bat' : 'bowl', { player: S.name }), S.ground), teach = coach({ rig, xr: () => renderer.xr.isPresenting, at: [0, 3.9, -5.6, 2.9], sound: () => sfx.coin() }), JOBS = [
  { say: 'Face a ball', sub: xr => xr ? 'Stand side on with the bat down by your back foot. The bowler comes when you are still.' : 'Watch the ball out of the bowler\u2019s hand.', on: 'face', go: () => practise('nets') },
  { say: 'Hit it', sub: xr => xr ? 'Step to the ball and swing through it. Do not worry about where it goes.' : 'Click or tap as the ball gets to you.', on: 'bat', n: 3 },
  { say: 'Hit one to the fence', sub: xr => xr ? 'Swing hard, and hit it in the middle of the bat. Under the ball lifts it, over the top keeps it down.' : 'Time it well, and aim between the fielders.', on: 'fence' },
  { say: 'Now you bowl', sub: xr => xr ? 'You are at the other end. Hold the trigger, bring your arm over the top, and let go out in front.' : 'Pick your spot on the pitch, then bowl it.', on: 'bowl', n: 3, go: () => practise('bowlnets') }];
function comfortPage(text, btn, row, back) { text('Sound and comfort', 44, 60, 56, '#fff', 900, 900); comfortRows().forEach((r, i) => row(112 + i * 69, ...r, 63)); btn(44, 816, 300, 100, 'Back', 0, back, 0, 38); COMFORT.forEach((s, i) => text(s, 372, 846 + i * 40, 27, '#b6bfd0', 1020)); }
function openBoards(board) { wb.from = page === 'daily' ? 'daily' : 'play'; page = 'world'; wb.board = board || (WB[S.mode] ? S.mode : 'daily'); wb.level = S.level; wb.world = worldOn(); wb.at = 0; if (menuOpen()) drawMenu(); loadBoard(true); sendTops(); }
async function sendTops() { // whatever has not gone up yet, from this time or an earlier one with no internet
  const c = S.card; if (!worldOn() || !c?.on) return; const d = S.daily?.day === today() && S.daily.score > 0 && { d: S.daily.day, s: S.daily.score };
  try { if (await send(c, cleanName(S.name) || 'Player', S.tops, d)) { save(); if (page === 'world') loadBoard(true); } } catch (e) { if (page === 'world') { wb.note = 'Your scores have not gone up yet. They will next time.'; relook(); } }
}
async function loadBoard(anew) {
  if (!wb.world) { wb.list = users().map(u => { const d = loadSave(u.id); return { n: u.name, s: wb.board === 'daily' ? (d.daily?.day === today() ? d.daily.score : 0) : d.bests?.[`${wb.board}-${wb.level}`] || 0, me: u.on }; }).filter(q => q.s > 0).sort((a, b) => b.s - a.s); wb.note = ''; relook(); return; }
  const k = wb.key = wbPath(); wb.list = null; wb.me = null; wb.note = ''; relook();
  try { const list = await topOf(k, wb.board === 'daily' ? 72 : WB[wb.board], anew), id = S.card?.id, me = S.card?.on && !list.some(q => q.id === id) ? await mineOn(k, id) : null; if (wb.key !== k || !wb.world) return; wb.list = list.map(q => ({ ...q, me: q.id === id })); wb.me = me || null; } catch { if (wb.key !== k) return; wb.list = []; wb.note = 'Could not reach the world board. Check the internet.'; } relook();
}
function worldPage(g, text, btn) {
  const pick = f => () => { f(); wb.at = 0; loadBoard(); }, X = 440, Wd = MW - 44 - X, on = !!S.card?.on, names = [['daily', 'Daily 12, today'], ...Object.keys(WB).map(k => [k, MODES[k].name])];
  names.forEach(([k, l], i) => btn(44, 130 + i * 63, 372, 57, l, wb.board === k, pick(() => { wb.board = k; }), 0, 32));
  if (worldOn()) [[true, 'The world'], [false, 'This headset']].forEach(([v, l], i) => btn(X + i * (Wd / 2 + 4), 134, Wd / 2 - 4, 62, l, wb.world === v, pick(() => { wb.world = v; }), 0, 32)); else text('Best on this headset', X, 166, 42, '#fff', Wd, 900);
  if (wb.board !== 'daily') Object.keys(P.LEVELS).forEach((k, i, a) => btn(X + i * Wd / a.length, 206, Wd / a.length - 8, 54, P.LEVELS[k].name, wb.level === k, pick(() => { wb.level = k; }), 0, 28)); else text('The same 12 balls for everybody. Your first go is the one that counts.', X, 234, 28, '#b6bfd0', Wd);
  const L = wb.list, rows = 8; if (!L) text('Loading', X + 20, 330, 36); else if (!L.length) text(wb.note || 'Nobody is on this one yet. Be the first!', X + 20, 330, 36, '#fff', Wd - 30);
  else L.slice(wb.at, wb.at + rows).forEach((q, i) => { const y = 296 + i * 56, n = wb.at + i; if (q.me || i % 2 === 0) { g.fillStyle = q.me ? 'rgba(255,201,60,.22)' : 'rgba(255,255,255,.05)'; g.fillRect(X, y - 27, Wd, 54); } text(String(n + 1), X + 64, y, 34, n < 3 ? '#ffc93c' : '#8b96aa', 60, 900, 'right'); text(q.n, X + 96, y, 34, '#fff', Wd - 260, q.me ? 900 : 600); text(String(q.s), MW - 64, y, 38, '#ffc93c', 150, 900, 'right'); });
  const from = 296 + rows * 56 - 8; if (L?.length > rows) { btn(MW - 256, from, 100, 54, '\u2039', 0, () => { wb.at = Math.max(0, wb.at - rows); }, 0, 40); btn(MW - 144, from, 100, 54, '\u203a', 0, () => { if (wb.at + rows < L.length) wb.at += rows; }, 0, 40); }
  if (L?.length) text(wb.note || (wb.me ? `You: ${wb.me}. Not in the top 50 yet.` : ''), X, from + 28, 28, '#ffc93c', Wd - 240);
  btn(44, 836, 300, 84, 'Back', 0, () => { page = wb.from; }, 0, 38); if (!worldOn()) return;
  btn(358, 836, 500, 84, on ? 'Take my scores off' : 'Put my scores on it', 0, async () => {
    if (on) { S.card.on = false; save(); wb.note = 'Taking them off'; try { await forget(S.card, today()); wb.note = 'Your scores are off the world board.'; } catch { S.card.on = true; wb.note = 'Could not take them off. Check the internet.'; } save(); const n = wb.note; await loadBoard(true); wb.note = n; relook(); return; }
    if (!cleanName(S.name)) { nameIt(9, '', 'world'); return; } S.card ??= newCard(); S.card.on = true; save(); sendTops();
  }, !on, 34);
  text(on ? `You are on it as ${cleanName(S.name)}.` : `Everyone will see the name ${cleanName(S.name) || 'you type'} and your`, 874, on ? 878 : 862, 26, '#b6bfd0', MW - 44 - 874); if (!on) text('best scores. A nickname is a good idea.', 874, 896, 26, '#b6bfd0', MW - 44 - 874);
}
// A controller strapped to a real bat. Stood upright on the floor with its face to the menu, that shows how the two fit together. Off unless you set it up.
let fit = null;
function realPage(text, btn) {
  const on = S.real?.on, xr = renderer.xr.isPresenting; text('Use a real bat', 44, 168, 60, '#fff', 900, 900);
  ['Strap your bat controller firmly to a real bat, or anything shaped like one.', 'Stand the bat upright on the floor, with its face to this menu, and hold it still.', 'Press Start with your other controller. After the countdown it is set.', 'From then on the bat in the game moves exactly with yours.'].forEach((l, i) => { text(`${i + 1}`, 60, 262 + i * 66, 40, '#ffc93c', 40, 900); text(l, 110, 262 + i * 66, 34, '#fff', 1280, 600); });
  text('A real bat is hard and fast. Leave plenty of room all round, keep people away, and do up the wrist strap.', 44, 546, 30, '#ffc93c', 1350, 700);
  text(fit ? fit.t > 0 ? `Hold it still: ${Math.ceil(fit.t)}` : fit.note : fitNote || (!xr ? 'Put your headset on first, then come back to this page.' : on ? 'Your real bat is set up and on.' : 'Not set up yet.'), 44, 650, 48, on || fit ? '#7df0ae' : '#fff', 1350, 800);
  btn(44, 816, 300, 100, 'Back', 0, () => { fit = null; page = 'settings'; }, 0, 38); if (S.real) btn(358, 816, 420, 100, on ? 'Turn it off' : 'Turn it on', 0, () => { S.real = { ...S.real, on: !on }; fitNote = ''; batFresh = false; save(); }, 0, 38); if (xr) btn(S.real ? 792 : 358, 816, S.real ? 604 : 1038, 100, S.real ? 'Set up again' : 'Start', 0, () => { fit = { t: 6, last: new THREE.Vector3(), moved: 0 }; fitNote = ''; }, 1, 50);
}
let fitNote = ''; const realOn = (h = batHand()) => !!S.real?.on && !bowling() && !!h?.src && S.real.side === h.src.handedness;
function fitBat(dt) { // the countdown, and then the measurement
  if (!fit) return; if (page !== 'realbat' || !menuOpen()) { fit = null; return; } const h = batHand(), was = Math.ceil(fit.t); fit.t -= dt; if (h?.src) { h.grip.updateWorldMatrix(true, false); v1.setFromMatrixPosition(h.grip.matrixWorld); fit.moved = Math.max(fit.moved * Math.exp(-dt * 4), v1.distanceTo(fit.last)); fit.last.copy(v1); }
  if (fit.t > 0) { if (Math.ceil(fit.t) !== was) { sfx.click(); drawMenu(); } return; } const stop = n => { fitNote = n; fit = null; drawMenu(); };
  if (!h?.src || !h.grip.visible) return stop(`I cannot see your ${holder()} controller. Try again.`); if (fit.moved > 0.012) { fit.t = 2; drawMenu(); return; }
  const at = new THREE.Vector3(), q = new THREE.Quaternion(); h.grip.matrixWorld.decompose(at, q, v1); if (at.y > 1.25) return stop('Stand the bat on the floor, then try again.'); q.invert();
  const face = new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(menu.position.x - at.x, menu.position.z - at.z)), hold = new THREE.Vector3(at.x, -P.BLADE.yBot * (BATS[batNow()].len || 1), at.z).sub(at).applyQuaternion(q);
  S.real = { on: true, side: h.src.handedness, q: q.clone().multiply(face).toArray(), p: hold.toArray() }; batFresh = false; save(); buzz(0.8, 120); sfx.click(); stop('Done. Your real bat is set up and on.');
}
// The campaign: twelve matches, each opened by winning the one before.
let rung = 0;
function star(g, x, y, r, on) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = on ? '#ffc93c' : 'rgba(255,255,255,.16)'; g.fill(); }
function campaignPage(g, text, btn, plate, wrap) {
  const C = S.campaign; rung = clamp(rung, 0, Math.min(C.open, CAMPAIGN.length) - 1);
  CAMPAIGN.forEach((s, i) => { const x = 44 + (i % 4) * 340, y = 130 + Math.floor(i / 4) * 142, w = 328, h = 130, open = i < C.open, on = i === rung, hot = open && buttons.push({ x, y, w, h, label: `Match ${i + 1}`, fn: () => { rung = i; } }) - 1 === NONE;
    plate(x, y, w, h, on ? '#36425a' : hot ? '#33405a' : open ? '#232c3b' : '#171d29', on ? '#36425a' : hot ? '#33405a' : open ? '#232c3b' : '#171d29'); if (on) { g.strokeStyle = '#ffc93c'; g.lineWidth = 6; g.stroke(); }
    text(String(i + 1), x + 36, y + 42, 42, open ? '#ffc93c' : '#59647a', 50, 900, 'center'); text(GROUNDS[s.ground].name, x + 72, y + 42, 32, open ? '#fff' : '#6b768a', w - 88, 800); if (open) for (let k = 0; k < 3; k++) star(g, x + 40 + k * 40, y + 96, 17, k < (C.stars[i] || 0)); else text(i === C.open ? 'Win the one before' : 'Locked', x + 22, y + 96, 24, '#6b768a', w - 40, 600); if (open) text(`${s.overs} overs`, x + w - 16, y + 96, 25, '#b6bfd0', 120, 600, 'right'); });
  const s = CAMPAIGN[rung], n = Object.values(C.stars).reduce((a, b) => a + b, 0); text(`${GROUNDS[s.ground].name} against ${s.foe}`, 44, 594, 42, '#fff', 1000, 800); text(`${n} of 36 stars`, 1396, 594, 32, '#ffc93c', 300, 800, 'right'); text(s.line, 44, 646, 32, '#b6bfd0', 1350);
  const L = Object.keys(P.LEVELS), lv = L[Math.min(S.level === 'insane' ? 4 : 3, L.indexOf(S.level) + s.up)]; text(`Chase the target in ${s.overs} overs with ${s.wickets} wickets. ${P.LEVELS[lv].name} bowling.`, 44, 694, 30, '#b6bfd0', 1350); text('Stars: win, lose no more than one wicket, win with an over to spare. Your difficulty setting still counts here.', 44, 748, 26, '#8b96aa', 1350);
  btn(44, 816, 440, 100, `Difficulty: ${P.LEVELS[S.level].name}`, 0, () => { S.level = L[(L.indexOf(S.level) + 1) % L.length]; save(); }, 0, 34); btn(498, 816, 898, 100, C.stars[rung] ? 'Play again' : 'Play', 0, () => playStage(rung), 1, 58);
}
// Your own field: point at a fielder, then at where you want them to stand.
const refield = () => { if (state === 'aim') { setField(S.ball); fielders.forEach(f => goHome(f, 7)); } };
function placeName([a, r]) {
  const o = a >= 0, d = Math.abs(((a + 180) % 360 + 360) % 360 - 180), pick = (x, y) => o ? x : y;
  if (r < 18) return d > 145 ? pick('Slip', 'Leg slip') : d > 110 ? pick('Gully', 'Leg gully') : d > 60 ? pick('Silly point', 'Short leg') : pick('Silly mid-off', 'Silly mid-on');
  if (r <= 42) return d < 35 ? pick('Mid-off', 'Mid-on') : d < 72 ? pick('Cover', 'Midwicket') : d < 112 ? pick('Point', 'Square leg') : pick('Short third', 'Short fine leg');
  return d < 10 ? 'Straight long' : d < 38 ? pick('Long-off', 'Long-on') : d < 75 ? pick('Deep cover', 'Deep midwicket') : d < 115 ? pick('Deep point', 'Deep square leg') : pick('Third man', 'Fine leg');
}
function mapOf(g, full = P.FIELD.r) { // the ground from above, the bowler at the top: returns how to draw on it
  const cx = 440, cy = 524, k = 5.35 * 65 / full, X = x => cx + x * k, Y = z => cy + (z - P.FIELD.cz) * k, R1 = full * k; g.fillStyle = '#1f6b34'; g.beginPath(); g.arc(cx, cy, R1, 0, 7); g.fill(); g.fillStyle = '#287d3e'; g.beginPath(); g.arc(cx, cy, R1 * 0.46, 0, 7); g.fill(); g.strokeStyle = '#ffffffc0'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, R1, 0, 7); g.stroke(); g.fillStyle = '#d2b98a'; g.fillRect(cx - 9, Y(-P.PITCH) - 4, 18, P.PITCH * k + 8); return { cx, cy, k, X, Y, R1 };
}
function fieldPage(g, text, btn) {
  const F = ownField(), { cx, cy, k, X, Y, R1 } = mapOf(g, 65), at = ([a, r]) => [X(Math.sin(a * Math.PI / 180) * r), Y(-Math.cos(a * Math.PI / 180) * r)], man = (x, y, c, ink, s) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); g.strokeStyle = '#10151f'; g.lineWidth = 4; g.stroke(); text(s, x, y + 2, 22, ink, 40, 800, 'center'); };
  text('Your field', 44, 60, 56, '#fff', 800, 900); text('Leg side', 44, 160, 28, '#8b96aa', 160, 700); text('Off side', 836, 160, 28, '#8b96aa', 160, 700, 'right'); man(X(0.9), Y(8), '#8b96aa', '#10151f', 'K'); man(X(0), Y(-24), '#8b96aa', '#10151f', 'B');
  F.forEach((q, i) => { const [x, y] = at(q); man(x, y, i === moving ? '#ffc93c' : '#ffffff', '#10151f', String(i + 1)); });
  buttons.push({ x: cx - R1, y: cy - R1, w: R1 * 2, h: R1 * 2, label: 'Map', fn: () => {
    const near = F.map((q, i) => { const [x, y] = at(q); return [Math.hypot(ptr.x - x, ptr.y - y), i]; }).sort((a, b) => a[0] - b[0])[0];
    if (near[0] < 30 || moving < 0) { moving = near[0] < 60 ? near[1] === moving ? -1 : near[1] : -1; return; }
    let x = (ptr.x - cx) / k, z = (ptr.y - cy) / k; const d = Math.hypot(x, z); if (d > 63) { x *= 63 / d; z *= 63 / d; } z += P.FIELD.cz; if (Math.abs(x) < 2 && z > -21.5 && z < 1.5) x = x < 0 ? -2 : 2; const m = Math.hypot(x, z); if (m < 4) { x *= 4 / (m || 1); z *= 4 / (m || 1); }
    F[moving] = [Math.round(Math.atan2(x, -z) * 180 / Math.PI), Math.round(Math.hypot(x, z) * 10) / 10]; moving = -1; S.field = 'own'; save(); refield();
  } });
  const w = 496; text(moving < 0 ? 'Point at a fielder' : `Moving: ${placeName(F[moving])}`, 900, 168, 40, '#ffc93c', w, 800); text(moving < 0 ? 'Then point at where they should stand.' : 'Now point at where they should stand.', 900, 214, 28, '#b6bfd0', w);
  F.forEach((q, i) => text(`${i + 1}  ${placeName(q)}`, 900 + (i % 2) * 250, 274 + Math.floor(i / 2) * 44, 28, i === moving ? '#ffc93c' : '#fff', 240, 600)); text('In a match only five may be out deep, or two in', 900, 510, 25, '#8b96aa', w); text('the powerplay. Any more are brought in.', 900, 542, 25, '#8b96aa', w);
  text('Start again from', 900, 600, 28, '#8b96aa', w, 700); ['attack', 'balanced', 'defend'].forEach((n, i) => btn(900 + i * 167, 626, 160, 80, FIELD_NAMES[n], 0, () => { S.own = FIELDS[n].pace.map(q => [...q]); S.field = 'own'; moving = -1; save(); refield(); }, 0, 26));
  btn(900, 816, w, 100, 'Done', 0, () => { moving = null; }, 1);
}
// Where every ball went, seen from above with the bowler at the top.
const wheel = { on: false, who: -1 }, HIT = { 0: ['No run', '#6b768a'], 1: ['1, 2 and 3', '#ffffff'], 4: ['Fours', '#3ddc91'], 6: ['Sixes', '#b98aff'], W: ['Out', '#ff6b6b'] }, hitKind = s => s[6] ? 'W' : s[2] >= 6 ? 6 : s[2] >= 4 ? 4 : s[2] ? 1 : 0;
function noteShot(r, bt) {
  if (!path || !hitInfo || r.wide || gate) return; const p = plan?.p || path.pts[Math.min(path.pts.length - 1, plan?.i ?? path.pts.length - 1)], l = match.shots ??= []; if (l.length >= 500) l.shift();
  l.push([Math.round(p.x), Math.round(p.z), r.runs || 0, match.bats ? match.bats.indexOf(bt) : 0, Math.round((hitInfo.edge ? 0.1 : hitInfo.quality || 0) * 100), off(), r.wicket ? 1 : 0, hitInfo.timing === undefined ? null : Math.round(hitInfo.timing * 1000)]);
}
function shotMap(g, c, text, btn) {
  const who = [...new Set(c.shots.map(s => s[3]))].sort((a, b) => a - b); if (!who.includes(wheel.who)) wheel.who = -1; const L = c.shots.filter(s => wheel.who < 0 || s[3] === wheel.who), { cx, cy, X, Y, R1 } = mapOf(g), by = Y(-1.2), side = L.at(-1)?.[5] || 1;
  for (const kind of [0, 1, 4, 6, 'W']) for (const s of L.filter(s => hitKind(s) === kind)) { const d = Math.hypot(s[0], s[1]) || 1, over = kind === 6 ? 1.07 : 1, x = X(s[0] * over), y = Y(s[1] * over); g.strokeStyle = g.fillStyle = HIT[kind][1]; g.globalAlpha = kind === 0 ? 0.55 : 0.95; g.lineWidth = kind === 6 ? 7 : kind === 4 ? 5 : 3; g.beginPath(); g.moveTo(cx, by); g.lineTo(x, y); g.stroke(); if (kind === 'W') { g.lineWidth = 7; g.beginPath(); g.moveTo(x - 11, y - 11); g.lineTo(x + 11, y + 11); g.moveTo(x + 11, y - 11); g.lineTo(x - 11, y + 11); g.stroke(); } else if (kind === 6 || d < 8) { g.beginPath(); g.arc(x, y, kind === 6 ? 9 : 5, 0, 7); g.fill(); } g.globalAlpha = 1; }
  // Runs in each eighth of the ground, round the rope.
  const eight = Array(8).fill(0); for (const s of L) eight[Math.floor(((Math.atan2(s[0], -s[1]) / Math.PI * 4) + 8) % 8)] += s[2]; eight.forEach((n, i) => { const a = (i + 0.5) * Math.PI / 4, x = cx + Math.sin(a) * R1 * 0.86, y = cy - Math.cos(a) * R1 * 0.86; g.fillStyle = 'rgba(8,16,48,.82)'; g.beginPath(); g.arc(x, y, 31, 0, 7); g.fill(); text(String(n), x, y + 2, 32, n ? '#fff' : '#8b96aa', 56, 800, 'center'); });
  text(side > 0 ? 'Leg side' : 'Off side', 44, 160, 28, '#8b96aa', 160, 700); text(side > 0 ? 'Off side' : 'Leg side', 836, 160, 28, '#8b96aa', 160, 700, 'right');
  const i = who.indexOf(wheel.who), go = d => () => { const l = [-1, ...who]; wheel.who = l[(l.indexOf(wheel.who) + d + l.length) % l.length]; }; if (who.length > 1) { btn(900, 140, 74, 76, '\u2039', 0, go(-1), 0, 56); btn(1322, 140, 74, 76, '\u203a', 0, go(1), 0, 56); } text(i < 0 ? 'Every batter' : c.bats[wheel.who]?.n || '', 1148, 180, 36, '#fff', 330, 800, 'center');
  [6, 4, 1, 0, 'W'].forEach((kind, j) => { const y = 268 + j * 54, n = L.filter(s => hitKind(s) === kind).length; g.strokeStyle = HIT[kind][1]; g.lineWidth = kind === 6 ? 8 : 5; g.beginPath(); g.moveTo(906, y); g.lineTo(956, y); g.stroke(); text(HIT[kind][0], 976, y, 32, '#b6bfd0', 260, 600); text(String(n), 1390, y, 36, '#fff', 100, 800, 'right'); });
  const sum = f => L.filter(f).reduce((q, s) => q + s[2], 0), good = L.filter(s => s[4] > 82).length, line = (l, v, y) => { text(l, 906, y, 32, '#b6bfd0', 330, 600); text(v, 1390, y, 36, '#ffc93c', 300, 800, 'right'); };
  line('Runs on the off side', String(sum(s => s[0] * s[5] > 0)), 570); line('Runs on the leg side', String(sum(s => s[0] * s[5] <= 0)), 624); line('Off the middle', L.length ? `${Math.round(good / L.length * 100)}%` : '-', 678); line('Balls hit', String(L.length), 732); const tm = L.filter(s => typeof s[7] === 'number'), ok = tm.filter(s => Math.abs(s[7]) < 50).length, early = tm.filter(s => s[7] <= -50).length; if (tm.length) line('Well timed', `${Math.round(ok / tm.length * 100)}%${early * 2 > tm.length - ok ? ', often early' : tm.length - ok ? ', often late' : ''}`, 786);
  btn(900, 816, 496, 100, 'Batting and bowling', 0, () => { wheel.on = false; }, 0, 36);
}
let sureUser = null, sureSave = '', full = null; // full: a new match that is waiting for room
const lines = new Map(); // what to say about each saved match
function aboutSave(d) {
  const key = d.sid + d.at; if (lines.has(key)) return lines.get(key); const G = Game.load(JSON.parse(JSON.stringify(d))), n = G.innings, f = G.f, t = new Date(d.at), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d.at).setHours(0, 0, 0, 0)) / 864e5), clock = t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const out = [`${MODES[d.mode].name}${GROUNDS[d.ground] ? ` at ${GROUNDS[d.ground].name}` : ''}`, !n ? 'About to start' : `${G.name(n.who)} ${n.runs}/${n.wickets} after ${n.overs} ${f.set === 5 ? 'balls' : 'overs'}${n.target ? `, chasing ${n.target}` : ''}. ${P.LEVELS[d.level]?.name || ''}`, days < 1 ? `Today ${clock}` : days === 1 ? `Yesterday ${clock}` : t.toLocaleDateString([], { day: 'numeric', month: 'short' })]; lines.set(key, out); return out;
}
function savesPage(text, btn) {
  text(full ? 'You have five saved matches' : 'Saved matches', 44, 156, 48, '#fff', 900, 900); text(full ? S.saves.length < MAX_SAVES ? 'There is room now.' : 'Delete one, or the oldest will be replaced.' : `Up to ${MAX_SAVES}. They save by themselves after every ball.`, 1396, 158, 28, full ? '#ffc93c' : '#8b96aa', 620, 600, 'right');
  S.saves.forEach((d, i) => {
    const y = 194 + i * 121, [a, b, when] = aboutSave(d), sure = sureSave === d.sid, last = full && i === MAX_SAVES - 1; btn(44, y, 1118, 110, '', 0, () => { full = null; resume(d); }, 0, 40); buttons.at(-1).label = `Continue ${a}`;
    text(a, 74, y + 37, 40, '#fff', 700, 900); text(b, 74, y + 81, 29, '#b6bfd0', 780, 600); text(last ? 'Oldest' : when, 1134, y + 37, 27, last ? '#ffc93c' : '#8b96aa', 260, 700, 'right'); text('Continue \u203a', 1134, y + 81, 29, '#ffc93c', 200, 800, 'right');
    btn(1176, y, 220, 110, sure ? 'Really?' : 'Delete', 0, () => { if (sure) { sureSave = ''; S.saves = S.saves.filter(q => q.sid !== d.sid); save(); if (!S.saves.length && !full) page = 'play'; } else sureSave = d.sid; }, 0, 32);
  });
  btn(44, 816, 400, 100, 'Back', 0, () => { page = 'play'; full = null; sureSave = ''; }, 0, 38); if (full) btn(468, 816, MW - 512, 100, S.saves.length < MAX_SAVES ? 'Start the new match' : 'Start it and lose the oldest', 0, () => { const go = full; full = null; go(); }, 1);
}
function switchUser(id) {
  guestBats(false); save(); leaveNet(); closeHub(); if (!pickUser(id)) return; openSave(); save(); bat.userData.set(S.bat); toGround(S.ground); home(); if (renderer.xr.isPresenting) recentre(false);
}
function usersPage(text, btn) { // everyone who plays on this browser
  text('Who is playing?', 44, 160, 56, '#fff', 900, 900); const list = users();
  list.forEach((u, i) => {
    const y = 212 + i * 94, d = u.on ? S : loadSave(u.id), c = upgradeCareer(d.career), sure = sureUser === u.id; btn(44, y, 560, 84, u.name, u.on, () => { sureUser = null; if (!u.on) switchUser(u.id); page = 'play'; }, 0, 40);
    text(`${d.hand === 'left' ? 'Left-handed' : 'Right-handed'}. ${c ? `${c.club || TIERS[c.tier]}, ${c.runs} career run${c.runs === 1 ? '' : 's'}` : 'No career yet'}`, 632, y + 44, 30, '#b6bfd0', u.on ? 760 : 520);
    if (!u.on) btn(1176, y, 220, 84, sure ? 'Really?' : 'Delete', 0, () => { if (sure) { sureUser = null; dropUser(u.id); } else sureUser = u.id; }, 0, 30);
  });
  if (!canSave) text('This browser is not letting the game save. Is it a private window?', 44, 796, 30, '#ffc93c');
  if (list.length < MAX_USERS) text('Everyone has their own saves, career, settings and best scores.', 44, 236 + list.length * 94, 30, '#8b96aa', 1100);
  btn(44, 816, 400, 100, 'Back', 0, () => { page = 'play'; }, 0, 38); if (list.length < MAX_USERS) btn(468, 816, MW - 512, 100, 'Add a player', 0, () => { draft = ''; page = 'newuser'; }, 1);
}
let draft = '';
function typeName(k) { // '' takes one off
  draft = k === '' ? draft.slice(0, -1) : draft.length >= 16 || (k === ' ' && (!draft || draft.endsWith(' '))) ? draft : draft + (!draft || draft.endsWith(' ') ? k.toUpperCase() : k.toLowerCase());
}
addEventListener('keydown', e => { if (!/^(create|newuser|tname)$/.test(page) || state !== 'menu' || e.target === $('name') || e.ctrlKey || e.metaKey) return; if (/^[a-z '-]$/i.test(e.key)) typeName(e.key); else if (e.key === 'Backspace') typeName(''); else return; e.preventDefault(); drawMenu(); });
function home() { giveBack(); bagTime.stop(); louisTime.stop(); calm(); dusk = 1; sd?.stop(); guestBats(false); result = null; game = match = null; if (!lent) bat.userData.set(S.bat); caption = ''; look = ''; dress(); place(); drawScore(); }
function toMenu() { swapNow(); again = false; mid = ''; timers = []; arrival = null; simNext = declareNext = false; throwing = loose = null; state = 'menu'; hover = -1; ball.visible = false; aimRing.visible = gateMesh.visible = spotMesh.visible = partsMesh.visible = landing.visible = false; timing.clear(); intro = null; meter(0); place(); if (renderer.xr.isPresenting && !settleIn) recentre(false); drawMenu(); }
const MENU_AWAY = 2.65; // how far the menu is from your eyes: near enough to read, far enough to see all of it
function menuHere() { if (!renderer.xr.isPresenting) return; if (catching()) { const e = eyeP.setFromMatrixPosition(camera.matrixWorld), y = catchAt().yaw; menu.position.set(e.x - Math.sin(y) * MENU_AWAY, 1.5, e.z - Math.cos(y) * MENU_AWAY); menu.rotation.y = y; return; } const e = eyeP.setFromMatrixPosition(camera.matrixWorld), b = bowling() || far(); menu.position.set(e.x, 1.5, e.z + (b ? MENU_AWAY : -MENU_AWAY)); menu.rotation.y = b ? Math.PI : 0; } // paused: in front of wherever you are standing now
function place() { // things that depend on which end you are at, and which side is the off side
  const o = off(), b = bowling(); if (b) { menu.position.set(0.6, 1.5, -19.4 + MENU_AWAY); menu.rotation.y = Math.PI; }
  else { menu.position.set(-o * 0.45, 1.5, -1.05 - MENU_AWAY); menu.rotation.y = 0; }
  boards(); popHome.set(0, b ? 3.5 : 3.25, b ? -11 : -12); if (catching()) { const c = catchAt(); popHome.set(c.x - Math.sin(c.yaw) * 11, 3.4, c.z - Math.cos(c.yaw) * 11); } popup.position.copy(popHome); popup.scale.setScalar(1); setField('pace'); if (renderer.xr.isPresenting && rigEnd !== endOf()) recentre();
}
// The scoreboard and the ball tracking stand well out to either side of you, clear of the pitch. A flat screen sees less to the side than a headset, so there they come in to stay in view.
function boards() {
  const o = off(), b = bowling() || far(), c = state !== 'menu' && catching() && catchAt(), see = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), a = renderer.xr.isPresenting ? 0.72 : clamp(see - 0.17, 0.42, 0.72), R = b ? 7.6 : 7, x = Math.sin(a) * R, z = Math.cos(a) * R;
  if (b) { hud.position.set(x, 0.85, z - 19.5); hud.rotation.set(0.1, Math.PI + a, 0); tracker.board.position.set(-x, 0.85, z - 19.5); tracker.board.rotation.set(0.1, Math.PI - a, 0); }
  else if (c) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), w = catching() === 'slips' ? 1 : -1; hud.position.set(c.x + w * x * k - z * s, 0.8, c.z - w * x * s - z * k); hud.rotation.set(-0.15, c.yaw - w * a, 0); }
  else { hud.position.set(-o * x, 0.8, -1 - z); hud.rotation.set(-0.15, o * a, 0); tracker.board.position.set(o * x, 0.8, -1 - z); tracker.board.rotation.set(-0.15, -o * a, 0); }
}
// What the other side has worked out about whoever is batting. With several people on one headset, each has their own page.
let books = {}; const NOT_LEARNT = /nets|pick|targets|zones|round|sixes|daily|slips|high|drill/;
function mind() { if (!game || !match || net || bowling() || catching() || game.dayNo !== undefined || NOT_LEARNT.test(game.mode)) return null; if (game.f.duel || game.f.trio) return books[match.who + (game.seat ?? '')] ??= learn.book(null); return game.book = learn.book(game.book); }
let setMen = null, setTold = '', setFor = null, setStyle = 'balanced'; // the field you bat against only changes at the end of an over, and not for each type of bowler
function setField(kind) {
  const m = match, rate = m && m.balls > 5 ? m.runs / m.balls : 0, tests = game?.f.test || /survival|rearguard|spinweb/.test(game?.mode);
  if (!m || m !== setFor || m.balls === 0 || m.atBreak) { const back = m === setFor && setStyle === 'defend'; setFor = m; setStyle = tests ? (rate > 1.1 ? 'balanced' : 'attack') : rate > (back ? 1.2 : 1.7) ? 'defend' : 'balanced'; setMen = null; }
  const style = bowling() ? S.field : setStyle; let deep = game && !tests && !game.solo ? (game.powerplay ? 2 : 5) : 9;
  const q = mind(), usual = fieldOf(style, bowling() ? kind : 'pace'); if (q) setMen ??= learn.field(q, lvl(), usual, deep); (q ? setMen.F : usual).forEach(([a, r], i) => { if (r > 40 && --deep < 0) r = 29; const t = a * Math.PI / 180; if (yard().r && r > 10) r = 10 + (r - 10) * 0.36; const h = fielders[i].home = { x: off() * Math.sin(t) * r, z: -Math.cos(t) * r }, q = P.radius(h), m = P.FIELD.r - 3; if (q > m) { h.x *= m / q; h.z = P.FIELD.cz + (h.z - P.FIELD.cz) * m / q; } });
  keeper.home = { x: off() * 0.25, z: kind === 'pace' ? 4 + 7 * (bowling() ? 0.75 : P.LEVELS[lvl()].pace) : 1.7 };
}
const bowlX = () => S.round ? -0.78 : 0.6; // which side of the stumps you bowl from
// A few steps further out than their mark, for the ones who walk in with the bowler.
const stepBack = f => { const d = Math.hypot(f.home.x, f.home.z), k = 1 + 2.3 / d; return f.role !== 'field' || yard().r || d < 17 || P.radius(f.home) > P.FIELD.r - 7 ? null : { x: f.home.x * k, z: f.home.z * k }; };
const easy = (d, v) => d / (d / v + 0.55); // room to get going and to slow down, so nobody has to go faster than v in the middle
const goHome = (p, speed = 6) => { const h = p.back || p.home, d = Math.hypot(p.pos.x - h.x, p.pos.z - h.z); if (d > 0.15) p.runTo(h.x, h.z, easy(d, Math.max(Math.min(speed, 2.6 + d * 0.8), Math.min(9, d / 2.2))), 'idle'); else { p.target = p.focus = null; p.setMode('idle'); } };

// ---------- match flow ----------
let T = 0, delivery = null, D = null, path = null, plan = null, hitInfo = null, carry = null, timers = [];
const after = (t, fn) => timers.push({ t, fn });
// A crowd that is not yours: you are at their ground. It goes quiet when you do well.
const awayNow = () => !!game && ((!!game.foe && HOMES[game.foe] === world.ground) || (!!game.career && !!S.career && fixture(S.career, S.level).away)), yours = () => (!bowling() && awayNow() ? 0.4 : 1);
let milestone = { said: true }; const TONS = { 50: 'FIFTY!', 100: 'CENTURY!', 200: 'DOUBLE CENTURY!' };
let simNext = false, declareNext = false;
function newMatch() {
  if (S.mode === 'tour') { page = 'tour'; toMenu(); return; } const o = { player: S.name }, q = S.goal;
  if (S.mode === 'own') Object.assign(o, { goal: q.runs, opt: { balls: q.overs ? q.overs * 6 : Infinity, wickets: q.wickets } }); if (S.mode === 'golden') o.opt = lengthOf(S.goldOvers, true);
  if (!MODES[S.mode].duel) { if (S.team) o.side = S.team; if (S.foe && S.mode !== 'boss') o.foe = S.foe === '*' ? one(NATIONS.filter(n => n !== S.team)) : S.foe; }
  if (MODES[S.mode].duel) { const U = users().sort((a, b) => b.on - a.on).slice(0, S.mode === 'trio' ? 3 : 2); o.ids = U.map(u => u.id); if (U[1]) S.guest = null; if (U[2]) S.guest2 = null; /* they bat the way their own save says */ o.names = U.map(u => u.name); while (o.names.length < (S.mode === 'trio' ? 3 : 2)) { let n = o.names.length + 1; while (o.names.includes(`Player ${n}`)) n++; o.names.push(`Player ${n}`); } } // the people with saves on this headset play first
  if (S.mode === 'boss') { launch(new Game('boss', bossLevel(S.level), 'all', 'both', o), S.ground); return; }
  launch(new Game(S.mode, S.level, S.pace, S.role, o), S.ground);
}
const JUST_US = /tour|versus|team|career|boss|show|sixes/;
function launch(g, ground, sure) { result = null; if (!sure && kept(g) && slot(g) === 'saves' && S.saves.length >= MAX_SAVES) { if (game) home(); full = () => launch(g, ground, true); sureSave = ''; page = 'saves'; toMenu(); return; } giveBack(); g.him = !g.career && !g.drill && !g.look && !g.f.duel && !g.f.trio && !g.names && !JUST_US.test(g.mode) && S.clones ? nameOf(myLook().who) : null; tracker.fresh(); game = g; g.ground = ground; books = {}; setTold = ''; wipeBat(); toCrease(); bat.userData.set(batNow()); if (kept(g)) putBy(g, null); toGround(ground); last = { speed: '', name: '' }; caption = ''; begin(game.start()); }
const playStage = i => { rung = i; const g = stage(i, S.level); launch(g, g.ground); };
sd = showdown({ sport: 'cricket', me: () => users().find(u => u.on).name, swap: id => { switchUser(id); page = 'showdown'; }, save, hand: h => { if (h) { Object.assign(S, h.hand ? h : { hand: h, ctrl: null, twoRef: null }); batFresh = false; save(); } return { hand: S.hand, ctrl: S.ctrl, twoRef: S.twoRef }; }, play: (lv, seed) => { const g = showGame(seed, lv); launch(g, g.ground); }, draw: () => { if (menuOpen() && !paused) drawMenu(); }, open: () => { page = 'showdown'; if (menuOpen()) drawMenu(); }, home: () => { page = 'play'; } });
const playDaily = () => { const g = dailyGame(today()); launch(g, g.ground); };
// The Cricket Cup and the five-match series: one of each can be going at a time.
let compKind = 'cup'; const compMe = () => S.team || S.name || 'You', compSave = k => { const q = S[k], v = S[k === 'cup' ? 'savedCup' : 'savedSeries'], n = q && (k === 'cup' ? COMP.cupNext(q) : COMP.seriesNext(q)); return v && q && v.cid === q.id && n && v.ci === n.i ? v : null; };
const compList = () => { const go = k => () => { compKind = k; compFresh(); page = 'comp'; }, c = S.cup, s = S.series, n = c && COMP.cupNext(c), v = s && COMP.tallyOf(s), T = S.tour;
  return [['Knock-out cup', 'Sixteen sides, and one of them is you. Lose once and you are out.', c ? c.won ? 'You won it!' : n ? `${n.round} next` : 'Knocked out' : S.cupWins ? `Won ${S.cupWins} time${S.cupWins === 1 ? '' : 's'}` : '', go('cup'), (g, x, y) => drawCup(g, x, y, 66, '#ffc93c')], ['Five-match series', 'Five matches in a row against the same side.', s ? `${v[0]}-${v[1]} against ${s.foe}` : '', go('series'), (g, x, y) => { drawShirt(g, kitsFor(S.team, S.foe === '*' ? '' : S.foe, false, KITS).you, x - 72, y - 52, 88); drawShirt(g, kitsFor(S.team, S.foe === '*' ? '' : S.foe, false, KITS).foe, x - 14, y - 30, 88); }],
    ['World cup', 'Three quick matches against other countries, and you are champions.', '', () => { S.mode = 'cup'; save(); dress('cup'); wasPage = 'play'; page = 'setup'; }, (g, x, y) => { g.fillStyle = '#1f6fc9'; g.beginPath(); g.arc(x, y, 62, 0, 7); g.fill(); g.strokeStyle = '#ffffff66'; g.lineWidth = 4; for (const k of [0.35, 0.8]) { g.beginPath(); g.ellipse(x, y, 62 * k, 62, 0, 0, 7); g.stroke(); } for (const k of [-24, 0, 24]) { g.beginPath(); g.moveTo(x - 60, y + k); g.lineTo(x + 60, y + k); g.stroke(); } }], ['Make your own', 'A cup or a league with your own rules, on this headset or online.', T && T.champ === null ? `${T.title} is going` : '', () => { page = 'tour'; }, (g, x, y) => { g.strokeStyle = '#b79bff'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x - 58, y + s * 46 - 16); g.lineTo(x - 14, y + s * 46 - 16); g.lineTo(x - 14, y + s * 46 + 16); g.lineTo(x - 58, y + s * 46 + 16); g.moveTo(x - 14, y + s * 46); g.lineTo(x + 24, y + s * 46); g.lineTo(x + 24, y); } g.lineTo(x + 60, y); g.stroke(); }]]; };
const compFor = () => { const k = compKind, c = S[k] || null; return { kind: k, c, saved: !!compSave(k), me: c ? c.me : compMe(), foe: S.foe === '*' ? 'Any country' : S.foe || 'Any club', wins: S.cupWins || 0, level: S.level, levels: Object.entries(P.LEVELS).map(([k, l]) => [k, l.name]), setLevel: v => { S.level = v; save(); }, ground: id => GROUNDS[id].name, pickTeams: () => { teamSheet.ask(k === 'cup' ? 'you' : 'foe'); wasPage = 'comp'; page = 'teams'; }, back: () => { page = 'play'; group = 'Cups'; }, end: () => { S[k] = null; S[k === 'cup' ? 'savedCup' : 'savedSeries'] = null; save(); },
  start: o => { const w = { ...o, me: compMe(), level: S.level, open: id => isOpen(id, S.campaign) }; S[k] = { ...(k === 'cup' ? COMP.newCup(w) : COMP.newSeries({ ...w, side: S.team, foe: S.foe })), id: newSid(), side: S.team || '' }; S[k === 'cup' ? 'savedCup' : 'savedSeries'] = null; save(); }, play: compPlay }; };
function compPlay() { const k = compKind, q = S[k], v = compSave(k); if (v) { resume(v); return; } const n = k === 'cup' ? COMP.cupNext(q) : COMP.seriesNext(q); if (!n) return; launch(new Game(n.mode, n.level, S.pace, S.role, { player: S.name, foe: n.foe, ...(q.side ? { side: q.side } : {}), comp: k, cid: q.id, ci: n.i, heat: n.heat }), n.ground); }
function careerMatch() {
  const c = S.career, f = fixture(c, S.level); if (c.dropped) { sitOut(c, f.foe, MODES[f.mode].name); save(); home(); page = 'career'; goTab('next'); return; }
  launch(new Game(f.mode, f.level, S.pace, 'bat', { ...matchFor(c, f, careerName(c)), ...(f.vfinal ? { vfinal: true } : {}), ...(f.bye ? { bye: true } : {}) }), f.ground); }
// The nets: twelve balls at one thing, on your old club's ground. And a stroll around that ground whenever you like.
function drill(k) { const c = S.career; if (!c || c.nets < 1) return; const f = fixture(c, S.level); launch(new Game('drill', f.level, 'all', 'bat', { drill: k, got: 0, heat: f.heat, player: careerName(c) }), 'village'); show(E.DRILLS[k].n, E.DRILLS[k].about + (renderer.xr.isPresenting ? ' Pull the trigger to start.' : ''), '#ffc93c', renderer.xr.isPresenting ? 1e9 : 4); }
function lookAround() { launch(new Game('nets', S.level, 'all', 'bat', { player: careerName(S.career), look: true }), 'village'); }
function netted(r) { // what that ball was worth
  const n = E.drilled(game.drill, hitInfo && (!r.wicket || r.how === 'c') ? { quality: hitInfo.quality, carry: path?.carry || 0, runs: r.runs || 0, edge: !!hitInfo.edge } : null), was = E.starsAt(game.drill, game.got || 0); game.got = (game.got || 0) + n; const now = E.starsAt(game.drill, game.got); if (n) sfx.coin?.(); return now > was ? ['', 'One star!', 'Two stars!', 'Three stars!'][now] : n ? `${game.got} so far` : '';
}
const whoseBat = () => { const h = game?.hs, foe = match?.who === 'foe'; if (game?.f.trio) { guestBats(game.over ? 0 : game.seat, game.ids?.[game.seat]); return; } guestBats(!!game && !game.over && (h ? (foe && h[1] !== null ? h[1] : h[0]) > 0 : game.f.duel && foe), h ? undefined : game?.ids?.[1]); }; // hs: which people a tournament match is between
function begin(screen) { match = game.innings; dress(); bossUp(); whoseBat(); drawScore(); keep(); if (screen) { result = screen; toMenu(); } else toGuard(); }
function resume(from = S.saves[0]) { giveBack(); from = JSON.parse(JSON.stringify(from)); wipeBat(); toCrease(); tracker.fresh(); game = Game.load(from); match = game.innings; bat.userData.set(batNow()); bossUp(); whoseBat(); result = null; toGround(game.ground || S.ground); last = { speed: '', name: '' }; caption = ''; if (!match) { begin(game.start()); return; } drawScore(); if (match.done) { endInnings(); return; } toGuard(); }
function keep() { if (game && !net && kept(game)) putBy(game, !game.over && match ? game.save() : null); save(); } // an innings that has just ended is kept too, until the result is in; practice and friend matches leave a saved match alone
// The Bag time button: straight out to the nets with a lend of the bag bat, and on he comes. Your own bat comes back afterwards.
let lent = false, showing = 0; const giveBack = () => { showing++; if (lent) { lent = false; bat.userData.set(batNow()); } };
// In a career you bat with what is in your career's kit bag, and your training counts.
function batNow() { return inCareer() ? S.career.bat : S.bat; }
const myGear = kind => gear(S.career, { faced: match?.striker?.me ? match.striker.b : 99, left: match ? match.maxBalls - match.balls : 999, kind });
function showOff(who = 'bag') {
  if (who === 'louis') { launch(new Game('nets', S.level, 'all', 'bat', { player: S.name }), S.ground); timers = []; state = 'done'; intro = null; const mine = ++showing, go = () => { if (mine !== showing || !game) return; if (!louisTime.man) { after(0.5, go); return; } romp = LOUIS; letOn(); state = 'guard'; toGuard(); if (state === 'guard') show('Here he comes', 'Pull the trigger any time to bat on', '#ffc93c', 5); }; show('Here he comes', '', '#ffc93c', 1e9); louisTime.ready(); after(1.2, go); return; }
  launch(new Game('nets', S.level, 'all', 'bat', { player: S.name }), S.ground); timers = []; state = 'done'; intro = null; lent = !STORE; if (lent) bat.userData.set('saturday'); const mine = showing, here = () => mine === showing && game; show('Here he comes', STORE ? 'He has lost his kit bag' : 'Hold the bat out flat in front of you', '#ffc93c', 1e9); bagTime.ready();
  const on = () => { if (!here()) return; if (!bagTime.man) { after(0.5, on); return; } romp = 200; letOn(); state = 'guard'; toGuard(); if (state === 'guard') show('Here he comes', `${STORE ? '' : 'Hold the bat out flat. '}Pull the trigger any time to bat on`, '#ffc93c', 5); }; after(1.6, on);
}
// Rico time, bag time and Louis time never hold the game up. The next ball comes as usual: they keep out of its way while it is live and come in close again between balls.
const LOUIS = 1; let bagWord = 0, inRow = 0, rowOf = null, hadLouis = null; // boundaries in a row, whose innings it is, and the innings he has already been on in
function letOn() { if (!romp) return; if (romp === LOUIS) { romp = 0; if (!louisTime.go({ x: S.sx || 0, z: S.sz || 0 }, yard().r || 60)) return; popup.visible = false; sfx.cheer(0.9, 5); world.excite.value = 1; tell(['louis.time'], { rank: 3, after: true, gap: 0.3 }); tell(['x.louis'], { rank: 1, gap: 0.6, after: true }); return; } louisTime.stop(); if (romp === 200) { romp = 0; if (!bagTime.go({ x: S.sx || 0, z: S.sz || 0 }, yard().r || 60)) return; dogs.stop(); popup.visible = false; sfx.cheer(1, 5); world.excite.value = 1; bagWord = bagTime.line ? 10 : 7.2; return; } const n = RUNS[romp], what = dogs.go(n); romp = 0; if (!what) return; popup.visible = false; sfx.cheer(0.9, 5); world.excite.value = 1; tell([`dog.${n.length}`], { rank: 3, after: true, gap: 0.3 }); tell(['x.dog'], { rank: 1, gap: 0.5, after: true }); }
// Rain or bad light: overs are lost and the target changes. The covers go on and come off again. The trigger skips it.
function stopPlay(why) {
  const lost = game.rain(); if (!lost) return false; const wet = why === 'rain', small = !!yard().r, side = -off() || 1, me = holdUp = {}, still = fn => () => { if (holdUp === me) fn(); }; state = 'done'; drawScore(); world.excite.value = 0.05; romp = 0;
  if (!wet) { dusk = 0.86; dress(); after(1.2, still(() => { dusk = 0.72; dress(); })); } else heavy(true);
  show(wet ? 'Rain stops play' : 'Bad light', renderer.xr.isPresenting ? 'Trigger to skip' : 'Click to skip', '#8fd0ff', 3); tell([wet ? 'rain' : 'light'], { rank: 2 });
  if (wet && !small) covers.go(side, 60); const men = fielders.filter(f => !f.hidden && f !== keeper); men.forEach((f, i) => { const a = Math.atan2(f.pos.x, f.pos.z + 10), away = wet ? Math.min(52, P.radius(f.pos) + 16) : 0; if (wet) f.runTo(Math.sin(a) * away, -10 + Math.cos(a) * away, 4 + i % 3 * 0.4, 'idle'); else if (P.radius(f.pos) < 40) f.runTo(1.6 * Math.sin(i * 1.05) + side * -5, -14 + 1.6 * Math.cos(i * 1.05), 3.6, 'idle'); }); // off they go, or into a huddle while the umpires look at the light
  after(3.4, still(() => show(lost.replace(/\. New.*/, ''), game.innings.target !== null ? `New target ${game.innings.target}` : 'A shorter match now', '#ffc93c', 3)));
  after(wet ? 6.4 : 5.6, still(() => { covers.off(); heavy(false); if (wet && !small) tell(['covers.off'], { rank: 2 }); after(wet && !small ? 2.6 : 0.4, still(playAgain)); })); return true;
}
function playAgain() { if (!holdUp) return; holdUp = null; heavy(false); if (covers.on) covers.off(); popup.visible = false; timers = []; if (match.done) endInnings(); else { keep(); nextBall(); } }
const near2 = p => fielders.filter(f => !f.hidden && f.role === 'field' && f !== carry).sort((a, b) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(b.pos.x - p.x, b.pos.z - p.z)).slice(0, 2); // the two who could catch him
function skipWait() { if (!holdUp) return false; covers.stop(); playAgain(); return true; }
// The best you have done with a bat or a ball in any kind of game, for the achievements.
function feats(r, bw, bt, wicket) { if (teach.on) { if (bw) teach.did('bowl'); else { teach.did('face'); if (hitInfo) teach.did('bat'); if (r.runs >= 4) teach.did('fence'); } } if (/nets|pick|round|zones/.test(game.mode) && !bw || /nets/.test(game.mode)) return; const F = S.feat ??= {}, top = (k, v) => { if (v > (F[k] || 0)) F[k] = v; }; F.balls = (F.balls || 0) + 1; if (bw) { top('hat', match.hat || 0); if (game.mode !== 'zones') top('wk', match.wickets || 0); return; } if (r.runs === 6) F.six = (F.six || 0) + 1; top('hs', bt?.r || 0); top('row', inRow); }
function afterBall() {
  if (net) { netAfterBall(); return; }
  if (showReplay()) return;
  if (declareNext && !match.done) game.declare(); declareNext = false;
  if (match.done && match.who === 'you' && !milestone.said && milestone.at) { milestone.said = true; party.mark(milestone.at, showing4()); } // you got there with the last hit of the match
  if (!match.done && match.who === 'you' && !milestone.said) { // fifties and hundreds
    const m = milestone; m.said = true; if (m.at) { const ton = m.at >= 100; party.mark(m.at, showing4()); buzz(ton ? 0.7 : 0.4, ton ? 260 : 120, true); toast = { n: m.at, who: m.n, b: m.b }; world.call.value = 0; drawScore(); sfx.cheer(ton ? 1 : yours(), ton ? 9 : 3); world.excite.value = ton ? 1 : yours(); if (ton) { sfx.team(); fireworks(); after(2.5, () => { sfx.cheer(1, 6); fireworks(); }); } act.milestone(m.at); if (!match.done) letOn(); show(TONS[m.at] || `${m.at} up!`, `${m.n}, from ${m.b} balls`, ton ? '#ffc93c' : '#fff', ton ? 4.6 : 2.8); tell([m.at === 50 ? 'fifty' : m.at === 100 ? 'hundred' : m.at === 200 ? 'double' : 'more'], { rank: 3 }); tell(['x.fifty'], { gap: 0.4, after: true }); after(ton ? 5.4 : 3.4, afterBall); return; }
  }
  if (game.career && !match.done && match.who === 'you') { const me = myMatch(game), i = (game.goals || []).findIndex((q, i) => !(game.told ??= []).includes(i) && q.k !== 'rate' && goalDone(q, me) >= q.n); if (i >= 0) { game.told.push(i); sfx.cheer(0.5, 1); show('Goal done', `${goalText(game.goals[i])[0].toUpperCase()}${goalText(game.goals[i]).slice(1)}. ${game.goals[i].coins} coins`, '#7df0ae', 1.8); after(1.7, afterBall); return; } }
  if (romp) { letOn(); if (match.done) { after(6, afterBall); return; } } // the next ball is bowled as usual while they are out there
  if (match.done || (match.atBreak && game.foeDeclares())) { endInnings(); return; }
  if (match.atBreak && S.weather !== 'sun' && Math.random() < (S.weather === 'rain' ? 0.3 : game.f.day ? 0.1 : 0) && stopPlay(S.weather === 'rain' ? 'rain' : 'light')) return;
  const j = simNext ? 1 : game.jump(); simNext = false; if (j) simulateOver(j); else { keep(); nextBall(); }
}
function simulateOver(j = 1) {
  timers = []; state = 'done'; const s = game.skip(j); drawScore();
  show(`Skipped ${s.overs === 1 ? '1 over' : `${s.overs} overs`}`, `The computer played it: ${s.runs} run${s.runs === 1 ? '' : 's'}, ${s.wickets} out. ${bowling() ? 'They' : 'You'} are ${match.runs}/${match.wickets}`, '#8fd0ff', 3);
  after(2.6, () => { if (match.done) endInnings(); else { keep(); nextBall(); } });
}
function endInnings() { swapNow(); again = false; dusk = 1;
  if (game.mode === 'show') { timers = []; const r = game.next(); sd.done(r.score); popup.visible = false; page = 'showdown'; state = 'menu'; home(); toMenu(); return; }
  timers = []; const n = match, key = bestKey(game.mode, game.level); result = game.next();
  if (result.score !== undefined && !/nets|drill|team|campaign|daily|own/.test(game.mode) && result.score > (S.bests[key] || 0)) { S.bests[key] = result.score; result.sub += ' New best!'; }
  if (result.score !== undefined && WB[game.mode]) { const k = `c-${game.mode}-${game.level}`; if (result.score > (S.tops[k] || 0)) { S.tops[k] = result.score; save(); sendTops(); } } else if (game.mode === 'daily') setTimeout(sendTops);
  if (game.mode === 'daily') { const first = S.daily?.day !== game.dayNo; S.daily = dailyDone(S.daily, game.dayNo, result.score); save(); result.lines = first ? [`Your code: ${dailyCode(game.dayNo, result.score)}`, 'Give the code to a friend. They type it in on their Daily 12 page.', `${S.daily.streak} day${S.daily.streak === 1 ? '' : 's'} in a row. Come back tomorrow for 12 new balls.`] : [`That one was for fun. Your score today is ${S.daily.score}.`, `Your code: ${dailyCode(S.daily.day, S.daily.score)}`]; }
  if (bossOn() && result.end) { S.boss ??= [0, 0]; S.boss[result.win ? 0 : 1]++; save(); if (result.win) { fireworks(); result.lines.push(`Beaten him ${S.boss[0]} time${S.boss[0] === 1 ? '' : 's'}.`); } else result.lines.push('He is having a puff about it. Go again?'); }
  if (game.mode === 'campaign') { stageResult(S.campaign, game, result); save(); }
  if (game.drill) { const q = E.session(S.career, game.drill, game.got || 0); result.title = ['No stars this time', 'One star', 'Two stars!', 'Three stars!'][q.s]; result.stars = q.s; result.win = q.s === 3; result.sub = `${game.got || 0} ${E.DRILLS[game.drill].unit[+(game.got !== 1)]}`; result.lines = drillDone(q, S.career, { SKILLS, TOP, stars: starsOf }); if (q.up) sfx.coin(); save(); }
  if (game.over && game.career) { S.career.sheet = game.card.filter(q => q.bats).map(({ shots, ...q }) => ({ ...q, n: q.n || teamName(q.who) })); /* kept for a look later */ result.lines = careerResult(S.career, game); result.career = true; save(); }
  if (game.over && game.comp) { const q = S[game.comp]; if (q?.id === game.cid) { result.lines = [...(result.lines || []), ...(game.comp === 'cup' ? COMP.cupDone : COMP.seriesDone)(q, game)]; if (game.comp === 'cup' && q.won) { S.cupWins = (S.cupWins || 0) + 1; result.title = 'You won the cup!'; result.win = true; } save(); } }
  if (game.over && game.tour !== undefined) tourDone(); if (result.win) { fireworks(); sfx.cheer(1, 4); world.excite.value = 1; act.won(); } if (result.end) tell([/champion/i.test(result.title) ? 'champ' : /tie|drawn/i.test(result.title) ? 'tie' : result.win ? 'win' : result.win === false || /lost|beaten|got home/i.test(result.title) ? 'lose' : 'innings'], { rank: 3, after: true, gap: 0.3 }); else if (!result.restart) tell([n.wickets >= 10 ? 'allout' : 'innings', game.innings?.target ? 'chase' : ''], { rank: 2, after: true, gap: 0.3 });
  match = game.over || result.restart ? n : game.innings; if (result.restart) guestBats(false); else whoseBat(); if (result.restart) { game.innings = null; putBy(game, game.save()); save(); } else keep(); popup.visible = false; aimRing.visible = false; toMenu();
  if (result.end && game && !game.solo) { card = 0; drawMenu(); } // a match is over: the scorecard comes up first
}
// Career: the others play while you wait at the far end or in the pavilion.
let arrival = null;
function playOn() { const who = match?.partner, was = who && [who.r, who.b], s = game.wait(); if (!s) return null; drawScore(); keep(); if (who && !s.wickets && s.balls <= 6) s.mate = `${who.n}: ${who.r - was[0]} from ${who.b - was[1]}`; return s; }
function waited(s) {
  const at = `${match.runs}/${match.wickets}`, end = match.done; state = 'done'; T = 0; timers = [];
  const big = end ? (match.won ? 'We got there!' : 'Innings over') : match.striker.b ? 'You are on strike' : 'You are in!';
  show(big, end ? `${at} from ${match.overs}` : s.mate ? `Your partner ${s.mate}. ${at}` : s.wickets ? `${s.wickets === 1 ? 'Your partner got' : 'Others got'} out. ${at} after ${match.overs}` : `${at} after ${match.overs}`, '#8fd0ff', end ? 3 : s.balls > 6 ? 2.4 : 1.5);
  after(end ? 2.8 : s.balls > 6 ? 2.2 : 1.3, () => { if (match.done) endInnings(); else { keep(); nextBall(); } });
}
function toGuard() {
  swapNow(); again = false;
  if (match.done) { endInnings(); return; }
  bossUp();
  if (game.part) { const s = playOn(); if (match.done) { if (s) arrival = { ...s, end: true }; endInnings(); return; } if (s) arrival = s; }
  if (state === 'done' && !net && match.atBreak) { timers = []; afterBall(); return; } // the over was finished: carry on from there
  timers = []; dress(); place(); welcome(); if (intro) drawScore(); world.setWear(game.wear); world.stumps.forEach(s => s.reset());
  if (!renderer.xr.isPresenting) { nextBall(); return; }
  state = 'guard'; guardT = 0; if (rigEnd !== endOf() || !match.balls) recentre(); // only for your first ball, or at the other end: between balls you stay where you are standing
  if (catching()) show('Hands ready', 'Use both hands. Pull a trigger to start.', '#ffc93c', 1e9);
  else if (bowling()) show('Your bowling', 'Face the batter with room to swing your arm. Pull the trigger.', '#ffc93c', 1e9);
  else if (realOn()) show('Take guard', `${S.hand === 'left' ? 'Left-handed: right' : 'Right-handed: left'} shoulder to the bowler. It starts by itself in a few seconds.`, '#ffc93c', 1e9);
  else show(game.f.duel || game.many ? `${game.name(match.who)}: take guard` : 'Take guard', `${S.hand === 'left' ? 'Left-handed: right' : 'Right-handed: left'} shoulder to the bowler. Pull the trigger on the hand holding the bat.`, '#ffc93c', 1e9);
}
// Who is bowling at you: the bowler's own style, unless a challenge or the match options say otherwise.
function facing(m = match) {
  if (game.mode === 'sixes') return { kind: 'pace', st: null }; if (game.mode === 'pick') return { kind: P.STYLES[S.pick.by].kind, st: S.pick.by }; const q = m?.bowler, want = game.f.face || (S.bowling === 'mix' || inCareer() || game.types || net ? null : S.bowling);
  if (P.STYLES[want]) return { kind: P.STYLES[want].kind, st: want }; return want ? { kind: want, st: q?.k === want ? q.st : null } : { kind: q?.k || 'mix', st: q?.st };
}
let guardT = 0; // how long you have been taking guard: with a real bat in your hands there is no trigger to pull
let roundNow = false; // is he coming round the wicket this over?
let met = ''; // the last bowler you were introduced to
const sameForAll = fn => game?.dayNo !== undefined ? seeded(game.dayNo * 64 + match.balls, fn) : fn();
function nextBall() { if (swapNow() && !net) { state = 'guard'; toGuard(); return; } sameForAll(newBall); }
function newBall() {
  if (game.part && !match.done) { const s = playOn() || arrival; arrival = null; if (s) { newBat = false; ball.visible = false; aimRing.visible = false; waited(s); return; } }
  R = null; missed = null; dress(); if (team()) { stand(); net.owner = !watching(); }
  if (net && !(team() && net.owner)) { bowler.mirror(false); umpire.home.x = S.round && bowling() ? 0.9 : -0.9; netBall(); return; }
  if (bowling()) { bowler.mirror(false); umpire.home.x = S.round ? 0.9 : -0.9; bowlReady(); return; }
  fielders.forEach(f => { f.back = null; }); if (catching()) { catchReady(); return; } bowler.show(true); timers = []; path = plan = hitInfo = carry = null; ball.visible = false; mark.visible = false; trail.cut(); swing.t = 9;
  world.stumps.forEach(s => s.reset()); world.excite.value = 0.05;
  D = game.mode === 'pick' ? P.pickedDelivery(S.pick, lvl(), off()) : null; if (!D) { const q = mind(), make = any => P.chooseDelivery(facing().kind, lvl(), off(), game.mode === 'sixes', any ? null : facing().st, any ? null : setUp(facing().kind, facing().st)); D = q ? learn.choose(q, lvl(), off(), make) : make(); D.by = facing().st; lately = [D.name, lately[0]]; } lightParts();
  if (match.balls === 0 || match.atBreak || (lvl() === 'insane' && Math.random() < 0.3)) roundNow = !/sixes|pick/.test(game.mode) && Math.random() < 0.3; D.round = roundNow;
  bowler.mirror(D.left); umpire.home.x = -Math.sign(action(D).x) * 0.9; // the umpire keeps out of the way of the run-up
  if (game.mode === 'express') D.speed *= 1.45 + match.balls * 0.02; if (game.mode === 'spinweb') { D.turn *= 2.4; D.speed *= 1.14; } if (game.mode === 'rearguard') D.speed *= 1.06 + match.balls * 0.003;
  if (!inCareer() && game.heat) { D.speed *= 1 + game.heat; D.turn *= 1 + game.heat * 2.5; D.swing *= 1 + game.heat * 2.5; } if (inCareer()) { const q = myGear(D.kind), h = game.heat || 0; D.speed *= q.speed * (1 + h) * edge(S.career, match.bowler?.n); D.turn *= q.turn * (1 + h * 2.5); D.swing *= 1 + h * 2.5; } // the bowling gets better in every league
  if (game.drill === 'eye') D.speed *= 0.9 + match.balls * 0.045; // every one a bit quicker
  if (game.mode === 'survival') D.speed *= 1.04 + Math.min(0.55, match.balls * 0.012);
  D.wide = (!game.solo || game.f.chase) && Math.random() < 0.03; if (D.wide) Object.assign(D, { line: off() * 1.2, swing: 0, turn: 0 });
  condition(D);
  if (game.powerplay || match.atBreak || match.balls === 0) world.setWear(game.wear); setField(D.kind); setGate();
  const st = action(D), b0 = bowler.bowlPos(-st.time, st); bowler.home = b0; goHome(bowler, 8); act.between();
  names(); for (const f of [...fielders, umpire]) if (f !== bowler) { f.back = stepBack(f); goHome(f, f.role === 'field' ? 8 : f === umpire ? 3 : 4); }
  state = 'ready'; T = 0; taps = 0; drawScore();
  let shift = ''; { const m = mind() && setMen, i = m ? m.moved.find(i => !setTold.includes(`${m.F[i]}`)) : undefined; if (i !== undefined) { shift = placeName(m.F[i]).toLowerCase(); setTold = m.moved.map(j => `${m.F[j]}`).join(' '); } }
  const q = match.bowler, own = P.STYLES[facing().st], newOne = q && own && !met.startsWith(q.n + own.name); callBetween(newBat ? 'newbat' : shift && box.has('field') ? 'field' : newOne && match.balls && odds(0.6) ? own.kind === 'spin' ? 'bowl.spin' : own.speed > 1.05 ? 'bowl.quick' : 'bowl.pace' : ''); if (newBat) { newBat = false; show(`${match.striker.n} is in`, `You are the next batter. ${match.runs}/${match.wickets}`, '#fff', 2.2); }
  else if (game.part && match.partner && game.pals?.[match.partner.n] && game.with !== match.partner.n) { const n = game.with = match.partner.n; show(`${n} is batting with you`, E.patter(S.career, n, game.pals[n]), '#8fd0ff', 2.4); }
  else if (q && own && met !== q.n + own.name + roundNow) { const same = met.startsWith(q.n + own.name); met = q.n + own.name + roundNow; show(q.n, q.n === VINCE && !same && game.vfinal ? 'This is it. Do not let him get you' : q.n === VINCE && !same && game.bye ? 'He came all this way to bowl to you once more' : q.n === VINCE && !same && game.career ? S.career.rival.outs ? `He has got you out ${S.career.rival.outs} time${S.career.rival.outs === 1 ? '' : 's'}` : 'Fast bowler for hire. He is here for you' : !same && game.career && remembers(S.career, q.n) ? remembers(S.career, q.n) : same ? `Now ${roundNow ? 'round' : 'over'} the wicket` : `${own.name}${roundNow ? ', round the wicket' : shift ? '' : ' from the far end'}${shift ? `. They move a man to ${shift}` : ''}`, '#fff', shift ? 2.6 : 1.7); }
}
// A worn pitch turns more and sometimes keeps low; cloud helps the ball swing.
function condition(d) { const w = game.wear; d.turn *= 1 + w * 1.1; if (Math.random() < w * 0.1) { d.keep *= 0.84; d.low = true; } d.swing *= S.weather === 'sun' || game.dayNo !== undefined ? 1 : 1.5;
  const p = P.PITCHES[game.ground] || {}; d.turn = d.kind === 'spin' ? clamp(d.turn * (p.turn || 1), ...(game.mode === 'spinweb' ? [-7.4, 7.4] : [-5.2, 5.2])) : d.turn; d.swing *= p.swing || 1; d.keep *= p.keep || 1; const most = 11.5 * (bowling() ? 1 : P.LEVELS[lvl()].pace * P.LEVELS[lvl()].bend); d.swing = clamp(d.swing, -most, most); d.lift = (d.lift || 1) * (p.lift || 1) * (p.bumps ? 1 + rnd(-p.bumps, p.bumps) : rnd(0.98, 1.02)); }
function startRunup() { sameForAll(runIn); }
function runIn() {
  if (team() && net.told < ballNo()) { if (T > 3 && !popup.visible) show(`Waiting for ${mateIn()}`, '', '#ffc93c', 2); return; }
  if (world.stumps[0].down) world.stumps[0].reset(); // put back up if you knocked them over between balls
  const st = action(D); Object.assign(bowler.pos, bowler.home);
  // Pose the bowler at the release point once, to find exactly where the ball will leave the hand.
  bowler.bowl(0, st); bowler.update(0, 0, null); bowler.settle(); bowler.mixer.update(0); D.release = bowler.hand();
  let sol = P.solveDelivery(D.release, D);
  if (game.dayNo !== undefined) { if (Math.random() < P.LEVELS[lvl()].spare && Math.abs(D.line) < 0.12) { D.line += off() * 0.18; sol = P.solveDelivery(D.release, D); } } // the same shift for everyone
  else if (!D.picked && Math.random() < P.LEVELS[lvl()].spare) for (let i = 0; i < 5 && P.onStumps(D.release, D, sol.vel); i++) { D.line += off() * 0.09; sol = P.solveDelivery(D.release, D); }
  D.vel = sol.vel; D.arrive = sol.arrive;
  T = -st.time; state = 'runup'; if (tense()) act.build(st.time); sendBall(1); if (intro) { intro = null; drawScore(); }
  bowler.bowl(T, st); // back to his mark at once, or he is seen at the crease for a moment
  fielders.forEach(f => { if (f.role !== 'field') return; if (f.back) { f.back = null; const d = Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z); f.runTo(f.home.x, f.home.z, Math.max(0.6, d / Math.max(0.8, st.time - 0.45)), 'ready'); } else f.setMode('ready'); }); keeper.setMode('squat'); stance = { x: S.sx, z: S.sz };
  popup.visible = false; if (caption) { caption = ''; drawScore(); } // or "Out!" stays up through the next man's first ball
}
function release(late) { fielders.forEach((f, i) => { if (f.role === 'field' && !f.hidden) f.hop = 0.3 + i % 4 * 0.03; });
  delivery = P.newDelivery(D.release, D.vel, D); state = 'ball'; ball.visible = true; ball.position.copy(D.release); ball.rotation.set(0, 0, 0);
  last = { speed: `${Math.round(D.speed * 3.6)} km/h`, name: D.name }; quickest = false; if (bowling() && !net && D.kind === 'pace') { quickest = !!S.fastest && D.speed > S.fastest + 0.25; S.fastest = Math.max(S.fastest || 0, D.speed); } T = 0; tracker.begin(D.release); if (!net) { if (!replay.rolling) replay.begin(); replay.mark('release', D.release); }
  if (late > 0) stepBall(late);
}
const missPrev = new THREE.Vector3();
function stepBall(dt, batFirst) {
  const n = Math.max(1, Math.ceil(dt * 300)), h = dt / n;
  for (let i = 0; i < n; i++) {
    const a = { ...delivery.p };
    const hop = P.stepDelivery(delivery, h); tracker.add(delivery.p, hop); if (hop) { landed(delivery.p); sfx.bounce(); squad.turf(delivery.p.x, delivery.p.z, 6, 0, 1.5, true); if (!mark.visible) { mark.visible = true; mark.position.x = delivery.p.x; mark.position.z = delivery.p.z; } }
    if (P.hitsStumps(a, delivery.p) && !(net && !net.owner)) { if (batFirst?.()) return; tracked(); bowled('Bowled!'); return; }
    if (shotPlan && delivery.p.z >= shotPlan.z) { strikerHit(); return; }
  }
}
// Ball tracking, if it is switched on: at the bat, the stumps, or once the ball is through.
function tracked(stop) { if (S.track) tracker.close(delivery, off(), last.speed, last.name, stop); }
// Target hitting: one glowing gate on the field per ball.
const gateMesh = new THREE.Group(); gateMesh.visible = false; scene.add(gateMesh);
{ const m = new THREE.MeshBasicMaterial({ color: 0x5dffa0, transparent: true, opacity: 0.85 }), W = 9; for (const x of [-W / 2, W / 2]) gateMesh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5, 10).translate(x, 2.5, 0), m)); gateMesh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, W, 10).rotateZ(Math.PI / 2).translate(0, 5, 0), m), new THREE.Mesh(new THREE.PlaneGeometry(W, 5).translate(0, 2.5, 0), new THREE.MeshBasicMaterial({ color: 0x5dffa0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }))); }
function setGate() {
  gateMesh.visible = game.mode === 'targets'; gate = null; if (!gateMesh.visible) return;
  const a = rnd(-85, 85) * Math.PI / 180, R = yard().r ? 18 : 28; gate = { a, R }; gateMesh.position.set(off() * Math.sin(a) * R, 0, -Math.cos(a) * R); gateMesh.rotation.y = -off() * a; gate.w = Math.max(0.42, 0.8 - 0.07 * match.runs / 10); gateMesh.scale.x = gate.w;
  fielders.forEach((f, i) => { if (f.role === 'field') { const b = (i * 40 + 20) * Math.PI / 180; f.home = { x: Math.sin(b) * (P.FIELD.r - 2), z: P.FIELD.cz + Math.cos(b) * (P.FIELD.r - 2) }; } });
}
function throughGate(pts) {
  const c = Math.cos(gate.a), s = off() * Math.sin(gate.a);
  for (let i = 1; i < pts.length; i++) { const d = p => p.x * s - p.z * c - gate.R; if (d(pts[i - 1]) < 0 && d(pts[i]) >= 0) { const side = pts[i].x * c + pts[i].z * s; return Math.abs(side) < 4.5 * gate.w && pts[i].y < 5 ? i : 0; } }
  return 0;
}
// Bowling at a spot: a glowing box on the pitch, worth more in the middle.
const spotMesh = new THREE.Group(); spotMesh.visible = false; scene.add(spotMesh); let spot = null;
{ const box = (w, l, c, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); m.renderOrder = 3; spotMesh.add(m); return m; }; box(0.9, 2.2, 0x2dff8a, 0.72).position.y = 0.022; box(0.42, 1, 0xffc400, 0.95).position.y = 0.024; }
const SPOTS = [['Yorker', 0.04, -1.9], ['Full, off stump', 0.16, -3.6], ['Good length', 0.12, -6], ['Good length, wide', 0.42, -6.2], ['Bouncer', 0.06, -9.4], ['Leg stump', -0.2, -4.4]];
function setSpot() {
  spotMesh.visible = game.mode === 'zones'; if (!spotMesh.visible) return; let q = spot?.q; while (q === spot?.q) q = one(SPOTS); spot = { q, pts: 0 }; spotMesh.position.set(q[1], 0, q[2]); if (match.balls) show(q[0], '', '#7df0ae', 1.4);
}
function landed(p) { if (game.mode !== 'zones' || !spot || spot.done) return; spot.done = true; const x = Math.abs(p.x - spot.q[1]), z = Math.abs(p.z - spot.q[2]); spot.pts = x < 0.24 && z < 0.54 ? 10 : x < 0.48 && z < 1.14 ? 5 : 0; if (spot.pts) { match.hits = (match.hits || 0) + 1; sfx.cheer(spot.pts / 14, 1); } }
function scoreSpot(stumps) { const n = spot.pts + (stumps ? 5 : 0); finish({ runs: n }, n ? `${n} points` : 'Missed the box', stumps ? spot.pts ? 'In the box, and into the stumps!' : 'Outside the box, but it hit the stumps' : spot.pts === 10 ? 'Right in the middle of the box' : spot.pts ? 'In the box' : `${last.speed} ${last.name.toLowerCase()}`, n ? '#7df0ae' : '#fff', 2); }
let missed = null, newBat = false;
// How far a ball that beat the bat missed the stumps by, when it was close enough to show again.
function nearMiss() { const m = delivery && Math.abs(D.arrive.x + (delivery.p.x - D.arrive.x) * 0.15) - P.STUMP_HALF_W; if (m === null || m > 0.22 || D.arrive.y > 1.1) return null; return Math.max(0.01, m); }
function bowled(text) {
  if (net && !net.owner) return;
  replay.mark('down'); world.stumps[0].smash(delivery && !path ? delivery.v : { z: 6 }); sfx.stumps(); state = 'done';
  if (delivery) { delivery.v.z *= 0.25; delivery.v.x += rnd(-1, 1); } if (game.mode === 'zones') { scoreSpot(true); return; }
  finish({ wicket: true, how: 'b' }, text, `${last.speed} ${last.name.toLowerCase()}`);
}
// Your own bat on the stumps always knocks them over. From the bowler's run-up until the ball is dead, it is out as well.
const tipA = new THREE.Vector3(), tipB = new THREE.Vector3();
function hitWicket() {
  const live = ['runup', 'ball', 'play', 'field'].includes(state);
  if (!renderer.xr.isPresenting || bowling() || !bat.visible || !batFresh || (net && !net.owner) || !(live || state === 'ready' || state === 'done') || world.stumps[0].down || vel.length() + spin.length() * 0.5 < 0.3) return;
  const K = BATS[batNow()], bot = P.BLADE.yBot - (K.len - 1) * 0.575;
  for (let i = 0; i <= 8; i++) for (const x of [-P.BLADE.x * K.w, 0, P.BLADE.x * K.w]) {
    const y = P.BLADE.yTop + (bot - P.BLADE.yTop) * i / 8; tipA.set(x, y, 0).applyQuaternion(prev.q).add(prev.p); tipB.set(x, y, 0).applyQuaternion(pose.q).add(pose.p);
    for (let k = 0; k <= 10; k++) {
      v1.lerpVectors(tipA, tipB, k / 10); if (Math.abs(v1.z) > 0.05 || Math.abs(v1.x) > P.STUMP_HALF_W + 0.02 || v1.y > P.STUMP_H + 0.02) continue;
      const way = Math.sign(vel.z) || 1; world.stumps[0].smash({ x: vel.x, y: 0, z: way * clamp(Math.abs(vel.z) * 1.5, 4, 9) }); sfx.stumps(); buzz(1, 120); if (!live) { if (state === 'ready') show('Mind the stumps!', 'Not out. The bowler had not started.', '#ffc93c', 1.8); return; }
      if (path) { const n = Math.min(path.pts.length - 2, Math.floor(T / P.PATH_DT)), a = path.pts[n], b = path.pts[n + 1]; loose = { p: { ...a }, v: { x: (b.x - a.x) / P.PATH_DT, y: (b.y - a.y) / P.PATH_DT, z: (b.z - a.z) / P.PATH_DT } }; }
      if (state === 'runup') { ball.visible = false; goHome(bowler, 2); } replay.mark('down');
      if (R) R.over = true; timers = []; shotPlan = null; finish({ wicket: true, how: 'hw' }, 'Hit wicket!', 'Your bat hit the stumps'); return;
    }
  }
}
// How fast the ball is going past a man, rather than at him. Only a quick one going past is worth a dive.
function across(i, q) { const a = path.pts[Math.max(0, i - 2)], b = path.pts[i], t = Math.min(2, i) * P.PATH_DT || 1, x = b.x - q.x, z = b.z - q.z; return Math.abs((b.x - a.x) * z - (b.z - a.z) * x) / t / (Math.hypot(x, z) || 1); }
// A wicket: the ones close by run in to whoever got it, the rest throw their arms up where they are.
// Is this one of those balls everybody holds their breath for?
const tense = () => { const m = match; if (!m || net || game.mode === 'nets') return false; const n = m.target !== null && m.target !== undefined ? m.target - m.runs : 99, left = m.maxBalls - m.balls, b = m.striker, near = b && m.who === 'you' && [49, 99, 149, 199].some(q => b.r === q); return (n <= 6 && left <= 6) || n <= 2 || near || (m.hat || 0) >= 2; };
const act = buildActing({ fielders, keeper, bowler, striker, umpire, after, world, sfx, bowling });
function celebrate(r) {
  act.wicket(r);
  const hero = r.how === 'c' && fielders[r.by] !== keeper ? fielders[r.by] : null, M = hero ? hero.pos : bowling() ? { x: 0.5, z: -15.6 } : { x: 2.1, z: -12.2 }, far = f => Math.hypot(f.pos.x - M.x, f.pos.z - M.z);
  const near = fielders.filter(f => f !== hero && !f.hidden && far(f) < 31).sort((a, b) => far(a) - far(b)).slice(0, 6); for (const f of fielders) if (f !== hero) f.setMode('cheer');
  after(0.25, () => near.map(f => [Math.atan2(f.pos.x - M.x, f.pos.z - M.z), f]).sort((a, b) => a[0] - b[0]).forEach(([a, f], i, all) => { // each takes the gap nearest to where he comes from
    const b = all[0][0] + i / all.length * Math.PI * 2, R1 = hero ? 1.15 : 1; f.target = null; f.runTo(M.x + Math.sin(b) * R1, M.z + Math.cos(b) * R1, clamp(far(f) / 2.6, 2.2, 5.6), 'cheer'); f.focus = { x: M.x, z: M.z };
  }));
  if (hero) after(0.5, () => hero.setMode('cheer'));
}
function finish(r, big, small, color = '#fff', wait = 3) {
  state = 'done'; const wicket = r.wicket, bw = bowling();
  if (net && !net.owner) return; // the batter's headset keeps the score
  const pupil = !r.wide && D && mind(); if (pupil) learn.note(pupil, D, off(), { runs: r.runs || 0, wicket: r.wicket && !r.runout && r.how !== 'hw', missed: !hitInfo, a: hitInfo ? Math.atan2(hitInfo.v.x * off(), -hitInfo.v.z) * 180 / Math.PI : undefined, far: r.runs >= 4 });
  if (worthReplay(r)) { replay.until(r.runs === 6 ? 1.3 : r.runs === 4 ? 0.7 : 1.1); replay.of = { kind: r.wicket ? 'out' : r.runs === 6 ? 'six' : 'four', big, small: r.runs === 6 ? `${small}` : small }; if (!r.wicket) wait = 2.6; } else { replay.drop(); replay.of = null; }
  wait *= r.wicket || r.runs >= 4 ? 0.7 : 0.55; // less standing about: the big moments keep a bit longer to enjoy
  if (bw && !net && !striker.hidden && !wicket) after(0.4, batterBack);
  if (bw && !net && game.mode !== 'zones' && !r.wide) { if (quickest) small = `Your fastest yet: ${last.speed}!`; else if (hitInfo) small = `Your ball ${last.speed}. ${small}`; if (D && !quickest && !wicket && D.off) small += `, ${D.off}`; match.dots = r.runs || wicket ? 0 : (match.dots || 0) + 1; if (delivery?.bounceAt || D?.arrive) guide.spot(delivery?.bounceAt || { x: D.line, z: -D.length }, r); const who = batterOf(); if (who && !who.known && !wicket && !hitInfo && suits(D, who.t) < 0) { who.b.read = true; small = `He hates ${TASTES[who.t.hates].say}`; } match.hat = wicket ? (match.hat || 0) + 1 : 0; if (wicket) { buzz(1, 280); after(0.35, () => buzz(0.7, 160)); } }
  const bt = match.striker, s0 = match.who === 'you' && !gate ? bt : null, r0 = s0?.r, b0 = bt?.r; noteShot(r, bt); const lit = stoke(r); if (lit) { small = `${small ? small + '. ' : ''}${lit}`; color = '#ff9d2e'; fireworks(); sfx.cheer(1, 4); } if (game.mode === 'round') { const n = scorePart(r); if (n) { if (r.runs < 4) big = `${n.name}!`; small = n.left ? `${r.runs < 4 ? '' : n.name + '. '}${n.left} part${n.left === 1 ? '' : 's'} to go` : 'That is all the way round!'; color = '#7df0ae'; } } if (r.wide) match.add({ wide: true }); else match.add(r);
  if (match.lit?.length === 8) match.done = match.won = true;
  if (game.ground === 'orroroo' && !gate && bt && bt.r > b0) romp = Math.max(romp, reached(b0, bt.r)); if (!gate && bt && b0 < 200 && bt.r >= 200) romp = 200; else if (!gate && bt && bt.r >= 150 && bt.r < 200) bagTime.ready();
  if (rowOf !== match) { rowOf = match; inRow = 0; } if (!gate && !bw && bt) { inRow = streak(inRow, r); if (inRow && hadLouis !== match) louisTime.ready(); if (inRow >= STREAK && !romp && hadLouis !== match && !louisTime.on && !match.done) { hadLouis = match; romp = LOUIS; } } if (net && romp) { after(1.2, letOn); }
  if (game.drill && !r.wide) { const q = netted(r); if (q) small = q; else if (!r.wicket) small = 'That one does not count'; }
  if (!net && !gate && !game.many && !game.hs && !game.drill) feats(r, bw, bt, wicket);
  milestone = { said: !s0 || Math.floor(s0.r / 50) === Math.floor(r0 / 50), at: s0 && Math.floor(s0.r / 50) * 50, n: s0?.n, b: s0?.b };
  if (net) net.send({ k: 'score', r, big, small, color, wait, done: match.done });
  if (wicket) { color = bw ? '#7df0ae' : '#ff6b6b'; celebrate(r); umpire.setMode('out'); sfx.team(); sfx.cheer(bw ? 0.8 : 0.45, 2); world.excite.value = bw ? 0.8 : 0.5; world.call.value = 10; drawScore(); }
  if (!wicket && !r.wide && !gate) { const p = plan?.p || path?.pts.at(-1); if (r.runs === 6 && p) { const fan = Math.random() < 0.22 && !yard().r; act.six(p, fan); if (fan) small += '. Caught by a fan in the crowd!'; } else if (r.runs === 4 && p) act.four(p); else if (!r.runs && !path && D) { if (Math.abs(D.arrive?.x ?? 9) < 0.42) act.close(); else act.dot(); } else if (!r.runs) act.dot(); }
  if (wicket && !bw) {
    const how = big.replace('!', ''), who = match.catcher?.(r.by ?? 0); wait = 4; buzz(1, 400); newBat = !match.done && !!bt && match.striker !== bt;
    showOut(how, r.runout ? 'short of the crease' : r.how === 'c' ? `${who || 'the fielder'} took it on the full` : r.how === 'hw' ? 'your bat hit the stumps' : how === 'Played on' ? 'off your bat on to the stumps' : 'the ball hit the stumps', !bt ? `${match.runs}/${match.wickets}` : match.maxWickets === Infinity ? 'Only practice, so you keep batting' : `${bt.me && S.name ? S.name : bt.n} made ${bt.r} from ${bt.b} ball${bt.b === 1 ? '' : 's'}`, wait); callBall(r, big);
  } else { const three = bw && match.hat === 3; if (three) { fireworks(); sfx.cheer(1, 4); world.excite.value = 1; } show(three ? 'HAT-TRICK!' : big, small, color, wait); callBall(r, big, three); } drawScore();
  if (wicket && bt?.me && game.bye) { sfx.cheer(1, 7); world.excite.value = 1; after(1.4, () => show('Take a bow', `${bt.r}, and the whole ground is on its feet`, '#ffc93c', 4)); after(1.6, fireworks); wait = 5.4; }
  keep(); // saved the moment it happens, so that quitting during the celebration does not bring you back
  after(wait, afterBall);
}
// Quitting with the ball on its way: it is played out first, so a ball that was getting you out still does.
function playOut() { if (net || !game || !match || !kept(game)) return; for (let i = 0; i < 2400 && /^(ball|play|field)$/.test(state); i++) tick(1 / 60); }
// ---------- the commentators ----------
const one = a => a[Math.floor(Math.random() * a.length)], odds = p => Math.random() < p;
const tell = (kinds, o = {}) => { const t = box.call(kinds, { ...o, on: S.voice }); if (t && !o.after) { caption = t; drawScore(); } return t; };
let passed = 0; const score = m => { const t = Math.floor(m.runs / 50) * 50; if (t < passed) passed = 0; if (t > passed) { passed = t; if (box.has(`team.${t}`)) return `team.${t}`; } return m.wickets && odds(0.3) && box.has(`down.${m.wickets}`) ? `down.${m.wickets}` : ''; }; // how the innings is going, in one whole sentence
const REGION = [[/edge/i, 'edge'], [/straight/i, 'straight'], [/off drive|cover|punch/i, 'drive'], [/cut|square drive/i, 'cut'], [/pull|hook/i, 'pull'], [/sweep/i, 'sweep'], [/flick|on drive|midwicket/i, 'flick']], where = () => REGION.find(([re]) => re.test(hitInfo?.shot || ''))?.[1];
// What they say about a ball. The caller first, then sometimes the expert.
function callBall(r, big, three) {
  const bw = bowling(), quiet = /nets|bowlnets|pick/.test(game.mode), go = (kinds, rank, extra = '', p = 0.45) => { tell(kinds, { rank, gap: rank > 1 ? 0.15 : 0.05 }); if (extra && odds(p)) tell([extra], { rank: 1, gap: 0.45, after: true }); };
  if (three) return go(['hattrick'], 3); if (game.mode === 'zones') return r.runs >= 10 ? go(['spot'], 1) : undefined; if (game.mode === 'targets' && r.runs === 10) return go(['gate'], 2);
  if (r.wide) return go(['wide'], 1); if (r.runout) return go(['runout'], 3, 'x.out');
  if (r.wicket) return go([big.startsWith('Caught behind') ? 'behind' : big.startsWith('Caught') ? 'caught' : big.startsWith('Stumped') ? 'stumped' : big.startsWith('Hit wicket') ? 'hitwicket' : big.startsWith('Played') ? 'playedon' : 'bowled'], 3, bw ? 'got.x' : 'x.out', 0.65);
  const w = where(); if (r.runs === 6) { const far = path?.carry || 0, side = /straight/.test(w) ? 'six.straight' : /pull|flick|sweep/.test(w) ? 'six.leg' : /drive|cut/.test(w) ? 'six.off' : ''; return go([yard().r ? 'six.yard' : far > 98 ? 'six.big' : side && odds(0.4) ? side : 'six'], 3, 'x.six', 0.5); }
  if (r.runs === 4) return go([w && (w === 'edge' || odds(0.55)) && box.has(`four.${w}`) ? `four.${w}` : 'four'], 2, w === 'edge' ? '' : 'x.four', 0.45);
  const seen = missed && tracker.info?.verdict || ''; if (seen.startsWith('Going over')) return go(['miss.over'], 1, 'x.miss', 0.3);
  if (missed) { const wise = mind() && learn.trouble(mind(), D, off()) > 0.5 && odds(0.35) && box.has('x.learn'); if (wise) return go(['miss'], 1, 'x.learn', 1); if (missed < 0.12) return go(['miss.close'], 2, 'x.miss', 0.4); const v = D?.speed * 3.6 || 0; if (v > 137.5 && odds(0.5)) return go([odds(0.5) ? `fast.${Math.min(150, Math.round(v / 5) * 5)}` : 'miss.quick'], 1); return go([D?.kind === 'spin' && Math.abs(D.turn || 0) > 2.4 && odds(0.6) ? 'miss.spin' : 'miss'], 1, 'x.miss', 0.35); }
  if (r.runs) { if (odds(quiet ? 0.25 : 0.6)) go([r.runs === 1 ? 'one' : r.runs === 2 ? 'two' : 'three'], r.runs > 2 ? 1 : 0); return; }
  if (odds(quiet ? 0.2 : 0.45)) go(['dot'], 0, 'x.dot', 0.3);
}
// Before a ball: hello, the score at the end of an over, who is bowling, how many they need. Never while something is still being said about the last one.
let hello = null, told = '';
function callBetween(fresh) {
  if (!S.voice || !match || catching() || game.mode === 'zones') return; const m = match, chase = m.target && m.maxBalls < Infinity ? { runs: m.target - m.runs, balls: m.maxBalls - m.balls } : null, lead = [];
  if (hello !== game) { hello = game; passed = Math.floor(m.runs / 50) * 50; told = `${m.balls}`; if (box.talking() && m.balls) return; lead.push([odds(0.7) && box.has(`at.${game.ground}`) ? `at.${game.ground}` : 'hello']); const s = !bowling() && myWho(); if (s && box.has(`who.${s}`)) lead.push([`who.${s}`]); else if (!bowling() && !lead[1] && ODD.test(batNow()) && odds(0.6)) lead.push(['odd.bat']); }
  else if (told !== `${m.balls}` && m.atBreak && m.balls) { told = `${m.balls}`; lead.push(['over']); const how = score(m); if (chase && box.has(`need.${chase.runs}`) && box.has(`left.${chase.balls}`)) lead.push([`need.${chase.runs}`, `left.${chase.balls}`]); else if (how) lead.push([how]); else if (odds(0.35)) lead.push(['x.over']); }
  else if (chase && chase.balls === 1 && chase.runs > 0 && chase.runs <= 6) lead.push(['last']); else if (chase && chase.balls <= 12 && chase.runs > 0 && chase.runs <= chase.balls * 2 && odds(0.3)) lead.push(['x.close']);
  else if (fresh) lead.push([fresh]); else if (idle > 7 && odds(0.35)) lead.push(['idle']);
  if (fresh && lead.length === 1 && lead[0][0] !== fresh) lead.push([fresh]); lead.slice(0, 3).forEach((k, i) => box.call(k, { rank: 1, gap: i ? 0.4 : 0.2, after: true }));
}
const ODD = /saturday|scott|billy|hartley/; let idle = 0;
// ---------- replays ----------
const replay = buildReplay({ scene, renderer, squad, players: [...fielders, umpire, striker], world, ball, bat, kit: K.you, tex, sound: () => { const c = hitInfo; if (c) sfx.bat(c.quality, c.batSpeed, c.edge, bowling() ? {} : BATS[batNow()]); } }), eyeP = new THREE.Vector3();
replay.head = () => renderer.xr.isPresenting ? eyeP.setFromMatrixPosition(camera.matrixWorld) : eyeP.set(off() * (S.sx - 0.45), 1.7, S.sz - 1.05);
replay.bat = () => ({ p: pose.p, q: pose.q, on: !bowling() });
const REPLAYS = { 0: 'Off', 1: 'Sixes and outs', 2: 'Fours as well' };
function worthReplay(r) { return S.replay && !net && !/nets|targets|zones/.test(game.mode) && (r.wicket || (r.runs === 6 && (game.mode !== 'sixes' || r.carry >= (match.best || 0))) || (r.runs === 4 && S.replay === 2)); }
function showReplay() {
  const r = replay.of; replay.of = null; if (!r || !replay.ready || !S.replay) return false; const xr = renderer.xr.isPresenting; popup.visible = false; timers = []; state = 'replay'; const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
  if (r.kind !== 'out' || odds(0.5)) tell(['again'], { rank: 0, after: true }); replay.start({ ...r, left: off() < 0, bowling: bowling(), kit: kits().you, xr, plain: tv.plain, eye: eyeP.setFromMatrixPosition(camera.matrixWorld), yaw: Math.atan2(-f.x, -f.z) }); return true;
}
function endReplay() { if (state !== 'replay') return; replay.stop(); state = 'done'; T = 0; ball.visible = false; loose = null; carry = null; camera.fov = 62; camera.updateProjectionMatrix(); afterBall(); }
// ---------- the hit ----------
let prints = []; // this innings' hits, for the little bat on the scoreboard
function printBat(c) { const h = { ...c.at, quality: c.edge ? 0.1 : c.quality, speed: Math.hypot(c.v.x, c.v.y, c.v.z), red: true }; prints.push(h); if (prints.length > MARKS) prints.shift(); bat.userData.mark(h); drawScore(); }
function wipeBat() { prints = []; met = ''; bat.userData.clean(); }
const kick = { t: 9, back: 0, twist: 0 }; // the bat gives a little in your hands, and turns when you miss the middle
const middle = () => bowling() || !hitInfo ? '' : hitInfo.edge ? '' : hitInfo.quality > 0.82 ? 'Right out of the middle. ' : hitInfo.quality > 0.55 ? '' : (hitInfo.up || 0) < -0.09 ? 'Off the toe. ' : (hitInfo.up || 0) > 0.12 ? 'High on the bat. ' : 'Off-centre. ';
// The other ten: chase as well, back up, get to the stumps, come in. Nothing here changes what happens to the ball.
function support(F, chase) {
  const clear = [{ x: 0, z: 0, r: 0.6 }, { x: 0, z: -P.PITCH, r: 0.6 }, { x: umpire.pos.x, z: umpire.pos.z, r: 0.8 }]; if (!bowling()) clear.push({ x: S.sx || 0, z: S.sz || 0 }); else if (!striker.hidden) clear.push({ x: striker.pos.x, z: striker.pos.z, r: 0.8 });
  const p = path, live = () => path === p && ['play', 'field', 'done'].includes(state); // the next ball sends them all home again
  for (const j of jobs({ men: F.map((q, i) => ({ ...q, out: fielders[i].hidden })), chase, plan, pts: p.pts, dt: P.PATH_DT, run: P.LEVELS[lvl()].run, field: P.FIELD, pitch: P.PITCH, small: !!yard().r, clear, busy: bowling() })) {
    const f = fielders[j.i]; after(j.wait, () => { if (!live() || (state === 'done' && plan?.type !== 'four')) return; f.runTo(j.x, j.z, j.then === 'idle' ? easy(Math.hypot(j.x - f.pos.x, j.z - f.pos.z), j.v * 1.06) : j.v, j.then); });
    if (j.next) after(j.next.after, () => { if (!live() || state === 'done') return; const n = j.next; f.dive = null; f.runTo(f.pos.x + (n.x - f.pos.x) * n.part, f.pos.z + (n.z - f.pos.z) * n.part, n.v, 'idle'); });
  }
}
function onHit(c) {
  sfx.bat(c.quality, c.batSpeed, c.edge, bowling() || watching() ? BATS[net?.peer?.bat] || {} : BATS[batNow()]); if (!watching()) feel(c); // first of all: working out the flight takes long enough to hear
  if (yard().soft && !c.soft) { c.v = { x: c.v.x * yard().soft, y: c.v.y * yard().soft, z: c.v.z * yard().soft }; c.soft = true; } // the backyard ball does not fly as far
  replay.mark('hit', c.p); tracked(c.p); hitInfo = c; hitAt = time; carry = null; path = P.simulatePath(c.p, c.v, c.safe ??= !bowling() && Math.random() < P.LEVELS[lvl()].mercy, c.spin); delivery = null; state = 'play'; if (!bowling()) Object.assign(kick, { t: 0, back: clamp(c.batSpeed / 20, 0.25, 1) * (1.25 - c.quality), twist: (c.side || 0) * (1.15 - c.quality) }); if (!bowling() && c.at) printBat(c); T = 0; trail.cut(c.p);
  hitInfo.shot = P.shotName(c.v, c.p.y, off(), c.edge); hitInfo.speed = Math.hypot(c.v.x, c.v.y, c.v.z) * 3.6; if (!bowling() && !watching()) { const h = hitInfo; timing.judge(time, d => { h.timing = d; }); }
  if (path.end !== 'stumps') {
    const F = fielders.map(f => ({ x: f.hidden ? 500 : f.pos.x, z: f.pos.z, role: f.role }));
    if (game.mode === 'targets' && gate) { const i = throughGate(path.pts), n = Math.min(path.pts.length - 1, i || 300); plan = { type: 'gate', hit: !!i, i: n, t: n * P.PATH_DT, runs: 0 }; return; }
    if (bowling()) F[fielders.indexOf(bowler)].x = 500; plan = c.plan || P.planFielding(path, F, bowling() && !net ? P.YOURS : lvl(), Math.random, bowling() && !net ? P.RUN_TIME_AI : P.RUN_TIME * (inCareer() ? myGear().per : 1)); if (plan.type === 'caught' && game.career && !game.luck && myGear().lucky) { game.luck = true; plan = P.planFielding(path, F, lvl(), () => 1, P.RUN_TIME * myGear().per); after(plan.t + 0.5, () => show('Lucky!', 'They dropped it', '#ffc93c', 1.8)); } if (game.mode === 'boundary' && plan.type === 'fielded') plan.runs = 0; hitInfo.plan = plan; if (net?.owner) net.send({ k: 'hit', c: { p: { ...c.p }, v: { ...c.v }, quality: c.quality, edge: c.edge, batSpeed: c.batSpeed, safe: c.safe, spin: c.spin }, plan: { ...plan, p: plan.p && { ...plan.p } } });
    const chase = plan.fielder ?? F.map((f, i) => [Math.hypot(f.x - path.pts.at(-1).x, f.z - path.pts.at(-1).z), i]).sort((a, b) => a[0] - b[0])[0][1];
    const f = fielders[chase]; let spot = plan.p || path.pts.at(-1); if (!plan.p) { const r = P.radius(spot), k = Math.min(1, (P.FIELD.r - 1.2) / r); spot = { x: P.FIELD.cx + (spot.x - P.FIELD.cx) * k, y: spot.y, z: P.FIELD.cz + (spot.z - P.FIELD.cz) * k }; }
    support(F, chase); const flat = P.LEVELS[lvl()].run * 1.15, dist = Math.hypot(spot.x - f.pos.x, spot.z - f.pos.z);
    const react = f.role === 'keeper' ? 0.1 : 0.3, dive = f.role === 'field' && plan.fielder !== undefined && !plan.dropped && plan.stretch > 0.8 && spot.y < 1.1 && dist > 4.6 && across(plan.i, f.pos) > 7;
    if (plan.type === 'caught' && plan.t > 1.6 && f !== keeper) after(react + 0.2, () => act.mine(f)); const near = Math.max(0.6, 1 - 0.9 / Math.max(0.9, dist)); // he gets a hand to it a step early and skids up to it
    after(react, () => { if (state !== 'play') return; if (dive) { const k = (dist - 1.8) / dist; f.runTo(f.pos.x + (spot.x - f.pos.x) * k, f.pos.z + (spot.z - f.pos.z) * k, (dist - 1.8) / Math.max(0.12, plan.t - react - 0.03), 'dive'); } else if (dist > 0.25) { const k = f.role === 'field' && plan.fielder !== undefined ? near : 1; f.runTo(f.pos.x + (spot.x - f.pos.x) * k, f.pos.z + (spot.z - f.pos.z) * k, plan.fielder === undefined ? flat : dist * k / Math.max(0.12, plan.t - react - 0.05), plan.type === 'six' ? 'idle' : plan.type === 'four' && dist > 6 && dist / flat + react < plan.t + 0.7 ? 'dive' : 'catch'); } else f.setMode('catch', spot); });
    if (plan.type === 'fielded') {
      R = { runs: plan.runs, made: 0, home: plan.home, per: plan.per }; if (R.runs) after(0.35, () => state === 'play' && R && !R.over && runLeg(0));
    }
  }
  if (plan?.type === 'four') { R = { runs: Math.ceil(plan.t / P.RUN_TIME_AI), made: 0, home: 1e9, per: P.RUN_TIME_AI, gone: true }; after(0.35, () => state === 'play' && R?.gone && runLeg(0)); } // they run as hard as for any other ball, until it reaches the rope
  if (hitInfo.speed > 95) sfx.cheer(0.35, 1);
}
// Runs count themselves: one for every R.per seconds until a fielder has the ball.
let R = null;
function runStep() {
  if (!R || R.over) return;
  if (R.made < R.runs && T >= (R.made + 1) * R.per) { R.made++; if (R.made < R.runs) runLeg(R.made); } // nothing on show yet: with a count up, no count would mean it is going to the rope
  if (R.gone || T < R.home || state !== 'field' || (net && !net.owner)) return;
  R.over = true; finish({ runs: R.runs }, R.runs ? `${R.runs} run${R.runs > 1 ? 's' : ''}` : 'No run', `${middle()}${hitInfo.shot}, ${Math.round(hitInfo.speed)} km/h`, '#fff', 1.7);
}
function playStep(dt) {
  const i = Math.min(path.pts.length - 1, T / P.PATH_DT), last = plan ? plan.i : path.pts.length - 1, k = Math.min(i, last), a = path.pts[Math.floor(k)], b = path.pts[Math.min(last, Math.floor(k) + 1)], f = k % 1;
  const wasUp = ball.position.y > 0.3; ball.position.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
  if (!wasUp && !a.air && T > 0.05 && playStep.air) sfx.bounce(); playStep.air = a.air;
  const info = `${middle()}${hitInfo.shot}, ${Math.round(hitInfo.speed)} km/h`;
  if (!plan) { if (k >= last) { path = { ...path }; bowled('Played on!'); } return; }
  if (T < plan.t) return;
  if (plan.type === 'gate') { if (plan.hit) { sfx.cheer(0.7, 1.5); match.hits = (match.hits || 0) + 1; } flyOn(); finish({ runs: plan.hit ? 10 : 0 }, plan.hit ? 'Through the gate!' : 'Missed the gate', info, plan.hit ? '#7df0ae' : '#fff', 2.2); }
  else if (plan.type === 'six') { sfx.cheer(yours(), 3.5); bowling() ? 0 : party.six(showing4(whereTo())); if (signature()) fireworks(); world.excite.value = yours(); world.call.value = 6; umpire.setMode('six'); state = 'over'; finish({ runs: 6, carry: path.carry }, 'SIX!', `${hitInfo.shot}, ${Math.round(path.carry)} metres`, '#c79bff', 3.8); flyOn(); }
  else if (plan.type === 'four') { sfx.cheer(0.7 * yours(), 2.5); if (!bowling()) party.four(showing4(whereTo())); world.excite.value = 0.65 * yours(); world.call.value = 4; umpire.setMode('four'); finish({ runs: 4 }, 'FOUR!', info, '#7df0ae', 3.2); flyOn(); }
  else if (plan.type === 'caught') { sfx.glove(); if (R) R.over = true; hold(fielders[plan.fielder]); finish({ wicket: true, how: 'c', by: plan.fielder }, fielders[plan.fielder] === keeper ? 'Caught behind!' : 'Caught!', info); }
  else {
    const who = fielders[plan.fielder]; state = 'field'; sfx.glove(); const stumps = z => ({ x: 0, z }), goal = Math.abs(who.pos.z) < Math.abs(who.pos.z + P.PITCH) ? stumps(0) : stumps(-P.PITCH);
    if (plan.dropped) { act.dropped(who); show('Dropped!', 'You got away with that one', '#ffc93c', 1.4); who.setMode('sad', ball.position); sfx.cheer(0.3, 1); }
    else hold(who);
    after(plan.dropped ? 1.4 : who.dive || who.target?.then === 'dive' ? 1.2 : 0.55, () => { hold(who); if (who === keeper) return; who.focus = goal; const from = who.hand(), to = Math.abs(from.z) < Math.abs(from.z + P.PITCH) ? new THREE.Vector3(keeper.pos.x, 1.1, Math.min(keeper.pos.z, 2)) : new THREE.Vector3(0, 1.1, -P.PITCH); who.setMode('throw'); if (who.role === 'field' && !yard().r) { who.hop = 0.3; const h = Math.hypot(goal.x - who.pos.x, goal.z - who.pos.z) || 1; after(0.3, () => { if (who.mode === 'throw') who.coast = { x: (goal.x - who.pos.x) / h * 2.6, z: (goal.z - who.pos.z) / h * 2.6, said: true }; }); } const d = from.distanceTo(to); after(0.28, () => { throwing = { from: who.hand(), to, t: 0, d: Math.max(0.25, d / 31) }; carry = null; }); });
  }
}
let throwing = null, loose = null;
const hold = p => { carry = p; if (!p.dive && p.target?.then !== 'dive' && (p.mode !== 'catch' || p.modeT > 0.5)) p.setMode('catch', ball.position); };
function flyOn() { const n = path.pts.length, a = path.pts[n - 2], b = path.pts[n - 1]; loose = { p: { ...b }, v: { x: (b.x - a.x) / P.PATH_DT, y: (b.y - a.y) / P.PATH_DT, z: (b.z - a.z) / P.PATH_DT } }; }

// ---------- you bowl ----------
const aimRing = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: 0xffe000, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, toneMapped: false }); aimRing.renderOrder = 4; aimRing.add(new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 36).rotateX(-Math.PI / 2), m), new THREE.Mesh(new THREE.CircleGeometry(0.07, 20).rotateX(-Math.PI / 2), m)); aimRing.position.set(0.12, 0.026, -5.5); aimRing.visible = false; scene.add(aimRing); }
const guide = new Guide(scene); let spotsOf = null; // whose innings the marks on the pitch belong to
const trickNow = () => { const t = (S.trick ??= {})[S.ball] || (renderer.xr.isPresenting ? 'wrist' : S.ball === 'spin' ? 'leg' : 'straight'); return t === 'wrist' && !renderer.xr.isPresenting ? 'straight' in TRICKS[S.ball] ? 'straight' : 'leg' : t; };
// What you have worked out about this batter: after a few balls, or as soon as one of them beats him.
const batterOf = () => { const b = match?.striker; if (!b || net) return null; const n = b.n || 'x', t = tasteOf(n + (game.seed || '')); return { b, t, known: (b.read ||= b.b >= 4) }; };
let shotPlan = null, power = null, trackLog = [], quickest = false, oddBall = 0, wasBall = null;
// What the ring means, on a small sign beside it: green when a ball there would hit the stumps.
const signTex = tex(640, 270, () => {}), sign = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 1.08), new THREE.MeshBasicMaterial({ map: signTex, transparent: true, depthWrite: false, toneMapped: false })); sign.rotation.y = Math.PI; sign.renderOrder = 6; sign.visible = false; scene.add(sign); let signKey = '';
function ringSign() {
  const L = -aimRing.position.z, x = aimRing.position.x, spin = S.ball === 'spin', id = trickNow(), t = trickOf(S.ball, id), away = !batterIn(), who = batterOf(), dots = match.dots || 0, key = [L.toFixed(1), x.toFixed(2), S.ball, id, away, who?.known, dots].join(), on = aimRing.visible && game.mode !== 'zones'; sign.visible = on; guide.show(on);
  { const k = clamp((18.5 - L) / 9, 0.8, 1.9); sign.scale.setScalar(k); sign.position.set(x + 0.7 + 1.28 * k, 0.24 + 0.54 * k, aimRing.position.z); } if (key === signKey) return; signKey = key;
  const d = { kind: S.ball, trick: id, speed: (spin ? 22 : wasBall && wasBall.kind === 'pace' && wasBall.trick !== 'slower' ? wasBall.speed : 32) * (t?.speed || 1), length: Math.max(0.9, L), line: x, turn: t?.turn || 0, swing: t?.swing || 0, dip: t?.dip, lift: t?.lift, keep: (spin ? 0.82 : 0.9) * (t?.keep || 1) }, from = { x: bowlX() + 0.15, y: 2, z: -18.9 }, at = P.atStumps(from, d, P.solveDelivery(from, d).vel), over = at.y > P.STUMP_H + P.BALL_R, off = Math.abs(x) > P.STUMP_HALF_W + 0.02, good = !over && !off;
  aimRing.children.forEach(m => m.material.color.set(good ? hue(0x3dff8a, 0x4aa8ff) : 0xffe000)); const g = signTex.userData.g, name = L < 2.4 ? 'Yorker' : L < 4.4 ? 'Full' : L < 7.4 ? 'Good length' : L < 8.8 ? 'Short' : 'Bouncer', type = t ? t.name : spin ? 'Spin' : 'Pace';
  const like = who?.known ? suits({ ...d, arrive: { x } }, who.t) : 0, tip = !who ? '' : dots >= 3 ? `${dots} dots in a row. He is getting jumpy` : who.known ? like < 0 ? 'He hates this one' : like > 0 ? 'Careful, he loves these' : `Hates ${TASTES[who.t.hates].say}` : 'Still working him out';
  g.clearRect(0, 0, 640, 270); g.fillStyle = 'rgba(8,14,40,.8)'; g.beginPath(); g.roundRect(4, 4, 632, 262, 26); g.fill(); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `900 74px ${FONT}`; g.fillText(away ? 'Batter not ready' : name, 30, 62, 580); g.font = `700 48px ${FONT}`; g.fillStyle = good ? '#7dffb0' : '#ffe36b'; g.fillText(`${type}. ${good ? 'Hitting the stumps' : off ? (x > 0 ? 'Outside off' : 'Down the leg side') : 'Going over the top'}`, 30, 142, 580); g.fillStyle = like < 0 || dots >= 3 ? '#7dffb0' : like > 0 ? '#ff9b9b' : '#c9d3f2'; g.font = `700 42px ${FONT}`; g.fillText(tip, 30, 216, 580); signTex.needsUpdate = true;
}
const batterIn = () => striker.hidden || !!net || Math.hypot(striker.pos.x - striker.home.x, striker.pos.z - striker.home.z) < 0.7;
function batterBack() { if (striker.hidden) return; striker.home = { x: -0.42, z: -1.05 }; const d = Math.hypot(striker.pos.x - striker.home.x, striker.pos.z - striker.home.z); if (d > 0.3) striker.runTo(striker.home.x, striker.home.z, Math.max(3, d / 2), 'idle'); }
const notYet = () => { if (batterIn()) return false; show('Hold on', 'The batter is not ready yet', '#ffc93c', 1.2); return true; };
function setTrick(id) { (S.trick ??= {})[S.ball] = id; save(); buzz(0.3, 20); sfx.click(); const t = trickOf(S.ball, id) || WRIST[S.ball]; show(t.name, t.about, '#ffc93c', 1.7); }
function nextMove() { setTrick(trickAfter(S.ball, trickNow(), renderer.xr.isPresenting)); }
const BOWL_TIPS = ['Swing harder and it goes faster', 'Green ring: it will hit the stumps', 'Other trigger: change the type of ball', 'A swaps pace and spin', 'Every batter hates something. Find it', 'Dot balls make him take risks', 'Stick: move the ring', 'Mix it up and you will fool the batter', 'Same ball every time? They will see it coming', 'Flat out is harder to aim'];
const meter = u => { const m = $('meter'); m.hidden = !u; if (u) m.firstElementChild.style.width = `${u * 100}%`; };
function swapBall() {
  S.ball = S.ball === 'pace' ? 'spin' : 'pace'; save(); setField(S.ball); goHome(keeper, 6); show(S.ball === 'pace' ? 'Pace' : 'Spin', '', '#ffc93c', 0.9); }
function bowlReady() {
  timers = []; path = plan = hitInfo = carry = delivery = D = shotPlan = null; mark.visible = false; trail.cut(); T = 0; power = null; world.stumps.forEach(s => s.reset()); world.excite.value = 0.05; gateMesh.visible = false; gate = null; setSpot();
  setField(S.ball); striker.home = { x: -0.42, z: -1.05 }; const xr = renderer.xr.isPresenting; bowler.show(!xr); const st = STYLE[S.ball + (S.round ? 'Round' : '')]; bowler.home = bowler.bowlPos(-st.time, st);
  names(); for (const f of [...fielders, umpire]) goHome(f, f.role === 'field' ? 7 : 5); if (act.gone) act.next(); else if (batterIn()) goHome(striker); else batterBack(); act.between(); oddBall = 0; if (spotsOf !== match) { spotsOf = match; guide.wipe(); } callBetween(''); signKey = ''; state = 'aim'; aimRing.visible = true; carry = null; drawScore();
  if (xr && (S.bowlTip || 0) < 18 && !match.over.includes('W')) { show(match.balls ? '' : 'Hold, swing, let go', BOWL_TIPS[(S.bowlTip || 0) % BOWL_TIPS.length], '#ffc93c', 4); S.bowlTip = (S.bowlTip || 0) + 1; } else if (!xr && match.balls === 0 && !match.over.length) show(S.ball === 'pace' ? 'Pace' : 'Spin', 'Aim with the mouse. Hold, then let go near the end of the bar.', '#ffc93c', 5);
}
function bowlAim(dt) {
  const xr = renderer.xr.isPresenting; ringSign();
  if (xr) {
    const h = batHand(), ax = pads.all.x, ay = pads.all.z;
    if (ax || ay) { aimRing.position.x = clamp(aimRing.position.x - ax * dt * 0.8, -1, 1); aimRing.position.z = clamp(aimRing.position.z - ay * dt * 4, -11, -0.9); }
    if (h) { h.grip.getWorldPosition(ball.position); ball.visible = true; }
  } else {
    if (!power) { ray.setFromCamera(mouse, camera); const d = ray.ray.direction, o = ray.ray.origin, t = -o.y / Math.min(-0.01, d.y); aimRing.position.x = clamp(o.x + d.x * t, -1, 1); aimRing.position.z = clamp(o.z + d.z * t, -11, -0.9); }
    else { power.t += dt; const u = (power.t / 1.15) % 2, v = u > 1 ? 2 - u : u; power.v = v; meter(Math.max(0.01, v)); }
    ball.visible = false;
  }
}
function pcBowlDown(button) { if (state !== 'aim') { return; } if (button === 2) { swapBall(); return; } if (notYet()) return; power = { t: 0, v: 0 }; }
function pcBowlUp() {
  if (state !== 'aim' || !power || paused) return; const v = power.v, err = (v - 0.85) * 1.6; power = null; meter(0);
  const spin = S.ball === 'spin', t = trickOf(S.ball, trickNow()), L = 0.35 + 0.65 * v; bowlIt({ kind: S.ball, trick: t, speed: spin ? 17 + 8 * v : 20 + 20 * L * v + 0, err: { up: err * 0.12 + rnd(-0.02, 0.02), side: rnd(-1, 1) * (0.01 + Math.abs(err) * 0.03) }, turn: t.turn * rnd(0.75, 1.08) + (spin ? 0 : rnd(-0.3, 0.3)), swing: t.swing * rnd(0.75, 1.08) });
}
function track(h, dt) { const p = new THREE.Vector3(), q = new THREE.Quaternion(); h.grip.updateWorldMatrix(true, false); h.grip.matrixWorld.decompose(p, q, v1); trackLog.push({ t: (trackLog.at(-1)?.t || 0) + dt, p, q }); if (trackLog.length > 24) trackLog.shift(); if (h.hold && state === 'aim' && trackLog.length > 4) { const a = trackLog.at(-4), b = trackLog.at(-1), s = p.distanceTo(a.p) / Math.max(0.01, b.t - a.t); if (s > 3) buzz(clamp((s - 3) * 0.06, 0, 0.5), 16); } } // the faster the arm, the harder it hums
function letGo() {
  const rel = releaseFrom(trackLog, S.ball); if (rel && notYet()) return; if (!rel) { show('Swing your arm', 'Let go of the trigger as your arm comes over.', '#ffc93c', 1.6); return; }
  const t = trickOf(S.ball, trickNow()), spin = S.ball === 'spin'; if (t) { rel.trick = t; rel.turn = t.turn * rnd(0.85, 1.1); rel.swing = t.swing * rnd(0.85, 1.1); } else if (spin && Math.abs(rel.turn) < 0.8) rel.turn = -2.4 * rnd(0.8, 1.2); // a spinner always spins it
  buzz(0.6, 40); sfx.whoosh(rel.hand); bowlIt(rel, trackLog.at(-1).p);
}
function sendBall(run) { if (net) net.send({ k: 'bowl', run, F: fielders.slice(0, 10).map(f => [f.home.x, f.home.z]), D: { ...D, release: { x: D.release.x, y: D.release.y, z: D.release.z }, vel: { ...D.vel }, arrive: { ...D.arrive } } }); } // your friend sees the same ball
function bowlIt(o, from) { // o: kind, speed, turn, swing, and either err or the hand's direction
  const t = o.trick || {}, id = o.trick ? trickNow() : 'wrist'; D = { kind: o.kind, trick: id, speed: Math.max(14, o.speed * (t.speed || 1)), length: Math.max(0.9, -aimRing.position.z), line: aimRing.position.x, turn: o.turn, swing: o.swing, dip: t.dip, lift: t.lift, guile: t.guile, hard: t.hard, keep: (o.kind === 'spin' ? 0.82 : 0.9) * (t.keep || 1), round: S.round }; D.want = { length: D.length, line: D.line }; condition(D); guide.show(false); aimRing.visible = sign.visible = false; popup.visible = false;
  const go = pos => {
    if (game.mode === 'zones') for (let k = 0, want = D.line; k < 3; k++) { const b = P.newDelivery(pos, P.solveDelivery(pos, D).vel, D); for (let i = 0; i < 1200 && !b.bounced; i++) P.stepDelivery(b, 1 / 400); D.line += want - b.p.x; } // here the ring is where it lands, however much it turns
    D.release = pos; const ideal = P.solveDelivery(pos, D), v = ideal.vel; let e = o.err;
    if (!e) { const up = d => Math.asin(clamp(d.y / Math.hypot(d.x, d.y, d.z), -1, 1)), side = d => Math.atan2(d.x, d.z); e = { up: up(o.dir) - up(v), side: side(o.dir) - side(v) }; }
    if (o.err) steer(D, { up: e.up * 2.4, side: e.side * 2.4 }, lvl()); else { const A = S.arms ??= {}; steer(D, e, lvl(), A[o.kind]); A[o.kind] = learnArm(A[o.kind], e); }
    D.off = howClose({ length: D.length, line: D.line, want: D.want }); if (game.mode !== 'zones') for (let k = 0, x = D.line; k < 2; k++) D.line += x - P.atStumps(pos, D, P.solveDelivery(pos, D).vel).x; // the ring is the line at the stumps, however much it swings or turns
    const s = P.solveDelivery(pos, D); D.vel = s.vel; D.arrive = s.arrive; D.wide = Math.abs(D.arrive.x) > 0.95 && !/bowlnets|zones/.test(game.mode);
    D.name = o.trick && o.trick.name !== 'Straight' ? o.trick.name : D.kind === 'spin' ? (D.turn > 0.5 ? 'Leg break' : D.turn < -0.5 ? 'Off break' : 'Straight one') : D.swing > 1.2 ? 'Outswinger' : D.swing < -1.2 ? 'Inswinger' : D.length < 2.3 ? 'Yorker' : D.length > 8.6 ? 'Bouncer' : D.length > 5 ? 'Good length' : 'Full ball';
  };
  fielders.forEach(f => { if (f.role === 'field') f.setMode('ready'); }); keeper.setMode('squat');
  if (from) { go(from); sendBall(0); release(0); planShot(); }
  else { const st = action(D); Object.assign(bowler.pos, bowler.bowlPos(-st.time * 0.55, st)); bowler.bowl(0, st); bowler.update(0, 0, null); bowler.settle(); bowler.mixer.update(0); go(bowler.hand()); sendBall(0.55); if (net) bowler.show(true); T = -st.time * 0.55; state = 'runup'; }
}
function planShot() { // the computer reads the ball and picks its shot
  if (!bowling() || net || game.mode === 'zones') return; const m = match, need = m.target !== null && m.maxBalls < 1e6 ? (m.target - m.runs) / Math.max(1, m.maxBalls - m.balls) : 0, F = fielders.filter(f => f !== bowler && !f.hidden).map(f => ({ x: f.home.x, z: f.home.z }));
  shotPlan = faceBall(D, lvl(), Math.max(game.f.rpb || 1, need * 0.9), F, { was: wasBall, faced: match.striker?.b, dots: match.dots, taste: suits(D, batterOf()?.t) }); oddBall = shotPlan.odd || 0; wasBall = { kind: D.kind, speed: D.speed, length: D.length, turn: D.turn, swing: D.swing, trick: D.trick, x: D.arrive.x, same: alike(D, wasBall) }; shotPlan.z = shotPlan.contact ? -1.5 : 99; shotPlan.at = shotPlan.clip === 'leave' ? D.arrive.t - 0.35 : D.arrive.t - 0.42; striker.runTo(clamp(D.arrive.x - 0.62, -0.75, 0.05), -1.05, 2.2, 'stance'); striker.target = { ...striker.target, slide: true };
}
function strikerStep() { if (shotPlan && !shotPlan.played && state === 'ball' && T >= shotPlan.at) { shotPlan.played = true; striker.target = null; striker.setMode(shotPlan.clip); act.shot(shotPlan, D); } }
function strikerHit() { const s = shotPlan, p = { ...delivery.p }; shotPlan = null; onHit({ p, v: s.v, quality: s.quality, edge: s.edge, batSpeed: Math.hypot(s.v.x, s.v.y, s.v.z) * 0.6 }); }

// ---------- all the way round ----------
const timing = new Timing();
// The ground in eight parts, lit up along the rope: gold is still to get, green is done.
const partsMesh = new THREE.Group(); partsMesh.visible = false; scene.add(partsMesh); const partMats = [0xffc53a, 0x35e07f].map(c => [new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })]);
let partsFor = ''; function lightParts() {
  partsMesh.visible = game?.mode === 'round'; if (!partsMesh.visible) return; const key = [world.ground, off()].join();
  if (key !== partsFor) { partsFor = key; partsMesh.children.slice().forEach(m => { m.removeFromParent(); m.geometry?.dispose(); m.material.map?.dispose(); });
    const rim = (a, k) => { const dx = Math.sin(a), dz = -Math.cos(a), R = P.FIELD.r - 1.2, c = P.FIELD.cz, b = dz * c, d = b + Math.sqrt(b * b - c * c + R * R); return [dx * d * k, dz * d * k]; }; // how far the rope is that way from the bat
    for (let i = 0; i < 8; i++) for (const n of [0, 1]) { const p = [], ix = [], up = yard().r ? 0.9 : 2; // a low glowing fence along the rope, and a tint on the grass in front of it
      for (let j = 0; j <= 14; j++) { const a = (i + 0.012 + j / 14 * 0.976) * Math.PI / 4 * off(); for (const k of [0, 1]) { const [x, z] = rim(a, n ? k ? 0.98 : 0.3 : 1); p.push(x, n ? 0.07 : k * up, z); } if (j) { const q = j * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, partMats[0][n]); m.userData = { i, n }; m.renderOrder = 1; partsMesh.add(m); }
    PARTS.forEach((name, i) => { const w = tex(320, 80, g => { g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#0a1230'; g.strokeText(name, 160, 42, 300); g.fillStyle = '#fff'; g.fillText(name, 160, 42, 300); }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: w, transparent: true, depthWrite: false, toneMapped: false })), [x, z] = rim((i + 0.5) * Math.PI / 4 * off(), 0.93), k = yard().r ? 0.5 : 1; s.scale.set(11 * k, 2.75 * k, 1); s.position.set(x, 3 * k, z); s.userData = { i, n: 2 }; partsMesh.add(s); });
  }
  const lit = match.lit || []; partsMesh.children.forEach(m => { const { i, n } = m.userData, ok = lit.includes(i); if (n < 2) m.material = partMats[+ok][n]; else m.visible = !ok; });
}
function scorePart(r) { // runs in a part you had not scored in yet
  if (!path || !hitInfo || r.wide || r.wicket || !r.runs) return null; const p = plan?.p || path.pts[Math.min(path.pts.length - 1, plan?.i ?? path.pts.length - 1)], i = partOf(p.x, p.z, off()), L = match.lit ??= []; if (L.includes(i)) return null;
  L.push(i); lightParts(); sfx.cheer(0.8, 2); buzz(0.7, 90); return { name: PARTS[i], left: 8 - L.length };
}
function partMap(g, cx, cy, R) { // the same thing small, on the scoreboard: the bowler is at the top
  const L = match.lit || []; for (let i = 0; i < 8; i++) { const a = o => (i + o) * Math.PI / 4 * off() - Math.PI / 2, ok = L.includes(i), m = a(0.5); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a(0.02), a(0.98), off() < 0); g.closePath(); g.fillStyle = ok ? '#1c9a5f' : '#33447f'; g.fill(); g.textAlign = 'center'; g.font = `800 22px ${FONT}`; g.fillStyle = ok ? '#fff' : '#b9c5ea'; g.fillText(ok ? '\u2713' : '', cx + Math.cos(m) * R * 0.66, cy + Math.sin(m) * R * 0.66); }
}
// ---------- coming in to bat ----------
// Your name goes up on the big screen, and the crowd lets you know, while you take guard for your first ball. Nothing to wait for.
let intro = null; function welcome() {
  if (net || bowling() || catching() || match.who !== 'you' || match.seen || (game.solo && !/campaign|own|chase|death|rearguard/.test(game.mode)) || (game.part ? !match.mine || match.striker.b : match.balls || match.over.length)) return; match.seen = true;
  if (game.bye) after(0.8, fireworks); const c = game.part && S.career, name = (game.part && careerName(c)) || match.striker?.n || S.name || 'You', side = teamName('you'); intro = { name, sub: game.bye ? 'One last time' : c ? c.inns ? `Career runs ${c.runs}. Highest ${c.high}` : 'First match' : side === name ? game.f.name : side }; sfx.cheer(0.9, 2.5); world.excite.value = 0.9; world.call.value = 0;
}
function nameBoard(g, t, box, W, H) { 
  const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#1f4fd1'); l.addColorStop(1, '#0b1536'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 200, 0); g.lineTo(i * 200 + 90, 0); g.lineTo(i * 200 - 110, H); g.lineTo(i * 200 - 200, H); g.fill(); }
  box(0, 118, W, 8, '#ffc93c'); t('NOW BATTING', W / 2, 64, 72, '#ffc93c', 'center', 940, 900); t(intro.name.toUpperCase(), W / 2, 262, 170, '#fff', 'center', 960, 900); t(intro.sub, W / 2, 424, 62, '#dfe7ff', 'center', 940, 700);
}
// ---------- catching with your own hands ----------
let C = null, palmsWant = false; const palms = [0, 1].map(() => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; }); const palmNow = [0, 1].map(() => new THREE.Vector3()), palmWas = [0, 1].map(() => new THREE.Vector3()), palmMid = new THREE.Vector3();
const landing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false })); landing.position.y = 0.03; landing.visible = false; scene.add(landing);
function catchAt() { // where you stand: second slip, or out in the deep. yaw: which way to face to be looking at the bat
  const small = !!yard().r, x = catching() === 'slips' ? 2.5 : small ? 7 : 19, z = catching() === 'slips' ? small ? 7.5 : 10.4 : small ? -20 : -44; return { x, z, yaw: Math.atan2(x, z + 1) };
}
const catchHead = () => renderer.xr.isPresenting ? eyeP.setFromMatrixPosition(camera.matrixWorld) : eyeP.set(catchAt().x + roam.x, 1.7, catchAt().z + roam.z);
function catchCamera(dt) { const c = catchAt(), e = catchHead(), f = v1.set(e.x - Math.sin(c.yaw) * 12, catching() === 'high' ? 4.5 : 1.35, e.z - Math.cos(c.yaw) * 12); if (state === 'cfly' && catching() === 'high') f.lerp(ball.position, 0.8); camLook.lerp(f, camera.position.distanceTo(e) > 3 ? 1 : Math.min(1, dt * 6)); camera.position.copy(e); if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); } camera.lookAt(camLook); }
async function makePalms() { palmsWant = true; try { const [r1, l1] = await Promise.all([gloveHand(0xe3ae8a, 0.32), gloveHand(0xe3ae8a, 0.32)]); l1.scale.x = -1; [l1, r1].forEach((m, i) => { m.castShadow = true; m.frustumCulled = false; palms[i].add(m); }); } catch (e) { console.warn('No hands', e); palmsWant = false; } } // the catching works without the picture of them
const flatHand = [-1, 1].map(s => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, s), new THREE.Vector3(0, -1, 0), new THREE.Vector3(s, 0, 0)))); // fingers up, palms to the ball
function showPalms() { // in the headset the hands are where yours are. With a mouse they follow it, side by side
  const on = !!catching() && !menuOpen(); if (on && !palmsWant) makePalms(); const xr = renderer.xr.isPresenting;
  palms.forEach((m, i) => {
    const side = i ? 'right' : 'left', h = xr && hands.find(q => q.src?.handedness === side); m.visible = on && (!xr || !!h?.grip.visible); if (!m.visible) return;
    if (xr) { h.grip.updateWorldMatrix(true, false); h.grip.matrixWorld.decompose(m.position, m.quaternion, v1); }
    else { ray.setFromCamera(mouse, camera); m.position.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 0.62).add(v1.set(i ? 0.075 : -0.075, -0.05, 0).applyQuaternion(camera.quaternion)); m.quaternion.copy(camera.quaternion).multiply(flatHand[i]); }
    palmNow[i].set(i ? -0.028 : 0.028, -0.035, 0).applyQuaternion(m.quaternion).add(m.position);
  });
}
function catchReady() {
  timers = []; path = plan = hitInfo = carry = delivery = D = null; C = null; mark.visible = landing.visible = gateMesh.visible = spotMesh.visible = partsMesh.visible = false; trail.cut(); world.stumps.forEach(s => s.reset()); setField('pace'); state = 'cready'; T = 0; const me = catchAt();
  striker.home = { x: -0.42, z: -1.05 }; striker.show(true); striker.setMode('stance'); bowler.show(true); bowler.mirror(false); bowler.home = { x: 0.7, z: -13.5 }; keeper.home = { x: -0.15, z: catching() === 'slips' ? 9 : 4 }; umpire.home.x = -0.9;
  if (catching() === 'slips') { fielders[0].home = { x: 1.35, z: 10.1 }; fielders[1].home = { x: 3.85, z: 10.6 }; } fielders.forEach(f => { if (f.role === 'field' && f !== fielders[0] && f !== fielders[1] || catching() === 'high' && f.role === 'field') { const d = Math.hypot(f.home.x - me.x, f.home.z - me.z); if (d < 13) f.home = { x: f.home.x + (f.home.x - me.x) / (d || 1) * 14, z: f.home.z + 8 }; } goHome(f, 6); });
  ball.visible = false; drawScore();
}
function catchStep(dt) {
  const slips = catching() === 'slips', at = 0.78;
  if (state === 'cready') { if (T > (match.balls ? slips ? 0.75 : 0.9 : 1.5) && (!bowler.target || T > 3)) { state = 'cthrow'; T = 0; bowler.setMode('throw'); C = { from: null, bat: new THREE.Vector3(0.05, slips ? 0.75 : 0.55, -1.35), swung: false }; if (slips) fielders.slice(0, 2).forEach(f => f.setMode('ready')); keeper.setMode('squat'); } return; }
  if (state === 'cthrow') {
    if (T >= 0.28) { C.from ??= bowler.hand(); const u = Math.min(1, (T - 0.28) / (at - 0.28)); ball.visible = true; ball.position.lerpVectors(C.from, C.bat, u); ball.position.y += 0.9 * u * (1 - u); }
    if (!C.swung && T > at - 0.42) { C.swung = true; striker.setMode(slips ? 'block' : 'pull'); }
    if (T < at) return; const e = catchHead(); C.b = feed(catching(), lvl(), { x: C.bat.x, y: C.bat.y, z: C.bat.z }, { x: e.x, z: e.z, h: clamp(e.y, 1.1, 2) }, match.runs); state = 'cfly'; T = 0; trail.cut(C.b.p); sfx.bat(slips ? 0.2 : 0.95, slips ? 14 : 24, slips); if (!slips) sfx.cheer(0.3, 1); palmWas.forEach((q, i) => q.copy(palmNow[i]));
  }
  // On its way. The first hand it meets has it.
  const b = C.b, a = { ...b.p }; stepCatch(b, dt); ball.position.copy(b.p); ball.rotateX(-dt * 18); if (!slips) { const L = lvl(), show_ = L === 'rookie' || L === 'club' || (L === 'pro' && b.T - b.t < 1.7); landing.visible = show_ && b.t < b.T; landing.position.set(b.to.x, 0.03, b.to.z); }
  const both = palms.every(m => m.visible) && palmNow[0].distanceTo(palmNow[1]) < 0.34, size = palmSize(lvl(), both) + (renderer.xr.isPresenting ? 0 : 0.05); let best = 9, who = 0;
  if (both) { best = near(a, b.p, palmMid.copy(palmWas[0]).lerp(palmWas[1], 0.5), v1.copy(palmNow[0]).lerp(palmNow[1], 0.5)); who = 2; } palms.forEach((m, i) => { const d = m.visible ? near(a, b.p, palmWas[i], palmNow[i]) : 9; if (d < best) { best = d; who = i; } }); palmWas.forEach((q, i) => q.copy(palmNow[i]));
  if (!C.fumble && best < size) { caught(who === 2 ? palmNow[0].distanceTo(ball.position) < palmNow[1].distanceTo(ball.position) ? 0 : 1 : who, who === 2); return; }
  if (!C.fumble && best >= (C.close ?? 9) && C.close < size + 0.075) { C.fumble = true; const j = () => (Math.random() - 0.5) * 3; Object.assign(b.v, { x: b.v.x * 0.18 + j(), y: Math.abs(b.v.y) * 0.12 + 1, z: b.v.z * 0.18 + j() }); sfx.tap(); catchBuzz(who, 0.5, 60); } C.close = Math.min(C.close ?? 9, best); // it hit your fingers and popped out: going away again now, and it was that close
  if (b.p.y < 0.05 || (!C.fumble && b.t > b.T + (slips ? 0.22 : 0.5))) dropped();
}
const catchBuzz = (who, s, ms) => { if (!S.rumble) return; const f = S.rumble === 2 ? 1 : 0.55; hands.forEach(h => { if (h.src && (who === 2 || h.src.handedness === (who ? 'right' : 'left'))) motor(h, clamp(s * f, 0, 1), ms); }); if (!renderer.xr.isPresenting) shake([[s, ms]], 1); };
function caught(who, both) {
  C.held = who; C.two = both; state = 'done'; T = 0; landing.visible = false; sfx.glove(); catchBuzz(both ? 2 : who, 1, 110); match.add({ runs: 1 }); const n = match.held = (match.held || 0) + 1; match.streak = Math.max(match.streak || 0, n); const five = match.runs % 5 === 0; sfx.cheer(five ? 0.95 : 0.55, five ? 2.5 : 1.3); world.excite.value = five ? 0.9 : 0.5; if (five) sfx.team(); fielders.forEach(f => { if (f.role === 'field') f.setMode('cheer'); });
  show(five ? `${match.runs} catches!` : one(both ? ['Taken!', 'Safe hands!', 'Caught!'] : ['One hand!', 'What a grab!', 'One-hander!']), n > 2 ? `${n} in a row` : '', '#7df0ae', 1.3); if (five || odds(0.6)) tell(['catch'], { rank: five ? 2 : 1 }); drawScore(); after(1.25, afterBall);
}
function dropped() {
  state = 'done'; T = 0; landing.visible = false; match.held = 0; match.add({ wicket: true, how: 'c' }); const b = C.b; loose = b.p.y > 0.1 ? { p: { ...b.p }, v: { x: b.v.x, y: b.v.y, z: b.v.z } } : { p: { x: b.p.x, y: 0.05, z: b.p.z }, v: { x: b.v.x * 0.3, y: 1.4, z: b.v.z * 0.3 } }; const left = match.maxWickets - match.wickets;
  show('Dropped!', left > 0 ? `${left} left` : 'That was the last one', '#ff6b6b', 1.6); if (left <= 0 || odds(0.5)) tell(['drop'], { rank: left <= 0 ? 2 : 1 }); drawScore(); after(1.6, afterBall);
}
function holdCatch() { if (state === 'done' && C?.held !== undefined && catching()) { if (C.two) ball.position.copy(palmNow[0]).lerp(palmNow[1], 0.5); else ball.position.copy(palmNow[C.held]); } }
function catchBoard(t, box, W, H) {
  const m = match, best = S.bests[bestKey(game.mode, game.level)] || 0; box(0, 0, W, 118, '#14997a'); box(0, 118, W, 6, '#ffc93c'); t(game.f.name.toUpperCase(), 30, 62, 58, '#fff', 'left', 700, 900); t(P.LEVELS[game.level].name, 990, 62, 44, '#ffffffc0', 'right', 260, 700);
  t(String(m.runs), 300, H * 0.56, Math.min(300, H * 0.5), '#fff', 'center', 520, 900); t('caught', 300, H * 0.86, 54, '#c9d4f4', 'center', 400, 700); t('Drops', 640, H * 0.4, 54, '#c9d4f4', 'left', 200, 700); t([0, 1, 2].map(i => i < m.wickets ? '\u2715' : '\u2022').join('  '), 990, H * 0.4, 80, '#ff6b6b', 'right', 260, 900); t('In a row', 640, H * 0.58, 54, '#c9d4f4', 'left', 240, 700); t(String(m.held || 0), 990, H * 0.58, 76, '#fff', 'right', 200, 900); t('Best', 640, H * 0.76, 54, '#c9d4f4', 'left', 200, 700); t(String(Math.max(best, m.runs)), 990, H * 0.76, 76, '#ffc93c', 'right', 200, 900);
}

// ---------- bat ----------
const pose = { p: new THREE.Vector3(0, 1, -1), q: new THREE.Quaternion() }, prev = { p: pose.p.clone(), q: pose.q.clone() }, vel = new THREE.Vector3(), spin = new THREE.Vector3(); let batFresh = false;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v1 = new THREE.Vector3();
const swing = { t: 9, aim: 0, loft: 0, x: 0, y: 1.05 }, mouse = new THREE.Vector2();
const RY = new THREE.Quaternion().setFromAxisAngle(Y, Math.PI);
function mouseBat(dt) {
  swing.t += dt;
  const going = swing.t < 0.55, u = clamp(swing.t / 0.27, 0, 1), e = u * u * (3 - 2 * u);
  const idle = state === 'ball' || state === 'runup' ? -1.75 : 0.1;
  const phi = going ? -1.75 + 3.3 * e : THREE.MathUtils.damp(swing.phi ?? idle, idle, 9, dt); swing.phi = phi;
  if (!going) { swing.aim = clamp(-mouse.x, -1, 1) * 1.5; swing.loft = 0; }
  // The hands line up with the ball for you; timing and direction are yours.
  let at = D?.arrive; if (at && delivery?.bounced && delivery.v.z > 1) { const t = Math.max(0, (S.sz - 1.7 - delivery.p.z) / delivery.v.z); at = { x: delivery.p.x + delivery.v.x * t, y: Math.max(0.04, delivery.p.y + delivery.v.y * t - 4.9 * t * t) }; }
  const want = state === 'ball' && at ? { x: at.x, y: clamp(at.y + 0.5, 0.72, 1.9) } : { x: off() * (S.sx - 0.12), y: 0.86 };
  const k = 1 - Math.exp(-dt * 10); swing.x += (want.x - swing.x) * k; swing.y += (want.y - swing.y) * k;
  const fwd = going ? e * 0.45 : 0;
  pose.p.set(swing.x - Math.sin(swing.aim) * (fwd - 0.2), swing.y, S.sz - 1.35 - Math.cos(swing.aim) * (fwd - 0.2));
  const rot = a => new THREE.Quaternion().setFromAxisAngle(Y, swing.aim).multiply(qb.setFromAxisAngle(X, a));
  const r0 = rot(phi), r1 = rot(phi + swing.loft), down = new THREE.Vector3(0, P.BLADE.sweet, 0);
  pose.p.add(down.clone().applyQuaternion(r0)).sub(down.applyQuaternion(r1)); pose.q.copy(r1).multiply(RY);
}
addEventListener('pointermove', e => { mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); });
addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('pointerdown', e => { if (den?.on) return;
  if (renderer.xr.isPresenting) return; mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  if (menuOpen()) { ray.setFromCamera(mouse, camera); aimMenu(); clickMenu(); return; }
  if (state === 'replay') { endReplay(); return; } if (skipWait()) return; if (catching()) return;
  if (bowling()) { pcBowlDown(e.button); return; }
  if (swing.t > 0.6) { swing.t = 0; sfx.whoosh(12); swing.aim = -clamp(mouse.x, -1, 1) * 1.5; swing.loft = e.button === 2 ? 0.5 : 0; }
});
addEventListener('pointerup', () => pcBowlUp());
addEventListener('keydown', e => { if (e.target === $('name')) return; if (e.key === 'Escape') togglePause(); if (bowling() && '123456'.includes(e.key)) { const id = Object.keys(TRICKS[S.ball])[+e.key - 1]; if (id) setTrick(id); } if (bowling() && e.key.toLowerCase() === 's') swapBall(); });
let youFrom = 'play'; const pickYou = from => { youFrom = from; page = 'you'; };
const youUp = buildYou({ renderer, panel: menu, assets, kit: () => kitsFor(S.team, '', false, KITS).you, bat: buildBat(true), holds: () => S.bat, fetch: fetchHim, picked: () => castYou(), draw: () => { if (menuOpen()) drawMenu(); } });
function togglePause() { if (state === 'menu' || state === 'title') return; if (paused) { carryOn(); return; } paused = true; mid = ''; again = false; box.hush(); choosing = false; hover = -1; if (paused) { menuHere(); power = null; meter(0); hands.forEach(h => { h.hold = false; }); drawMenu(); } }

// ---------- controllers ----------
const ray = new THREE.Raycaster(); let batSource = null;
const lineG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -4)]);
const hands = [0, 1].map(i => {
  const c = renderer.xr.getController(i), grip = renderer.xr.getControllerGrip(i), h = { c, grip, src: null, was: [] };
  h.line = new THREE.Line(lineG, new THREE.LineBasicMaterial({ color: 0xffe08a })); c.add(h.line); rig.add(c, grip);
  c.addEventListener('connected', e => h.src = e.data); c.addEventListener('disconnected', () => { h.src = null; });
  c.addEventListener('selectstart', () => { if (den?.on) den.pull(); else if (menuOpen()) { aimFrom(h); clickMenu(); } else if (state === 'guard') takeGuard(h); else if (state === 'aim') { if (h === batHand()) h.hold = true; else nextMove(); } else if (state === 'ready') taps = 2; else if (state === 'replay') endReplay(); else skipWait(); });
  c.addEventListener('selectend', () => { if (h.hold && state === 'aim') letGo(h); h.hold = false; });
  return h;
});
// The side you bat and the controller you hold the bat with are separate: plenty of people bat left and are right-handed. Until one is picked, it follows the side.
const holder = () => S.ctrl || S.hand, batHand = () => hands.find(h => h.src?.handedness === holder()) || null;
const setSide = (side, ctrl) => { S.hand = side; S.ctrl = ctrl; S.twoRef = null; batFresh = false; place(); if (renderer.xr.isPresenting && !bowling()) recentre(false); save(); }; // the old grip was for the other hand
// What the hit feels like: one clean kick out of the middle, a duller thud away from it, a rattle off the edge. Harder swings kick harder.
function feel(c) {
  const k = clamp(0.55 + c.batSpeed / 22, 0.55, 1), play = list => { let t = 0; if (!renderer.xr.isPresenting) shake(list, k); for (const [s, ms, gap = 0] of list) { if (t) setTimeout(() => buzz(s * k, ms, true), t); else buzz(s * k, ms, true); t += ms + gap; } };
  if (c.edge || c.quality < 0.35) play([1, 0.7, 0.95, 0.6, 0.8, 0.45, 0.6, 0.3].map(s => [s, 20, 14]));
  else if (c.quality > 0.8) play([[1, 70, 12], [0.55, 60], [0.28, 70]]);
  else play([[0.9, 60], [0.6, 55], [0.38, 55], [0.2, 70]]);
}
// Browsers name the motor differently. `both` shakes the other hand as well when two hands are on the bat.
const motor = (h, s, ms) => { try { const g = h?.src?.gamepad, a = g?.hapticActuators?.[0], v = g?.vibrationActuator; if (a?.pulse) a.pulse(s, ms); else if (v?.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s }); } catch { /* no rumble */ } };
function buzz(s, ms, both) { if (!S.rumble) return; const f = S.rumble === 2 ? 1 : 0.5, h = batSource || batHand(); motor(h, clamp(s * f, 0, 1), Math.round(ms * (S.rumble === 2 ? 1.15 : 1))); if (both && inTwo()) motor(hands.find(q => q !== h && q.src), clamp(s * f * 0.7, 0, 1), ms); }
function shake(list, k) { if (S.rumble) try { navigator.vibrate?.(list.flatMap(([s, ms, gap = 0]) => [Math.round(ms * s * k), Math.round(gap + ms * (1 - s * k))])); } catch { /* not a phone */ } } // a phone buzzes in your hand
function aimFrom(h) { h.c.updateWorldMatrix(true, false); ray.ray.origin.setFromMatrixPosition(h.c.matrixWorld); ray.ray.direction.set(0, 0, -1).transformDirection(h.c.matrixWorld); aimMenu(); }
function aimMenu() { if (building) return true; menu.updateMatrixWorld(); const hit = ray.intersectObject(menu)[0]; let n = -1; if (hit) { const x = ptr.x = hit.uv.x * MW, y = ptr.y = (1 - hit.uv.y) * MH; n = buttons.findIndex(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); } hover = n; litUp(buttons[hover]); return !!hit; }
let building = '';
function clickMenu() { const b = buttons[hover]; if (!b || building) return; sfx.click(); b.fn(); if (menuOpen() && !building) drawMenu(); }
let rigEnd = null, settleIn = 0, pausedAway = false;
const toCrease = () => { S.sx = S.sz = 0; }; // you can shuffle about with the joystick, but whenever you come back in you start on the batter's line
// Shuffle about the crease: sx is towards the off side, sz towards your stumps, both from the usual spot. Once the bowler is on his way you can come right down the pitch to meet it.
let shuffled = 0, stance = null; const roam = { x: 0, z: 0 }, feet = { x: 0, z: 0 }; // where you were standing when he ran in; how far you have wandered in the field; how fast you are going
function shuffle(dx, dz, far = -2.2) {
  const x = clamp(S.sx + dx * off(), -0.7, 0.8), z = clamp(S.sz + dz, Math.min(S.sz, far), 0.45); glide((x - S.sx) * off(), z - S.sz); S.sx = x; S.sz = z; shuffled = 0.6;
}
function glide(mx, mz) { // you, your bat and the swing it is in the middle of all go together
  if (!renderer.xr.isPresenting) return; rig.position.x += mx; rig.position.z += mz; rig.updateMatrixWorld(true); const go = q => { q.x += mx; q.z += mz; };
  for (const q of [pose.p, prev.p, bat.position, steady.p, steady.rp]) go(q); for (const h of past) { go(h.p); go(h.a.p); }
}
const keys = new Set(); addEventListener('keydown', e => { if (e.key.startsWith('Arrow') && e.target !== $('name')) { keys.add(e.key); e.preventDefault(); } }); addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => keys.clear());
let pads = { x: 0, z: 0, turn: 0, all: { x: 0, z: 0 } }, turned = 0; // the thumbsticks, and how far you have turned yourself with one
function moveFeet(dt) {
  if (renderer.xr.isPresenting) { pads = readSticks(hands, batHand(), dt); if (pads.turn && !menuOpen() && !/^(runup|ball|aim|cfly|cthrow|replay)$/.test(state)) { turned += turnRig(rig, camera, pads.turn); batFresh = false; feet.x = feet.z = 0; } }
  if (shuffled > 0 && (shuffled -= dt) <= 0) save(); const hands_ = catching(), on = !menuOpen() && !bowling() && !watching() && (hands_ ? /^c(ready|throw|fly)$|done/ : /^(guard|ready|runup|ball|done|wait)$/).test(state);
  let x = 0, z = 0; if (on) { if (renderer.xr.isPresenting) { const c = hands_ ? 1 : Math.cos(turned), s = hands_ ? 0 : Math.sin(turned); x = pads.x * c + pads.z * s; z = pads.z * c - pads.x * s; } else { x = keys.has('ArrowRight') - keys.has('ArrowLeft'); z = keys.has('ArrowDown') - keys.has('ArrowUp'); } }
  // Nothing until the stick is really pushed, then the further the faster, and it takes a moment to get going and to stop.
  const m = Math.hypot(x, z), k = m < 0.01 ? 0 : Math.min(1, m) ** 1.4 / m, top = hands_ === 'high' ? 3.2 : hands_ ? 1.9 : 1.35, u = 1 - Math.exp(-dt * (k ? 11 : 16)); feet.x += (x * k * top - feet.x) * u; feet.z += (z * k * top - feet.z) * u; if (!k && Math.hypot(feet.x, feet.z) < 0.02) feet.x = feet.z = 0;
  if (!on) { feet.x = feet.z = 0; return; }
  if (hands_) { // the way you are looking is forward
    const f = v1.set(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(qa)), a = renderer.xr.isPresenting ? Math.atan2(-f.x, -f.z) : catchAt().yaw, mx = (feet.x * Math.cos(a) + feet.z * Math.sin(a)) * dt, mz = (feet.z * Math.cos(a) - feet.x * Math.sin(a)) * dt, lim = hands_ === 'high' ? 6 : 1.5, nx = clamp(roam.x + mx, -lim, lim), nz = clamp(roam.z + mz, -lim, lim);
    if (renderer.xr.isPresenting) { rig.position.x += nx - roam.x; rig.position.z += nz - roam.z; rig.updateMatrixWorld(true); } roam.x = nx; roam.z = nz; return;
  }
  const down = state === 'runup' || state === 'ball'; if (feet.x || feet.z) { if (k && (state === 'ready' || state === 'guard')) stance = null; shuffle(feet.x * dt, feet.z * dt, down ? -3.4 : -2.2); }
}
function recentre(turn = true) { // put the player's head at the batting crease, looking down the pitch (or just move them there, without turning the world)
  // Forward and up together give the way the head is turned, even when looking straight down at the bat.
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion); f.multiplyScalar(Math.max(0, u.y)).addScaledVector(u, -f.y); const yaw = Math.atan2(-f.x, -f.z);
  const b = bowling(), end = endOf(), c = end === 'slips' || end === 'high' ? catchAt() : null, fresh = turn || rigEnd !== end, a = fresh ? -yaw + (b || far() ? Math.PI : c ? c.yaw : 0) : rig.rotation.y; if (fresh) turned = 0; rig.rotation.y = a; const p = camera.position.clone().applyAxisAngle(Y, a); const w = far(), at = state !== 'menu'; rig.position.set((c ? c.x : b ? bowlX() : w ? farX() : off() * ((at ? S.sx : 0) - 0.45)) - p.x, 0, (c ? c.z : b ? -19.4 : w ? FAR : (at ? S.sz : 0) - 1.05) - p.z); rig.updateMatrixWorld(true); batFresh = false; rigEnd = end; roam.x = roam.z = 0;
}
const far = () => state !== 'menu' && watching(), farX = () => -off() * 2.9, FAR = -19; // batting together and off strike: up at the bowler's end, out of the way of the run-up
const endOf = () => bowling() ? 'bowl' : state !== 'menu' && catching() || (far() ? 'far' : 'bat'); // which place on the ground you are in
// ---- how the bat sits in the hand ----
// The bat is fixed to the controller and always sits the same way in it: along the way the front points, with the face to the bowler when you stand side-on.
// Only changing the side you bat, the controller you hold, or Bat lean in Settings moves it. Nothing is measured when you take guard.
const inHand = new THREE.Quaternion(), natural = new THREE.Quaternion();
const HANDLE = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 4), aimed = HANDLE.clone(); // where a controller's front points, seen from its handle: 45 degrees lower on every Quest
function gripPose(h, out) {
  h.grip.updateWorldMatrix(true, false); h.grip.matrixWorld.decompose(pose.p, out, v1);
  if (h.c.visible) { h.c.updateWorldMatrix(true, false); h.c.matrixWorld.decompose(v1, qb, v1); qb.premultiply(natural.copy(out).invert()); if (qb.angleTo(HANDLE) < 0.8) aimed.copy(qb); }
  natural.copy(aimed).multiply(qb.setFromAxisAngle(X, Math.PI / 2)).multiply(qb.setFromAxisAngle(Y, -off() * Math.PI / 2));
  inHand.copy(natural); if (realOn(h)) { inHand.fromArray(S.real.q); pose.p.add(v1.fromArray(S.real.p).applyQuaternion(out)); } // a real bat: exactly where it is, however the controller is strapped on
  inHand.multiply(qb.setFromAxisAngle(X, S.lean * Math.PI / 180)); return out;
}
function resetHands(h) { // two hands on the bat: note again where the second one is
  gripPose(h, qa); pose.q.copy(qa).multiply(inHand); if (!setTwo(h)) { show('Both hands on the bat', 'Then press the button again.', '#ffc93c', 1.6); return; } save(); buzz(0.6, 40); sfx.click(); batFresh = false;
}
function takeGuard(by) {
  if (catching()) { recentre(); sfx.click(); popup.visible = false; nextBall(); return; }
  const h = batHand(), side = by?.src?.handedness;
  if (by !== h && !realOn() && (!S.two || !h) && (side === 'left' || side === 'right')) { // the bat goes to whichever controller you pull the trigger on
    setSide(S.hand, side); buzz(0.3, 25); sfx.click(); show(`${bowling() ? 'Ball' : 'Bat'} in your ${side} hand`, 'Pull the trigger again to start.', '#ffc93c', 1e9); return;
  }
  if (!h) { show('Pick up your bat', `Use your ${holder()} controller`, '#ffc93c', 1e9); return; }
  if (bowling()) { recentre(); sfx.click(); popup.visible = false; nextBall(); return; }
  gripPose(h, qa); pose.q.copy(qa).multiply(inHand); if (!setTwo(h)) { show('Both hands on the bat', 'Put your other controller next to the first on the handle, then pull the trigger.', '#ffc93c', 1e9); return; }
  save(); recentre(false); buzz(0.5, 30); sfx.click(); popup.visible = false; nextBall();
}
// Steadies the small shakes of the tracking when the bat is still, and gets out of the way as soon as it moves.
const steady = { p: new THREE.Vector3(), q: new THREE.Quaternion(), rp: new THREE.Vector3(), rq: new THREE.Quaternion(), fresh: false };
function steadyHand(p, q, dt) {
  if (!steady.fresh || !batFresh) { steady.p.copy(p); steady.q.copy(q); steady.fresh = true; }
  else {
    const mv = p.distanceTo(steady.rp) / dt, tn = q.angleTo(steady.rq) / dt, k = hz => 1 - Math.exp(-2 * Math.PI * hz * dt);
    steady.p.lerp(p, k(7 + mv * 45)); steady.q.slerp(q, k(7 + tn * 14));
  }
  steady.rp.copy(p); steady.rq.copy(q); p.copy(steady.p); q.copy(steady.q);
}
// Two hands: the other controller sits on the handle too, and the line between them helps to steer the blade.
const other = new THREE.Vector3(), refV = new THREE.Vector3(); let twoMix = 0;
function otherHand(h) { // from the bat hand to the other one, or null if it is not on the bat
  const o = hands.find(x => x !== h && x.src && x.grip.visible); if (!o) return null; o.grip.updateWorldMatrix(true, false); other.setFromMatrixPosition(o.grip.matrixWorld).sub(pose.p); const l = other.length(); return l > 0.03 && l < 0.4 ? other : null;
}
const inTwo = () => S.two && !realOn();
function setTwo(h) { const o = inTwo() && otherHand(h); S.twoRef = o ? o.clone().applyQuaternion(qb.copy(pose.q).invert()).toArray() : null; return !inTwo() || !!o; }
function twoHands(h, dt) {
  const o = inTwo() && S.twoRef && otherHand(h); refV.fromArray(S.twoRef || [0, 1, 0]); const l = refV.length(), far = o ? Math.abs(o.length() - l) : 1; // the grip has come apart
  twoMix += ((far < 0.12 ? 0.65 : 0) - twoMix) * (1 - Math.exp(-dt * 14)); if (!o || twoMix < 0.01) return;
  refV.normalize().applyQuaternion(pose.q); qb.setFromUnitVectors(refV, o.normalize()); if (2 * Math.acos(Math.min(1, Math.abs(qb.w))) > 0.9) return;
  qa.identity().slerp(qb, twoMix); pose.q.premultiply(qa);
}
let lost = 9;
function xrBat(dt) {
  batSource = batHand();
  if (batSource && batSource.grip.visible) { gripPose(batSource, qa); lost = 0; steadyHand(pose.p, qa, dt); pose.q.copy(qa).multiply(inHand); if (state !== 'guard') twoHands(batSource, dt); bat.visible = !menuOpen() && !bowling() && !catching(); if (bowling()) track(batSource, dt); }
  else if ((lost += dt) < 0.2 && batFresh && bat.visible) { // out of the cameras' sight for a moment, usually behind you: let the swing carry on
    pose.p.addScaledVector(vel, dt); const w = spin.length(); if (w > 0.01) pose.q.premultiply(qb.setFromAxisAngle(v1.copy(spin).divideScalar(w), w * dt)); steady.fresh = false;
  } else { bat.visible = false; batFresh = false; }
  let any = false;
  for (const h of hands) {
    h.line.visible = menuOpen() && !!h.src; if (h.line.visible && !any) any = false;
    const b = h.src?.gamepad?.buttons; if (!b) continue;
    const down = i => { const p = !!b[i]?.pressed, r = p && !h.was[i]; h.was[i] = p; return r; };
    if (down(5)) togglePause(); if (down(4) && !menuOpen()) { if (state === 'aim') swapBall(); else if (game?.mode === 'pick' && !(inTwo() && h === batSource)) { togglePause(); choosing = true; drawMenu(); } else if (inTwo() && h === batSource && !bowling() && ['ready', 'done'].includes(state)) resetHands(h); } if (down(3)) { recentre(); if (!menuOpen() && state !== 'guard') toGuard(); }
  }
  if (menuOpen()) for (const h of hands) if (h.src && (aimFrom(h), hover >= 0)) break;
}
const past = [], pushV = new THREE.Vector3(); let tapUp = false, taps = 0, peak = 0, scrape = 0;
const tapping = () => renderer.xr.isPresenting && (!net || team()); // with a mouse, or against a friend, the ball just comes
let swish = 0; // when the bat last whistled through the air
function trackBat(dt) {
  // The turf is solid: the bat rests and slides on it, however low the hand goes.
  const held = bat.visible, low = held ? P.batLow(pose.p, pose.q, BATS[batNow()]) : 1, lift = Math.max(0, 0.004 - low); pose.p.y += lift;
  if (renderer.xr.isPresenting && held) {
    // Two taps on the ground call for the next ball. The bat has to come up between them; a headset's floor can be a little out, so near enough counts.
    if (low > 0.085) tapUp = true; else if (low < 0.045 && tapUp) { tapUp = false; buzz(0.5, 30); sfx.tap(); if (state === 'ready') taps++; }
    else if (lift > 0 && (scrape -= dt) < 0 && Math.hypot(vel.x, vel.z) > 0.8) { scrape = 0.06; buzz(0.12, 20); }
  }
  if (!batFresh) { prev.p.copy(pose.p); prev.q.copy(pose.q); vel.set(0, 0, 0); spin.set(0, 0, 0); batFresh = true; past.length = 0; peak = 0; }
  if (dt > 0) {
    const s = Math.min(1, dt / 0.014) * 0.75; vel.lerp(v1.subVectors(pose.p, prev.p).divideScalar(dt), s); if (vel.length() > 25) vel.setLength(25);
    const dq = pose.q.clone().multiply(qb.copy(prev.q).invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
    const sn = Math.hypot(dq.x, dq.y, dq.z), a = 2 * Math.atan2(sn, dq.w); v1.set(dq.x, dq.y, dq.z).multiplyScalar(sn > 1e-6 ? a / sn / dt : 0); spin.lerp(v1, s); if (spin.length() > 45) spin.setLength(45);
  }
  // Remember the last tenth of a second of the swing, so a slightly early one still connects, and at its best speed.
  pushV.set(0, P.BLADE.sweet, 0).applyQuaternion(pose.q); pushV.crossVectors(spin, pushV).add(vel); const speed = pushV.length(); if (renderer.xr.isPresenting && held && speed > 9 && time - swish > 0.6 && ['runup', 'ball', 'ready'].includes(state)) { swish = time; sfx.whoosh(speed * 1.3); } if (held) timing.note(time, speed); peak = Math.max(speed, peak * Math.exp(-dt / 0.07));
  past.unshift({ p: pose.p.clone(), q: pose.q.clone(), a: { p: prev.p.clone(), q: prev.q.clone() }, v: vel.clone(), w: spin.clone(), speed, back: pushV.z > speed * 0.4, dt, t: time }); if (past.length > 14) past.pop();
  bat.position.copy(pose.p); bat.quaternion.copy(pose.q);
  if (kick.t < 0.4) { kick.t += dt; const e = Math.exp(-kick.t / 0.055) * Math.min(1, kick.t / 0.012); bat.quaternion.multiply(qb.setFromAxisAngle(X, 0.16 * kick.back * e)).multiply(qb.setFromAxisAngle(Y, 0.5 * kick.twist * e)); }
  // The glove is the hand you hold it with, and stays the way your hand really is. Batting left with the right hand (or the reverse), the back of that hand faces the bowler.
  const glove = bat.userData.gloves, cross = holder() !== S.hand; glove.scale.x = holder() === 'right' ? 1 : -1; let twist = 0;
  if (renderer.xr.isPresenting && !realOn()) { qb.copy(inHand).invert().multiply(natural); twist = clamp(2 * Math.atan2(qb.y * Math.sign(qb.w || 1), Math.abs(qb.w)), -1.3, 1.3); } glove.rotation.y = twist + (cross ? Math.PI : 0);
}

// Bentley's 2nd Gen only: its hits blaze purple and blue, and every six gets fireworks.
const signature = () => batNow() === 'bentley2' && !bowling() && (state === 'play' || state === 'done') && !!hitInfo;
// Hartley V2 and the 2nd Gen: three sixes in a row and the bat is on fire for the next over.
const fire = { of: null, bat: '', row: 0, balls: 0 }, onFire = () => fire.balls > 0 && fire.of === match && fire.bat === batNow() && !bowling();
// Only the 2nd Gen goes giant while it is on fire.
const giant = () => batNow() === 'bentley2';
function stoke(r) { const id = batNow(); if (bowling() || inCareer() || !BATS[id]?.fires) return ''; if (fire.of !== match || fire.bat !== id) Object.assign(fire, { of: match, bat: id, row: 0, balls: 0 }); if (r.wide) return ''; if (fire.balls) fire.balls--; fire.row = r.runs === 6 ? fire.row + 1 : 0; if (fire.row < 3 || fire.balls) return ''; fire.row = 0; fire.balls = 6; return giant() ? 'GIANT MODE for the next over!' : `${BATS[id].name} is ON FIRE for the next over!`; }
// In career every bat plays fair: no super spot, no out-of-the-ground shot, no catching fire.
const batKind = () => { const b = hot(rawBat()); return inCareer() ? { ...b, boost: 0, spot: false } : b; }, hot = b => (onFire() && giant() ? { ...b, w: b.w * 1.4, len: b.len * 1.06, sweet: b.sweet * 1.5, power: b.power * 1.1, boost: b.boost * 1.06 } : onFire() ? { ...b, power: b.power * 1.1, sweet: b.sweet * 1.35, boost: (b.boost || 1) * 1.06 } : b);
// White fire licking off Hartley V2's blade while it is hot.
let blaze = null;
function flames(on) {
  if (!blaze) { if (!on) return; const map = tex(128, 256, g => { // three ragged tongues of white fire
      const tongue = (x, top, w, bend, col, blur) => { g.shadowColor = '#9fd0ff'; g.shadowBlur = blur; g.fillStyle = col; g.beginPath(); g.moveTo(x + bend, top); g.bezierCurveTo(x - bend, top + 60, x + w, 150, x + w * 0.8, 205); g.bezierCurveTo(x + w * 0.5, 250, x - w * 0.5, 250, x - w * 0.8, 205); g.bezierCurveTo(x - w, 160, x + bend * 0.5, top + 80, x + bend, top); g.fill(); };
      tongue(40, 80, 24, -14, 'rgba(190,220,255,.8)', 14); tongue(90, 60, 24, 16, 'rgba(190,220,255,.8)', 14); tongue(64, 8, 40, 18, 'rgba(225,240,255,.95)', 18); tongue(64, 90, 22, -8, '#ffffff', 10); });
    blaze = Array.from({ length: 34 }, () => { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); f.frustumCulled = false; bat.add(f); return f; }); }
  const L = P.BLADE.yTop - P.BLADE.yBot + 0.08;
  blaze.forEach((f, i) => { f.visible = on; if (!on) return; const t = (time * (2.6 + (i % 5) * 0.23) + i * 0.618) % 1, k = Math.sin(Math.min(1, t * 1.4) * Math.PI / 2), side = i % 2 ? 1 : -1; f.position.set(side * (0.052 + 0.02 * t + 0.008 * Math.sin(time * 17 + i)), P.BLADE.yTop - ((i * 0.618) % 1) * L * 1.08 + t * 0.13, Math.sin(i * 2.7) * 0.03); f.scale.set((0.055 + 0.03 * k) * (1 - t * 0.6) * (i % 3 ? 1 : -1), 0.1 + 0.11 * k, 1); f.material.rotation = -side * 0.22 + 0.15 * Math.sin(time * 11 + i * 2); f.material.opacity = Math.min(1, 1.5 * (1 - t)); });
}
const rawBat = () => { const b = BATS[batNow()]; if (/sixes|express|spinweb|boundary/.test(game?.mode)) return { ...b, sweet: b.sweet * 0.7, power: b.power * 0.9 }; /* you have to middle it */ if (!inCareer()) return b; const q = myGear(D?.kind), k = careerBat(b), mates = game.part && match?.partner ? E.hearts(S.career.pals[match.partner.n]?.b || 0) : 0; return { ...b, power: k.power * q.power, sweet: k.sweet * q.sweet * (1 + 0.012 * mates) }; /* you bat a touch better with a good mate at the other end */ };
function meet(a, b, va, dt) {
  const L = P.LEVELS[lvl()], kind = batKind(), boost = clamp(peak / Math.max(past[0]?.speed || 1, 1), 1, 1 + L.guide * 0.6) * (!renderer.xr.isPresenting && swing.loft ? 1.45 : 1) , fast = past[0]?.speed > 4;
  const c = P.batContact(a, b, va, prev, pose, fast ? vel.clone().multiplyScalar(boost) : vel, fast ? spin.clone().multiplyScalar(boost) : spin, dt, lvl(), kind); if (c) return c;
  for (let i = 1; i < past.length; i++) { const h = past[i]; if (time - h.t > L.early) break; if (h.speed < 5 || h.back) continue; const e = P.batContact(a, b, va, h.a, h, h.v, h.w, h.dt, lvl(), kind); if (e && !e.edge) return e; }
  return null;
}

// ---------- friends ----------
// The batter's headset decides what happened and keeps the score; the bowler's follows it.
let net = null, room = { code: '', typed: '', note: '' };
const ghost = new THREE.Group(), ghostBat = buildBat(); { // your friend: head, body and hand, wherever theirs really are
  const skin = new THREE.MeshLambertMaterial({ color: 0xb98660 }), shirt = new THREE.MeshLambertMaterial({ color: 0xd32b3a }), cap = new THREE.MeshLambertMaterial({ color: 0x7c1720 });
  ghost.head = new THREE.Group(); ghost.head.add(new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16).scale(0.86, 1.15, 1), skin), new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 10, 0, 7, 0, 1.45).translate(0, 0.025, 0), cap), new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20).scale(0.9, 1, 1).translate(0, 0.045, -0.09), cap));
  ghost.body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 6, 16).scale(1.15, 1, 0.72), shirt); ghost.hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), skin); ghost.add(ghost.head, ghost.body, ghost.hand); ghost.traverse(m => { m.castShadow = true; m.frustumCulled = false; }); ghost.visible = ghostBat.visible = false; scene.add(ghost, ghostBat);
}
const pals = { bat: Object.assign(new Body(squad, K.foe), { kind: 'batter' }), ball: Object.assign(new Body(squad, K.foe, 'fielder1'), { kind: 'fielder1' }) }, hidePals = () => { pals.bat.p.show(false); pals.ball.p.show(false); };
function leaveNet() { if (!net && !room.link) return; const l = (net || room).link; net?.voice?.close(); net = null; room = { code: '', typed: '', note: '' }; l?.close(); ghost.visible = ghostBat.visible = false; hidePals(); if (/versus|team/.test(game?.mode)) { game = null; match = null; look = ''; dress(); } }
const mate = () => net?.pal || room.pal || (room.quick ? 'Your opponent' : 'Your friend'), mateIn = () => mate().replace(/^Your/, 'your'); // what to call them
const backTo = () => (game?.drill || game?.look ? (goTab(game.drill ? 'nets' : 'club'), 'career') : game?.comp ? (compKind = game.comp, 'comp') : game?.career ? 'career' : game?.mode === 'show' ? 'showdown' : /campaign|daily/.test(game?.mode) ? game.mode : game?.tour !== undefined ? 'tour' : net || room.link ? 'friends' : 'play'); // the page a match was started from
// o: { quick } looks for anybody, { tour, pal } is a tournament match both of you know about
function connect(host, code, o = {}) {
  room = { code, typed: '', note: o.wide ? 'Looking in other regions too. Expect some lag.' : o.quick ? 'Looking for a player' : host ? `Waiting for ${o.pal || 'your friend'}` : 'Connecting', host, ...o }; const me = room; let begun = false; const go = () => { if (net?.link === me.link && host && !begun) { begun = true; netStart(); } };
  const on = {
    wait: () => { me.note = o.wide ? 'Waiting for someone from any region. Expect some lag.' : o.quick ? 'Nobody is waiting yet. You are first in line.' : me.note; if (menuOpen()) drawMenu(); },
    open: h => { if (o.quick) me.host = host = h; net = { host, link: me.link, send: m => me.link.send(m), owner: false, peer: null, ready: false, since: 0, pal: o.pal || '' }; me.note = 'Connected'; if (!o.quick && canTalk()) { net.voice = openVoice(net.send, host, { change: relook }); net.voice.volume(S.hear); talkOn(); } if (host) setTimeout(go, 1500); else { net.send({ k: 'hi', n: o.quick ? '' : cleanName(S.name) }); if (menuOpen()) drawMenu(); } if (o.quick) sfx.cheer(0.5, 1); },
    message: m => { try { if (net && m.k === 'hi') { net.pal ||= cleanName(m.n); go(); } else if (m.k === 'vc') net?.voice?.hear(m); else if (net) netMessage(m); } catch (e) { console.error(e); } },
    closed: me.drop = why => {
      if (room !== me) return; const was = net, ended = was && game?.over && result?.end && state === 'menu'; if (why === 'left') why = `${mate()} left.`; net?.voice?.close(); net = null; me.link.close(); room = { code: '', typed: '', note: why }; ghost.visible = ghostBat.visible = false; hidePals(); if (o.tour !== undefined) tourNote = why;
      if (was && !ended) { paused = false; result = null; popup.visible = false; timers = []; game = match = null; look = ''; dress(S.mode); page = o.tour !== undefined ? 'tour' : 'friends'; toMenu(); } else if (menuOpen()) drawMenu(); // if the match was already over, leave the result up
    },
  };
  if (o.quick && !o.wide) setTimeout(() => { if (room === me && !net) { me.offer = true; if (menuOpen()) drawMenu(); } }, 60000); // nobody near by: ask before going further
  me.link = o.quick ? findMatch(S.together ? 'team' : 'versus', on, o.wide) : openLink(host, code, on, o.tour !== undefined);
}
// Voice chat, with friends only: never with a stranger from Find a player. Off until you turn it on.
let talkNote = ''; const relook = () => { if (menuOpen()) drawMenu(); }; const HEAR = [[1, 'loud'], [0.4, 'quiet'], [0, 'off']], hearing = () => HEAR.find(h => h[0] === S.hear) || HEAR[0];
async function talkOn() { const v = net?.voice; if (!v || !S.talk) return; if (await micAllowed() !== 'granted' && renderer.xr.isPresenting) { talkNote = 'Microphone not allowed yet'; relook(); return; } await v.speak(true); } // asking from inside VR can throw you out of it
async function setTalk(yes) {
  talkNote = ''; if (yes && !S.talk) { const ok = await micAllowed(); if (ok !== 'granted' && renderer.xr.isPresenting) { talkNote = ok === 'denied' ? 'The microphone is blocked. Allow it in the browser\'s site settings.' : 'Turn it on from the web page first, before you go into VR.'; relook(); return; } talkNote = await askMic(); if (talkNote) { relook(); talkButton(); return; } }
  S.talk = yes; save(); if (net?.voice) { if (yes) await net.voice.speak(true); else net.voice.speak(false); } talkButton(); relook();
}
const talkButton = () => { $('talk').hidden = !canTalk(); $('talk').textContent = `Voice chat with friends: ${S.talk ? 'on' : 'off'}`; $('talk').setAttribute('aria-pressed', S.talk); $('talknote').textContent = talkNote || (S.talk ? 'Only in rooms and tournaments with friends. Never with strangers.' : ''); };
const lips = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(128, 128, g => { g.fillStyle = 'rgba(11,20,48,.85)'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = '#7df0ae'; g.beginPath(); g.roundRect(26, 50, 18, 28, 4); g.moveTo(40, 50); g.lineTo(64, 30); g.lineTo(64, 98); g.lineTo(40, 78); g.fill(); g.strokeStyle = '#7df0ae'; g.lineWidth = 9; g.lineCap = 'round'; for (const q of [20, 38]) { g.beginPath(); g.arc(66, 64, q, -0.8, 0.8); g.stroke(); } }), transparent: true, depthWrite: false })); lips.scale.setScalar(0.2); lips.renderOrder = 7; lips.visible = false; scene.add(lips);
function talkTick(dt, seen) { const on = !!net?.voice?.talking(dt); sfx.duck(on); lips.visible = on && seen && state !== 'replay'; if (lips.visible) lips.position.copy(ghost.head.position).setY(ghost.head.position.y + 0.36 + Math.sin(time * 9) * 0.008); }
// Batting together: you each own one end. The one on strike plays the ball and the other headset follows, standing at the bowler's end like any other partner. An odd run swaps you, and so does the end of an over.
let stood = null; const ballNo = () => match.balls + match.extras + 1;
function stand() { const k = `${watching()},${off()}`; if (k === stood) return; stood = k; if (renderer.xr.isPresenting) recentre(false); boards(); if (match.balls || !watching()) show(watching() ? `${mate()} is on strike` : 'You are on strike', match.balls ? 'You swapped ends' : '', '#ffc93c', 1.6); }
const OVERS = [1, 2, 5, 10, 20], isOver = n => OVERS.includes(+n);
function netStart() {
  const t = room.tour !== undefined && S.tour, o = t ? { level: t.level, ground: t.ground, play: 'versus', overs: t.overs, gold: t.gold, tour: room.tour } : { level: S.level, ground: S.ground, play: S.together ? 'team' : 'versus', overs: isOver(S.overs) || (S.together && (S.overs === 50 || S.overs === 'test')) ? S.overs : 2, gold: S.gold && !S.together };
  if (o.play === 'team') { o.target = Math.round((o.overs === 'test' ? 30 * 3 : o.overs * P.LEVELS[S.level].rpo) * rnd(0.9, 1.2)) + 1; o.foe = one(TEAMS); o.types = P.mixAttack(); } o.sides = room.quick ? ['', ''] : [cleanName(S.name), net.pal]; net.send({ k: 'start', ...o }); netBegin(o, true); }
function netBegin(o, first) {
  wipeBat(); if (!P.LEVELS[o.level] || !GROUNDS[o.ground]) return; paused = false; result = null; net.ready = false; net.told = 0; stood = null; const test = o.play === 'team' && o.overs === 'test', n = test ? 30 : isOver(o.overs) || (o.play === 'team' && o.overs === 50) ? +o.overs : 2, me = S.name || 'You', sides = [0, 1].map(i => cleanName(o.sides?.[i])); net.pal ||= sides[first ? 1 : 0];
  const g = room.tour !== undefined && S.tour?.games[room.tour]; toCrease();
  if (o.play === 'team') { if (!TEAMS.includes(o.foe) || !(o.target > 0 && o.target < 999)) return; game = new Game('team', o.level, 'all', 'bat', { foe: o.foe, goal: o.target | 0, types: (Array.isArray(o.types) ? o.types : []).filter(t => P.STYLES[t]).concat(['fast', 'off', 'swing', 'leg', 'medium']).slice(0, 5), pair: first ? [me, mate()] : [mate(), me], ground: o.ground, opt: test ? { balls: 180, wickets: 10, rpb: 0.6, pw: 0.02, white: true, day: true } : { ...lengthOf(n), wickets: 10 } }); }
  else game = new Game('versus', o.level, 'all', 'both', { foe: mate(), person: true, sides, youFirst: first, home: first, ground: o.ground, opt: lengthOf(n, !!o.gold), ...(g ? { tour: room.tour, tid: S.tour.id, mySide: first ? 'a' : 'b', tie: canTie(S.tour, g) } : {}) }); toGround(o.ground); last = { speed: '', name: '' }; caption = ''; begin(game.start());
}
function netBall() {
  if (team()) { netWait(`${mate()} is on strike`); net.send({ k: 'ready', side: S.hand === 'right' ? 1 : -1, n: ballNo() }); return; }
  net.owner = !bowling(); bat.visible = net.owner; if (!net.owner) { bowler.show(false); striker.show(false); if (net.ready) { net.ready = false; bowlReady(); striker.show(false); } else netWait('Waiting for the batter'); }
  else { netWait('Watch the bowler'); bowler.show(false); striker.show(false); net.send({ k: 'ready', side: off() }); }
}
function netWait(t) {
  timers = []; path = plan = hitInfo = carry = delivery = D = shotPlan = null; mark.visible = false; trail.cut(); ball.visible = false; world.stumps.forEach(s => s.reset()); T = 0; state = 'wait'; swing.t = 9; aimRing.visible = false; gateMesh.visible = false; gate = null;
  names(); for (const f of [...fielders, umpire]) if (f !== bowler) goHome(f, 6); if (match.balls === 0) show(t, '', '#ffc93c', 2.5); drawScore();
}
function netAfterBall() { if (match.done) endInnings(); else nextBall(); }
const V3 = a => { if (!Array.isArray(a) || a.length < 3 || a.some(n => !Number.isFinite(n))) throw Error('Bad message'); return a; }, xyz = o => { V3([o.x, o.y, o.z]); return new THREE.Vector3(o.x, o.y, o.z); };
function netMessage(m) {
  if (m.k === 'p') { net.peer = { h: V3(m.h), hq: V3(m.hq), a: V3(m.a), aq: V3(m.aq), bat: BATS[m.bat] ? m.bat : '', who: String(m.who || '') }; net.hand = m.side === -1 ? -1 : 1; net.since = 0; }
  else if (m.k === 'start') { if (!net.host) netBegin(m, false); }
  else if (m.k === 'ready' && team()) net.told = Math.max(net.told, m.n | 0);
  else if (m.k === 'ready') { net.side = m.side === -1 ? -1 : 1; if (state === 'wait' && bowling()) { bowlReady(); striker.show(false); } else net.ready = true; }
  else if (m.k === 'bowl') {
    if (watching() && ['runup', 'ball', 'play', 'field', 'done'].includes(state)) netWait(''); // they took guard again
    if (!bowling() && state === 'wait') {
      const d = m.D; D = { kind: d.kind === 'spin' ? 'spin' : 'pace', name: String(d.name).slice(0, 24), wide: !!d.wide }; for (const k of ['speed', 'length', 'line', 'turn', 'swing', 'keep']) { V3([d[k], 0, 0]); D[k] = d[k]; } D.lift = clamp(+d.lift || 1, 0.5, 1.5); D.dip = clamp(+d.dip || 0, 0, 4); D.left = !!d.left; D.round = !!d.round; if (team()) { bowler.mirror(D.left); umpire.home.x = -Math.sign(action(D).x) * 0.9; } D.release = xyz(d.release); D.vel = xyz(d.vel); D.arrive = { ...xyz({ x: d.arrive.x, y: d.arrive.y, z: 0 }), t: +d.arrive.t || 1 };
      (m.F || []).slice(0, 10).forEach((q, i) => { V3([q[0], q[1], 0]); fielders[i].home = { x: q[0], z: q[1] }; Object.assign(fielders[i].pos, fielders[i].home); }); fielders.forEach(f => { if (f.role === 'field') f.setMode('ready'); }); keeper.setMode('squat'); popup.visible = false;
      if (m.run) { bowler.show(true); const st = action(D); bowler.bowl(-st.time * m.run, st); T = -st.time * clamp(+m.run, 0, 1); state = 'runup'; } else release(0);
    }
  } else if (m.k === 'hit') {
    if ((bowling() || watching()) && ['ball', 'done', 'runup'].includes(state)) { const c = m.c, p = m.plan; delivery = delivery || {}; onHit({ soft: true, p: xyz(c.p), v: xyz(c.v), quality: +c.quality, edge: !!c.edge, safe: !!c.safe, spin: c.spin ? xyz(c.spin) : null, batSpeed: +c.batSpeed || 0, plan: p && { ...p, fielder: p.fielder === undefined ? undefined : clamp(p.fielder | 0, 0, 10), i: clamp(p.i | 0, 0, 1e4), runs: clamp(p.runs | 0, 0, 6), per: clamp(+p.per || 2, 0.5, 9), home: clamp(+p.home || 1, 0, 20) } }); }
  } else if (m.k === 'score' && (bowling() || watching())) {
    const q = m.r || {}, big = String(m.big).slice(0, 40); if (R) R.over = true; if (/^(Bowled|Hit wicket)/.test(big)) { world.stumps[0].smash({ z: 8 }); sfx.stumps(); }
    net.owner = true; const send = net.send; net.send = () => {}; finish({ runs: clamp(q.runs | 0, 0, 6), wicket: !!q.wicket, wide: !!q.wide, runout: !!q.runout, how: String(q.how || '').slice(0, 8), by: clamp(q.by | 0, 0, 10), carry: +q.carry || 0 }, big, String(m.small).slice(0, 80), /^#[0-9a-f]{3,6}$/i.test(m.color) ? m.color : '#fff', clamp(+m.wait || 2, 1, 4)); net.send = send; net.owner = false;
  }
}
let poseT = 0; const gp = new THREE.Vector3(), gq = new THREE.Quaternion();
function netTick(dt) {
  hubTick(dt); if (!net) { if (lips.visible) lips.visible = false; sfx.duck(false); return; } const gap = net.since; net.since += dt; if (gap <= 5 && net.since > 5) show(`Waiting for ${mateIn()}`, 'They may have taken the headset off', '#ffc93c', 20); if (net.since > 45) { room.drop('left'); return; }
  const xr = renderer.xr.isPresenting, playing = /versus|team/.test(game?.mode) && state !== 'menu', w = watching();
  if ((poseT += dt) > 0.05) { poseT = 0; camera.matrixWorld.decompose(gp, gq, v1); const b = bowling(), h = xr ? gp.toArray() : b ? [bowlX(), 1.72, -19.6] : w ? [farX(), 1.68, FAR] : [-0.35 * off(), 1.68, -0.9], hq = xr ? gq.toArray() : b || w ? [0, 1, 0, 0] : [0, 0, 0, 1], t = trackLog.at(-1); net.send({ k: 'p', h, hq, a: b ? (xr && t ? t.p.toArray() : [0.85, 1.1, -19.4]) : w && !xr ? [farX() + 0.12, 0.95, FAR + 0.42] : pose.p.toArray(), aq: b ? [0, 0, 0, 1] : w && !xr ? [1, 0, 0, 0] : pose.q.toArray(), bat: b ? '' : S.bat, who: myWho(), side: S.hand === 'right' ? 1 : -1 }); }
  const q = net.peer; const seen = playing && !!q && (team() || bowling() || !bowler.root.visible); ghostBat.visible = seen && !!q.bat; ghost.visible = false; if (seen) friendAs(q.bat ? 'bat' : 'ball', q.who); pals.bat.p.show(ghostBat.visible); pals.ball.p.show(seen && !q.bat); talkTick(dt, seen); if (!q) return; const k = 1 - Math.exp(-dt * 18);
  ghost.head.position.lerp(gp.fromArray(q.h), k); ghost.head.quaternion.slerp(gq.fromArray(q.hq), k); ghost.body.position.copy(ghost.head.position); ghost.body.position.y -= 0.56; ghost.hand.position.lerp(gp.fromArray(q.a), k); ghost.hand.visible = !q.bat; if (q.bat) { ghostBat.userData.set(q.bat); ghostBat.position.copy(ghost.hand.position); ghostBat.quaternion.slerp(gq.fromArray(q.aq), k); }
  if (!seen) return; const kit = kits(); if (q.bat) { ghostBat.userData.gloves.visible = false; if (pals.bat.p.asked !== (team() ? kit.you : kit.foe)) pals.bat.p.kit(team() ? kit.you : kit.foe); pals.bat.pose(ghost.head.position, ghostBat, net.hand < 0, ball.visible ? ball.position : null, team() && ghost.head.position.z < -10 ? -1 : 1); } else { v1.set(0, 0, 1).applyQuaternion(ghost.head.quaternion); pals.ball.reachFor(ghost.head.position, ghost.hand.position, Math.atan2(-v1.x, -v1.z)); }
}
function friendsPage(text, btn, row) {
  if (room.link && room.tour === undefined) {
    text(room.quick ? 'Finding a player' : 'Play a friend', 44, 170, 60, '#fff', 900, 900); if (room.quick) ['Stay here, or have a hit in the nets. The match starts by itself', 'as soon as somebody turns up. They never see your name.'].forEach((l, i) => text(l, 44, 300 + i * 52, 38)); else { text(room.host ? 'Tell your friend this code' : 'Joining room', 44, 250, 38); text(room.code, 44, 390, 180, '#ffc93c', 900, 900); }
    text(room.note, 44, 530, 40, '#fff'); if (room.offer) { text('Nobody near you yet. Try other regions too? There will most likely be delay or lag.', 44, 610, 32, '#ffc93c'); btn(44, 650, 640, 100, 'Yes, try other regions', 0, () => { leaveNet(); connect(false, '', { quick: true, wide: true }); }, 1, 40); } if (!room.quick && canTalk()) { btn(44, 600, 500, 84, `Voice chat: ${S.talk ? 'on' : 'off'}`, S.talk, () => setTalk(!S.talk), 0, 36); text(talkNote, 568, 642, 28, '#ffc93c', 820); } btn(44, 800, 500, 104, 'Cancel', 0, () => { leaveNet(); }); if (room.host || room.quick) btn(568, 800, MW - 612, 104, 'Bat in the nets while you wait', 0, () => launch(new Game('nets', S.level, 'all', 'bat', { player: S.name }), S.ground), 1, 44); return;
  }
  row(134, 'Game', [[false, 'Against each other'], [true, 'Bat together']], S.together, v => { S.together = v; }); row(210, 'Overs', S.together ? [[2, '2'], [5, '5'], [10, 'T10'], [20, 'T20'], [50, 'ODI'], ['test', 'Test']] : OVERS.map(n => [n, String(n)]), S.overs, v => { S.overs = v; }); if (!S.together) row(286, 'Wickets', [[false, `${LENGTHS[isOver(S.overs) ? S.overs : 2][0]} each`], [true, 'Golden wicket, 1 each']], S.gold, v => { S.gold = v; }); else text(S.overs === 'test' ? 'Test: whites and a red ball. Last day, 30 overs and 10 wickets to chase it down.' : 'Chase a total as a pair, one at each end, with 10 wickets between you. A 1, a 3 or the end of an over swaps.', 44, 321, 30);
  btn(44, 384, 640, 112, 'Find a player', 0, () => { connect(false, '', { quick: true }); }, 1, 50); text('Anyone in your part of the world who is looking now.', 44, 524, 28, undefined, 640);
  btn(44, 568, 640, 84, 'Play a friend: make a room', 0, () => connect(true, newCode()), 0, 38); btn(44, 662, 640, 84, S.tour ? 'Back to your tournament' : 'Online tournament', 0, () => { tset().online = true; page = 'tour'; }, 0, 38);
  text(`${P.LEVELS[S.level].name}, ${GROUNDS[S.ground].name}. Change them on the Play page.`, 44, 866, 26, '#8b96aa', 640); if (canTalk()) btn(44, 756, 640, 76, `Voice chat with friends: ${S.talk ? 'on' : 'off'}`, S.talk, () => setTalk(!S.talk), 0, 32); text(room.note || talkNote, 44, 904, 28, '#ffc93c', 640);
  text('Got a code? Type it', 760, 428, 34, undefined, 330); text(room.typed.padEnd(5, '\u2013').split('').join(' '), 1396, 428, 72, '#fff', 290, 900, 'right');
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Join'].forEach((k, i) => btn(760 + (i % 3) * 214, 484 + Math.floor(i / 3) * 104, 202, 92, k, 0, () => { if (k === 'Clear') room.typed = ''; else if (k === 'Join') { if (isTourCode(room.typed)) { const c = room.typed; room.typed = ''; joinTour(c); } else if (room.typed.length === 5) connect(false, room.typed); } else if (room.typed.length < 5) room.typed += k; }, k === 'Join' && room.typed.length === 5));
}

// ---------- your own tournaments ----------
// On one headset, everyone passes it round. Online, the headset that made the tournament keeps the draw and the others stay joined to it; the matches themselves go straight between the two playing.
let hub = null, tourNote = '', naming = 0, named = 'tour', sureTour = '';
const tset = () => (S.tset ??= { online: false, kind: 'cup', size: 4, overs: 2, gold: false, fill: true, count: 1, names: ['', '', '', ''], title: '' }), pid = () => (S.pid ||= Math.random().toString(36).slice(2, 12)), nameIt = (i, now, from = page) => { naming = i; named = from; draft = now; page = 'tname'; }, tourTitle = () => tset().title || cleanTitle(S.name ? `${S.name} Cup` : 'Backyard Cup');
const myH = () => (S.tour?.online ? S.tour.teams.find(t => t.id === pid())?.h : undefined), hosting = () => !!S.tour?.online && myH() === 0;
const redraw = () => { if (menuOpen() && !paused && !result) drawMenu(); };
function makeTour(people, code) { const q = tset(); S.tour = newTour({ ...q, title: tourTitle(), level: S.level, ground: S.ground, online: !!code, code, people, fill: q.fill || !code }); S.savedTour = null; tourNote = ''; save(); }
function hostTour() { // open for people to join, or open again after a break
  const code = S.tour?.online ? S.tour.code : newTourCode(), me = hub = { host: true, code, note: 'Getting a code', up: false, folk: [], at: new Map() };
  me.link = openHub(code, {
    open: () => { me.up = true; me.note = ''; redraw(); },
    message: (who, m) => {
      if (hub !== me) return; try {
        if (m.k === 'join') { const id = String(m.id).slice(0, 16), n = cleanName(m.n) || 'Player'; if (S.tour) { if (S.tour.teams.some(t => t.id === id)) { me.at.set(who, id); me.link.send(who, { k: 'tour', t: S.tour }); } else me.link.send(who, { k: 'no', why: 'That tournament has already started.' }); } else if (me.folk.length < 7 || me.folk.some(f => f.id === id)) { me.at.set(who, id); me.folk = [...me.folk.filter(f => f.id !== id), { id, n }]; lobby(); } else me.link.send(who, { k: 'no', why: 'That tournament is full.' }); redraw(); }
        else if (m.k === 'res' && S.tour) { const g = S.tour.games[m.i | 0], id = me.at.get(who); if (g && [g.a, g.b].some(i => i >= 0 && i !== null && S.tour.teams[i].id === id) && report(S.tour, m.i | 0, m.r)) save(); share(); }
        else if (m.k === 'hb') me.link.send(who, { k: 'hb' });
      } catch (e) { console.error(e); } },
    gone: who => { const id = me.at.get(who); me.at.delete(who); if (!S.tour && ![...me.at.values()].includes(id)) { me.folk = me.folk.filter(f => f.id !== id); lobby(); } redraw(); },
  });
}
const lobby = () => hub.link.send(null, { k: 'lobby', title: tourTitle(), folk: [cleanName(S.name) || 'Player 1', ...hub.folk.map(f => f.n)] }), share = () => { if (hub?.host) hub.link.send(null, { k: 'tour', t: S.tour }); redraw(); };
function joinTour(code, still) { // stay joined, and come back by itself if the link drops
  if (S.tour && S.tour.code !== code) { if (S.tour.champ === null) { room.note = 'You are still in a tournament. End that one first.'; return; } S.tour = S.savedTour = null; save(); } closeHub(); if (!still) { page = 'tour'; tourNote = ''; } const me = hub = { host: false, code, note: 'Joining', up: false, folk: [], heard: 0 };
  const open = () => { if (hub !== me) return; me.link = openLink(false, code, {
    open: () => { me.up = true; me.heard = 0; me.note = ''; me.link.send({ k: 'join', id: pid(), n: cleanName(S.name) }); sendResults(); redraw(); },
    message: m => { if (hub !== me) return; me.heard = 0; try {
      if (m.k === 'lobby') { me.title = cleanTitle(m.title); me.folk = (m.folk || []).slice(0, 8).map(n => ({ n: cleanName(n) })); redraw(); } else if (m.k === 'no') { closeHub(); room.note = String(m.why).slice(0, 60); page = 'friends'; redraw(); }
      else if (m.k === 'tour') { const t = readTour(m.t), out = S.tour?.id === t.id ? S.tour.out || [] : []; if (S.tour?.id !== t.id) S.savedTour = null; if (!P.LEVELS[t.level] || !GROUNDS[t.ground] || t.code !== code) throw Error('Bad tournament'); t.out = out.filter(q => !t.games[q.i]?.r); S.tour = t; for (const q of t.out) report(t, q.i, q.r); save(); sendResults(); redraw(); }
    } catch (e) { console.error(e); } },
    closed: why => { if (hub !== me) return; me.up = false; me.note = S.tour ? `Looking for ${S.tour.teams.find(t => t.h === 0)?.n || 'the host'}. They need the game open.` : why === 'left' ? 'The one who made it has gone. Trying again.' : why; redraw(); setTimeout(open, 4000); },
  }); }; open();
}
const sendResults = () => { if (hub && !hub.host && hub.up) for (const q of S.tour?.out || []) hub.link.send({ k: 'res', ...q }); };
function closeHub() { const h = hub; hub = null; h?.link?.close(); }
let beat = 0; function hubTick(dt) { if (!hub || hub.host || !hub.up || (beat += dt) < 4) return; beat = 0; hub.heard += 1; hub.link.send({ k: 'hb' }); if (hub.heard > 4) { joinTour(hub.code, true); } }
function tourMatch(i) { // start one: against a computer team, on this headset between two people, or over the internet
  const T = S.tour, g = T.games[i], A = T.teams[g.a], B = T.teams[g.b], tie = canTie(T, g), opt = { ...lengthOf(T.overs, T.gold), whole: T.overs <= 5 || T.gold }, base = { tour: i, tid: T.id, tie, opt, youFirst: Math.random() < 0.5 }; tourNote = '';
  if (A.h !== undefined && B.h !== undefined) { if (T.online) { const a = A.h === myH(); leaveNet(); connect(a, `${T.code}-${T.id}-${i}`, { tour: i, pal: (a ? B : A).n }); return; } launch(new Game('duel', T.level, 'all', 'both', { ...base, names: [A.n, B.n], foe: B.n, mySide: 'a', hs: [A.h, B.h] }), T.ground); return; }
  const a = A.h !== undefined, you = a ? A : B, foe = a ? B : A, many = !T.online && T.teams.filter(t => t.h !== undefined).length > 1; launch(new Game('tour', T.level, S.pace, S.role, { ...base, foe: foe.n, player: you.n, mySide: a ? 'a' : 'b', many, hs: [T.online ? 0 : you.h, null], ...(many ? { names: [you.n, foe.n] } : {}) }), T.ground);
}
function tourDone() { // write the result into the draw
  const T = S.tour; if (!T || T.id !== game.tid) return; const of = who => { const c = game.card.filter(q => q.who === who); return [c.reduce((n, q) => n + q.runs, 0), c.filter(q => !q.so).reduce((n, q) => n + q.wkts, 0), c.filter(q => !q.so).reduce((n, q) => n + q.balls, 0)]; }, you = of('you'), foe = of('foe'), r = game.mySide === 'a' ? { a: you, b: foe } : { a: foe, b: you }, i = game.tour;
  if (report(T, i, r) && T.online && !hosting()) { (T.out ??= []).push({ i, r }); sendResults(); } S.savedTour = null; save(); if (hosting()) share();
  const n = T.games[i]; result.lines = [...(T.champ !== null && T.teams[T.champ] ? [`${T.teams[T.champ].n} win${T.teams[T.champ].h === undefined ? '' : 's'} ${T.title}!`] : n.r && isFinal(T, n) ? [] : [`${T.title}: ${roundName(T, n.k).toLowerCase()} result is in.`]), ...(result.lines || [])];
}
function tourPage(g, text, btn, row, plate) {
  const T = S.tour, q = tset();
  if (T?.online && !hub) { if (hosting()) hostTour(); else joinTour(T.code); } // carry on where it was
  if (T) { drawTour(g, text, btn, plate); return; }
  if (hub) { // people arriving
    const list = hub.host ? [cleanName(S.name) || 'Player 1', ...hub.folk.map(f => f.n)] : hub.folk.map(f => f.n); text(hub.host ? tourTitle() : hub.title || 'Tournament', 44, 170, 56, '#fff', 900, 900);
    text(hub.host ? 'Tell your friends this code. They type it on their Online page.' : list.length ? 'You are in. It starts when the one who made it says so.' : 'Joining', 44, 236, 34); text(hub.code, 44, 380, 170, '#ffc93c', 760, 900); text(hub.note || (hub.host ? 'Open. Waiting for people.' : ''), 44, 520, 34, '#fff', 760); if (hub.host) text(`${q.kind === 'cup' ? 'Knock-out' : 'League'}, ${q.overs} over${q.overs === 1 ? '' : 's'}, ${q.gold ? 'one wicket' : `${LENGTHS[q.overs][0]} wickets`} each. ${P.LEVELS[S.level].name}, ${GROUNDS[S.ground].name}.`, 44, 580, 30, undefined, 760);
    text('Players', 900, 170, 34, '#8b96aa', 400, 700); list.forEach((n, i) => text(`${i + 1}.  ${n}`, 900, 230 + i * 62, 42, '#fff', 490, 700)); if (hub.host && q.fill && list.length < q.size) text(`Computer teams fill the other ${q.size - list.length}.`, 900, 230 + list.length * 62, 30, '#8b96aa', 490);
    btn(44, 816, 400, 100, 'Cancel', 0, () => { closeHub(); page = 'friends'; }, 0, 38); if (hub.host && hub.up && (list.length > 1 || q.fill)) btn(468, 816, MW - 512, 100, list.length > 1 ? `Start with ${list.length} players` : 'Start on your own', 0, () => { makeTour([{ n: cleanName(S.name) || 'Player 1', id: pid() }, ...hub.folk], hub.code); share(); }, 1); return;
  }
  let y = 134; const next = (...a) => { row(y, ...a); y += 78; }, set = k => v => { q[k] = v; };
  next('Where', [[false, 'On this headset'], [true, 'Online with friends']], q.online, set('online')); next('Type', [['cup', 'Knock-out'], ['league', 'League and final']], q.kind, set('kind')); next(q.online ? 'Teams at least' : 'Teams', [[4, '4'], [6, '6'], [8, '8']], q.size, set('size')); next('Overs', OVERS.map(n => [n, String(n)]), q.overs, set('overs')); next('Wickets', [[false, `${LENGTHS[q.overs][0]} each`], [true, 'Golden wicket, 1 each']], q.gold, set('gold'));
  if (q.online) { next('Empty places', [[true, 'Computer teams'], [false, 'People only']], q.fill, set('fill')); next('Your name', [[0, S.name || 'Tap to add it']], null, () => nameIt(9, S.name)); }
  else { next('People playing', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], q.count, set('count')); next('Who', Array.from({ length: q.count }, (_, i) => [i, q.names[i] || (i ? `Player ${i + 1}` : S.name || 'Player 1')]), null, i => nameIt(i, q.names[i])); }
  next('Called', [[0, tourTitle()]], null, () => nameIt(-1, q.title)); btn(44, 816, 240, 100, 'Back', 0, () => { page = q.online ? 'friends' : 'play'; }, 0, 38); btn(298, 816, 440, 100, `${P.LEVELS[S.level].name}, ${GROUNDS[S.ground].name}\u2026`, 0, () => { S.mode = 'tour'; group = 'With mates'; save(); page = 'setup'; }, 0, 34); btn(752, 816, MW - 796, 100, q.online ? 'Open it for friends' : 'Make the draw', 0, () => { if (q.online) hostTour(); else makeTour(Array.from({ length: q.count }, (_, i) => ({ n: q.names[i] || (i ? '' : cleanName(S.name)) }))); }, 1, 50);
}
function drawTour(g, text, btn, plate) {
  const T = S.tour, me = myH(), mine = waiting(T, me), todo = waiting(T), n = i => (i === null ? 'To be decided' : i === -1 ? 'Straight through' : T.teams[i].n), folk = i => i !== null && i >= 0 && T.teams[i].h !== undefined, now = T.games.find(q => !q.r)?.k ?? lastRound(T);
  text(T.title, 44, 158, 50, '#fff', 760, 900); text(`${T.kind === 'cup' ? 'Knock-out' : 'League'}. ${T.overs} over${T.overs === 1 ? '' : 's'}, ${T.gold ? 'one wicket' : `${LENGTHS[T.overs][0]} wickets`} each. ${T.champ === null ? roundName(T, now) : 'Finished'}.`, 44, 206, 28, '#b6bfd0', 760); if (T.online) { text('Code', 1140, 160, 28, '#8b96aa', 100, 700, 'right'); text(T.code, 1396, 160, 60, '#ffc93c', 240, 900, 'right'); text(hub?.note || (hub?.host ? `${hub.at.size} joined` : hub?.up ? 'Joined' : ''), 1396, 210, 26, hub?.note ? '#ffc93c' : '#7df0ae', 560, 600, 'right'); }
  const side = (q, i, r, won, x, y, w, size) => { text(n(i), x + 16, y, size, i === null || i === -1 ? '#6b768a' : won ? '#ffc93c' : folk(i) ? '#fff' : '#b6bfd0', w - 150, won || folk(i) ? 800 : 500); if (r) text(`${r[0]}/${r[1]}`, x + w - 14, y, size, won ? '#ffc93c' : '#b6bfd0', 120, 800, 'right'); }, box = (q, x, y, w, h, size) => { const go = todo.includes(T.games.indexOf(q)); plate(x, y, w, h, go ? '#33405a' : '#232c3b', go ? '#33405a' : '#232c3b', 14); side(q, q.a, q.r?.a, q.r?.w === 0 && !q.r.bye, x, y + h * 0.3, w, size); side(q, q.b, q.r?.b, q.r?.w === 1, x, y + h * 0.72, w, size); };
  if (T.kind === 'cup') { const R = lastRound(T) + 1, W = (MW - 88 - (R - 1) * 40) / R; for (let k = 0; k < R; k++) { const l = T.games.filter(q => q.k === k), H = 520 / l.length, h = Math.min(108, H - 14); text(roundName(T, k), 44 + k * (W + 40) + W / 2, 252, 28, '#8b96aa', W, 700, 'center'); l.forEach((q, i) => { const x = 44 + k * (W + 40), y = 276 + H * i + (H - h) / 2; if (k + 1 < R) { g.strokeStyle = 'rgba(159,176,226,.5)'; g.lineWidth = 4; g.beginPath(); const y1 = y + h / 2, y2 = 276 + 1040 / l.length * (Math.floor(i / 2) + 0.5); g.moveTo(x + W, y1); g.lineTo(x + W + 20, y1); g.lineTo(x + W + 20, y2); g.lineTo(x + W + 40, y2); g.stroke(); } box(q, x, y, W, h, 30); }); } }
  else {
    const cols = [['P', 470], ['W', 530], ['L', 590], ['T', 650], ['Pts', 726], ['Rate', 826]]; text('Team', 60, 256, 26, '#8b96aa', 200, 700); cols.forEach(([l, x]) => text(l, x, 256, 26, '#8b96aa', 90, 700, 'right')); table(T).forEach((q, i) => { const y = 304 + i * 60; g.fillStyle = i < 2 ? 'rgba(255,201,60,.14)' : i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,0)'; g.fillRect(44, y - 28, 800, 56); text(q.n, 60, y, 32, folk(q.i) ? '#fff' : '#b6bfd0', 340, folk(q.i) ? 800 : 500); [q.p, q.w, q.l, q.t, q.pts, `${q.rate < 0 ? '\u2212' : '+'}${Math.abs(q.rate).toFixed(1)}`].forEach((v, j) => text(String(v), cols[j][1], y, 31, j === 4 ? '#ffc93c' : '#fff', 90, j === 4 ? 900 : 600, 'right')); });
    const l = T.games.filter(q => q.k === now), h = Math.min(116, 500 / l.length - 12); text(roundName(T, now), 890, 256, 28, '#8b96aa', 500, 700); l.forEach((q, i) => box(q, 880, 280 + i * (h + 12), 516, h, 30));
  }
  const sv = S.savedTour?.tid === T.id && T.games[S.savedTour.tour] && !T.games[S.savedTour.tour].r ? S.savedTour : null, i = mine[0], sure = sureTour === T.id, stop = () => { if (!sure) { sureTour = T.id; return; } sureTour = ''; if (room.tour !== undefined) leaveNet(); closeHub(); S.tour = S.savedTour = null; save(); }, wait = room.link && room.tour !== undefined;
  btn(44, 816, 220, 100, 'Back', 0, () => { sureTour = ''; page = T.online ? 'friends' : 'play'; }, 0, 36); btn(278, 816, 260, 100, sure ? 'Really? Tap again' : T.champ !== null ? 'New one' : T.online && !hosting() ? 'Leave it' : 'End it', 0, stop, 0, 30);
  const X = 552, Wd = MW - 44 - X; if (T.champ !== null) { text(`${n(T.champ)} win${folk(T.champ) ? 's' : ''} it!`, X + 24, 868, 52, '#ffc93c', Wd - 30, 900); return; }
  if (wait) { btn(X, 816, 260, 100, 'Cancel', 0, leaveNet, 0, 36); text(net ? 'Connected' : room.note, X + 284, 850, 34, '#fff', Wd - 290, 800); text(net ? 'Starting' : 'They need to press Play too.', X + 284, 890, 28, '#c9d4f4', Wd - 290); return; }
  if (sv) { btn(X, 816, Wd, 100, 'Continue your match', 0, () => resume(sv), 1, 46); return; } if (i !== undefined) { const q = T.games[i], a = T.teams[q.a], b = T.teams[q.b]; if (tourNote) text(tourNote, X + 8, 796, 26, '#ffc93c', Wd); btn(X, 816, Wd, 100, me === undefined ? `Play: ${a.n} v ${b.n}` : `Play ${(a.h === me ? b : a).n}`, 0, () => tourMatch(i), 1, 44); return; }
  const stuck = hosting() ? todo[0] : undefined, k = stuck === undefined ? null : T.games[stuck]; if (k) { btn(X, 816, 330, 100, 'Computer plays it', 0, () => { k.r = simGame(T, k); settle(T); save(); share(); }, 0, 30); text(`Waiting for ${n(k.a)} v ${n(k.b)}.`, X + 350, 850, 32, '#fff', Wd - 356, 800); text('If they have gone, let the computer play it.', X + 350, 890, 25, '#c9d4f4', Wd - 356); } else text(me !== undefined && !T.games.some(q => !q.r && [q.a, q.b].some(z => z !== null && z >= 0 && T.teams[z].h === me)) && T.kind === 'cup' && T.games.some(q => q.r && !q.r.bye && T.teams[q.r.w ? q.a : q.b]?.h === me) ? 'You are out. The others are still playing.' : 'Waiting for the others to finish.', X + 24, 868, 36, '#fff', Wd - 30, 700);
}

// ---------- main loop ----------
const camLook = new THREE.Vector3(0, 1.1, -14);
function pcCamera(dt) {
  if (renderer.xr.isPresenting) return;
  rig.position.set(0, 0, 0); rig.rotation.y = 0; if (catching() && state !== 'menu' && !paused) { catchCamera(dt); return; }
  const m = menuOpen() || state === 'title', b = bowling(); if (b && !m) v1.set(S.round ? -1.6 : 1.5, 2.25, -25.5); else if (b) v1.set(bowlX(), 1.5, -19.4); else if (far() && !m) v1.set(-off() * 3, 1.9, -22); else v1.set(m ? -off() * 0.4 : off() * (S.sx - 0.32), m ? 1.5 : 1.72, m ? -0.9 : 0.75 + S.sz); const jump = camera.position.distanceTo(v1) > 9; if (jump) camera.position.copy(v1); camera.position.lerp(v1, Math.min(1, dt * 5));
  const watch = path && ['play', 'done', 'field', 'over'].includes(state) && ball.visible;
  const t = watch ? v1.copy(ball.position).setY(Math.max(1, ball.position.y * 0.8)) : m ? v1.copy(menu.position) : b || far() ? v1.set(0, 0.7, -4) : v1.set(0, 0.95, -14); if (jump) camLook.copy(t);
  camLook.lerp(t, Math.min(1, dt * (watch ? 5 : 3.5))); camera.lookAt(camLook);
}
// ---------- live on the big screens ----------
const shotP = new THREE.Vector3(), shotL = new THREE.Vector3(), airHead = new THREE.Vector3(); let hitAt = 0;
function onAir(dt) {
  const real = tv.due(dt, camera); if (!real) return; const xr = renderer.xr.isPresenting, s = off(), bw = bowling(), menuing = menuOpen() || state === 'title';
  if (xr && menuOpen()) return; // with a menu up in the headset the big screen holds its picture: drawing it again may be what made menus flash
  if (state === 'replay') { if (xr) { tv.picture(replay.screen.children[1].material); return; } tv.aim('replay' + Math.random(), 0, replay.cam.position, shotL.set(0, 0, -5).applyQuaternion(replay.cam.quaternion).add(replay.cam.position), replay.cam.fov); tv.draw([hud, popup]); return; }
  airHead.copy(replay.head()); const man = bw && !striker.hidden ? shotL.set(striker.pos.x, 1.2, striker.pos.z) : shotL.set(airHead.x, clamp(airHead.y - 0.42, 0.9, 1.5), airHead.z);
  if (menuing) { const a = time * 0.05; tv.aim('ground', real, shotP.set(Math.sin(a) * 50, 15, Math.cos(a) * 50), shotL.set(0, 2, -8), 46); }
  else if (['play', 'field', 'done'].includes(state) && hitInfo && (state === 'play' ? T > 0.25 : ball.visible && T < (result ? 9 : 2.2))) { // after the ball, from high up behind where it was hit
    const c = hitInfo, f = Math.hypot(c.v.x, c.v.z) || 1, x = c.v.x / f, z = c.v.z / f; shotP.set(c.p.x - x * 26 - z * 6, 11, c.p.z - z * 26 + x * 6); shotL.copy(ball.position); shotL.y = Math.max(0.6, shotL.y * 0.8); tv.aim('ball' + hitAt, real, shotP, shotL, clamp(2 * Math.atan(6.5 / shotP.distanceTo(ball.position)) * 180 / Math.PI, 15, 46)); }
  else if (bagTime.on && state !== 'ball' && state !== 'runup' && (bagTime.t < 10 || state === 'done')) { const d = bagTime.at; if (bagTime.close) tv.aim('line', real, shotP.set(d.x - 2.1, 1.45, d.z - 0.5), shotL.set(d.x, 0.95, d.z + 0.35), 34); else tv.aim('bag', real, shotP.set(d.x * 0.7 + 4, 1.9, d.z + 6), shotL.set(d.x, 1.25, d.z), 24); }
  else if (louisTime.on && state !== 'ball' && state !== 'runup' && (louisTime.t < 9 || state === 'done')) { const d = louisTime.at; tv.aim('louis', real, shotP.set(d.x * 0.7 + 4, 1.4, d.z + 6), shotL.set(d.x, 0.8, d.z), 24); }
  else if (covers.on) tv.aim('covers', real, shotP.set(covers.x * 0.5, 7, 16), shotL.set(covers.x * 0.7, 0.6, -9), 40);
  else if (dogs.on && dogs.lead && state !== 'ball' && state !== 'runup' && (dogs.t < 8 || state === 'done')) { const d = dogs.lead; tv.aim('dogs', real, shotP.set(d.x * 0.6 + 9, 2.6, d.z + 11), shotL.set(d.x, 0.35, d.z), 20); }
  else if ((state === 'ready' || state === 'aim' || state === 'done' || state === 'wait' || state === 'guard') && !(bw && state === 'aim' && T > 2.5)) tv.aim('man', real, shotP.set(man.x + s * 2.3, 1.55, man.z - 6.4), man, 23); // a close look at the batter
  else tv.aim('arm', real, shotP.set(s * 0.9, 8.4, -52), shotL.set(0, 1.2, -4.2), 11.5);
  const show = [], gloves = bat.userData.gloves, g = gloves.visible; if (!menuing && !watching()) { const kit = kits().you;
    if (!bw && bat.visible) { const y = replay.you; if (y.p.asked !== kit) y.p.kit(kit); gloves.visible = false; y.pose(airHead, bat, s < 0, ball.visible ? ball.position : null); show.push(y.p.root); }
    else if (bw && xr && !net && batSource) { const y = friendAs('ball', myWho()); if (y.p.asked !== kit) y.p.kit(kit); shotP.set(0, 0, 1).applyQuaternion(camera.getWorldQuaternion(qa)); y.reachFor(airHead, shotL.setFromMatrixPosition(batSource.grip.matrixWorld), Math.atan2(-shotP.x, -shotP.z)); show.push(y.p.root); } }
  tv.draw([world.loose, hud, popup, tracker.board, menu, shelf, aimRing, sign, replay.screen, ...hands.flatMap(h => [h.line, h.model])], show); gloves.visible = g;
}
let helpWas = null, lastT = 0, time = 0, stepPhase = 0;
const M = new THREE.Matrix4();
// The trophy room: a place of its own. While you are in there, the ground outside is neither drawn nor played.
let den = null; const denWas = [];
function intoRoom(f) { const c = f?.c || S.career, from = page; if (!c) return; den ??= buildTrophyRoom({ renderer, pic: batPic, face: (g, x, y, s) => youUp.face(g, x, y, s), bats: BATS }); sfx.click(); den.enter({ c, name: f?.n || careerName(c), rig, camera, back: () => { sfx.click(); page = from === 'hall' ? 'hall' : 'career'; if (renderer.xr.isPresenting) recentre(false); else camera.position.set(0, 1.5, 0); drawMenu(); } }); }
function roomTick(dt) {
  if (settleIn > 0 && --settleIn === 0) den.settle(); pads = readSticks(hands, batHand(), dt); den.tick(dt, pads, way => { turnRig(rig, camera, way); }, hands);
  hands.forEach((h, i) => { const b = h.src?.gamepad?.buttons, p = !!(b?.[4]?.pressed || b?.[5]?.pressed); if (p && denWas[i] === false && den.on) den.out(); denWas[i] = p; if (b) for (const k of [3, 4, 5]) h.was[k] = !!b[k]?.pressed; });
}
function frame(now) {
  const real = (now - lastT) / 1000, dt = Math.min(0.05, Math.max(0.0001, real)); lastT = now; if (den?.on) { safely(roomTick, dt); care.tick(real); safely(() => renderer.render(den.on ? den.scene : scene, camera)); return; } if (renderer.xr.isPresenting && state !== 'replay') keepUp(real); safely(tick, dt); if (renderer.xr.isPresenting && state === 'replay' && !paused) safely(() => replay.shoot([hud, popup, ...hands.map(h => h.line)])); replay.screen.visible = replay.on && !paused && renderer.xr.isPresenting; safely(early, renderer, scene); safely(onAir, dt); care.tick(real); safely(picture); shown();
}
// If a headset cannot keep up, give up a little detail, a step at a time: first the edges of the view, then the loose grass.
let pace = { n: 0, t: 0, slow: 0, step: 0 };
function keepUp(real) { // real: seconds since the last frame
  if (!(real > 0 && real < 0.25)) return; pace.n++; pace.t += real; if (pace.n < 144) return;
  const fps = pace.n / pace.t, want = (renderer.xr.getSession()?.frameRate || 72) * 0.9; pace.n = pace.t = 0; pace.slow = fps < want ? pace.slow + 1 : 0; if (pace.slow < 2 || pace.step > 1) return;
  pace.slow = 0; if (pace.step++ === 0) renderer.xr.setFoveation(1); else world.lighter();
}
function tick(dt) { idle = box.tick(dt); if (!aimRing.visible) sign.visible = false;
  time += dt; world.time.value = time;
  const xr = renderer.xr.isPresenting; { const calm = paused || state === 'menu' || !!result; mood(calm); pop ??= pops({ camera, sport: 'cricket', who: () => users().find(u => u.on), save: () => S, sound: () => sfx.coin() }); pop.tick(dt, calm && !replay.on); if (teach.on) { if (state === 'menu' || result) teach.end(); else teach.tick(dt, !paused && !replay.on); } } if (xr) rise(camera.position.y, dt);
  if (xr && settleIn > 0 && --settleIn === 0) { toCrease(); recentre(); if (pausedAway || paused) { pausedAway = false; camera.updateMatrixWorld(true); menuHere(); } } // the headset needs a few frames before it knows where it is
  if (xr) { fitBat(dt); xrBat(dt); if (state === 'guard' && !menuOpen() && realOn() && bat.visible && (guardT += dt) > 5) { guardT = 0; takeGuard(batHand()); } } else { bat.visible = !menuOpen() && state !== 'title' && !bowling() && !catching() && !watching(); if (!paused) mouseBat(dt); }
  rain.material.uniforms.c.value.setFromMatrixPosition(camera.matrixWorld);
  shelf.visible = menuOpen() && !paused && !result && page === 'setup' && !bowling(); if (shelf.visible) { shelf.position.set(menu.position.x + 1.42, 1.85, menu.position.z + 0.2); shelf.rotation.set(0.12, time * 0.7, 0); shelf.userData.set(S.bat); }
  bat.userData.update(dt); menu.visible = menuOpen(); youUp.tick(dt, menuOpen(), renderer.xr.isPresenting); if (!menuOpen()) { card = moving = null; choosing = false; } hud.visible = !menuOpen() && !!match; if (hud.visible) boards(); tracker.show(hud.visible && !!S.track && !catching()); showPalms(); trackBat(dt);
  if (!paused) { moveFeet(dt); simulate(dt); }
  prev.p.copy(pose.p); prev.q.copy(pose.q);
  if (!xr) { const h = menuOpen() || !match ? '' : catching() ? 'Mouse moves your hands. Arrow keys: move your feet. Esc: menu' : bowling() ? `Mouse aims, hold and let go to bowl. Right click: pace or spin. 1 to 6: type of ball. Esc: menu` : 'Mouse aims. Left click: along the ground. Right click: in the air. Arrow keys: move your feet. Esc: menu'; if (h !== helpWas) $('help').textContent = helpWas = h; }
  if (replay.on && state !== 'replay') { replay.stop(); camera.fov = 62; camera.updateProjectionMatrix(); }
  netTick(dt); popup.material.opacity = paused ? 0 : 1; popup.lookAt(v1.setFromMatrixPosition(camera.matrixWorld));
  if (state !== 'replay') pcCamera(dt); else if (xr) { if (!paused) { hud.visible = false; tracker.show(false); } } else if (!paused) { hud.visible = false; tracker.show(false); replay.through(camera, camera.aspect); } else { replay.away(); if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); } pcCamera(dt); }
}
let stuck = 0, stuckIn = ''; // how long it has been in the same state. T also runs while a menu is open
function simulate(dt) {
  if (state === 'replay') { if (!replay.step(dt)) endReplay(); return; }
  T += dt; if (/^c(ready|throw|fly)$/.test(state)) catchStep(dt);
  if (state !== stuckIn) { stuckIn = state; stuck = 0; } stuck += dt;
  if (stuck > 25 && T > 25 && !net && ['ball', 'play', 'field', 'done', 'over'].includes(state)) { console.warn('Ball abandoned in', state); T = stuck = 0; if (match.done) endInnings(); else nextBall(); return; } // never leave a match stuck
  for (const t of timers.slice()) { t.t -= dt; if (t.t <= 0 && timers.includes(t)) { timers.splice(timers.indexOf(t), 1); safely(t.fn); } }
  if (state === 'ready') { const st = action(D), b = bowler; if (tapping() && taps < 2) { if (T > 0.9 && !popup.visible) { if (match.balls < 2 && !match.over.length) show('Tap your bat twice', 'Hit the ground two times when you are ready', '#ffc93c', 30); else show('', 'Tap your bat twice', '#fff', 30); } } else if (T > (tapping() ? 0.5 : 1.3) && (!b.target && fielders.every(f => !f.target || Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z) < st.time * 4) || T > 3.2)) startRunup(); } // he waits for his field, within reason
  else if (state === 'runup') {
    if (!replay.rolling && T > -0.9 && T < 0 && !net) replay.begin(); bowler.bowl(Math.min(T, 0), action(D)); const f = Math.floor(bowler.pos.z / (action(D).stride / 2)); if (f !== stepPhase) { stepPhase = f; sfx.step(); }
    if (T >= 0) { const late = T; release(0); planShot(); if (late > 0) stepBall(late); }
  } else if (state === 'ball') { 
    const a = { ...delivery.p }, va = { ...delivery.v }, tryBat = () => { const c = !bowling() && !watching() && bat.visible && meet(a, delivery.p, va, dt); if (c) onHit(c); return !!c; }; let c = false;
    stepBall(dt, () => c = tryBat()); // a bat that got there first beats the stumps
    if (delivery) {
      c ||= state === 'ball' && tryBat();
      if (c) { /* hit */ }
      else if (state === 'ball' && delivery.p.z >= keeper.pos.z - 0.3 && net && !net.owner) { if (carry !== keeper) { tracked(); hold(keeper); sfx.glove(); } }
      else if (state === 'ball' && delivery.p.z >= keeper.pos.z - 0.3) { tracked(); hold(keeper); sfx.glove(); if (game.mode === 'zones') scoreSpot(false); else if (shotPlan?.stump && !net) { state = 'done'; const how = `${last.speed} ${last.name.toLowerCase()}`; after(0.22, () => { replay.mark('down'); world.stumps[0].smash({ z: -2.5 }); sfx.stumps(); finish({ wicket: true, how: 'st', by: fielders.indexOf(keeper) }, 'Stumped!', how); }); } else if (D.wide) finish({ wide: true }, 'Wide', '1 run', '#ffc93c', 2); else { missed = nearMiss(); finish({ runs: 0 }, 'No run', `${last.speed} ${last.name.toLowerCase()}`, '#fff', 1.8); } }
      else if (state === 'ball' && delivery.p.z > -3 && !keeper.target && keeper.mode === 'squat') { const t = Math.max(0.15, (keeper.pos.z - delivery.p.z) / delivery.v.z); keeper.runTo(delivery.p.x + delivery.v.x * t, keeper.pos.z, 7, 'catch'); keeper.target.slide = true; }
    }
  } else if (state === 'play') playStep(dt);
  hitWicket();
  if (state === 'play' || state === 'field') runStep();
  if (state === 'aim') bowlAim(dt);
  strikerStep();
  if (bowler.mode === 'bowl' && state !== 'runup' && state !== 'ready') { bowler.bt += dt; if (bowler.bt > 1.15) bowler.setMode('ready'); }

  if (['ready', 'aim', 'wait', 'cready'].includes(state)) loose = throwing = null; holdCatch();
  if (throwing) { throwing.t += dt; const u = Math.min(1, throwing.t / throwing.d); ball.position.lerpVectors(throwing.from, throwing.to, u); ball.position.y += 4 * u * (1 - u) * throwing.d * throwing.d * 1.2; if (u >= 1) { throwing = null; sfx.glove(); } }
  if (loose) { if (!P.rollOn(loose, dt)) loose = null; else ball.position.copy(loose.p); }
  if (state === 'runup') { ball.visible = true; ball.position.copy(bowler.hand()); }
  else if (delivery && (state === 'ball' || state === 'done') && !carry) { if (state === 'done') P.stepDelivery(delivery, dt); ball.position.copy(delivery.p); }

  world.excite.value = THREE.MathUtils.damp(world.excite.value, 0.05, 0.45, dt); act.tick(dt); if (world.excite.value < 0.12 && (world.call.value || toast)) { world.call.value = 0; toast = null; drawScore(); }
  squad.update(dt, time, ball.visible ? ball.position : null); { const busy = ['runup', 'ball', 'play', 'field'].includes(state); dogs.step(dt, time, busy); bagTime.step(dt, time, busy); if (bagWord && bagTime.t > bagWord) { bagWord = 0; if (bagTime.on) tell(['x.bag'], { rank: 1, after: true }); } if (lent && bagTime.on) lent = 2; if (lent === 2 && !busy && (!bagTime.on || !bagTime.line || bagTime.line.gone)) giveBack(); if (louisTime.on) louisTime.step(dt, time, busy, state === 'done' && !newBat ? near2(louisTime.at) : []); covers.step(dt, time); }
  if (state === 'runup') ball.position.copy(bowler.hand()); else if (carry) ball.position.lerp(carry.hand(), Math.min(1, dt * 25));
  world.stumps.forEach(s => s.update(dt));
  if (state === 'ball') ball.rotateX(dt * (D.kind === 'pace' ? -30 : -16)); else if (path) ball.rotateX(-dt * 18);
  blob.visible = ball.visible; blob.position.set(ball.position.x, 0.024, ball.position.z); blob.scale.setScalar(1 + ball.position.y * 0.15);
  const big = onFire() && giant(); bat.userData.blade.scale.set(big ? 1.4 : 1, big ? 1.06 : 1, big ? 1.4 : 1);
  const white = onFire() && batNow() === 'hartley2', mine = signature() ? 'gen2' : white && hitInfo ? 'ghost' : ''; flames(white && bat.visible); if (trail.mine !== mine) { trail.mine = mine; trail.u.near.value.set(mine === 'gen2' ? 0x8a2be2 : mine ? 0xffffff : 0xff7a1c); trail.u.far.value.set(mine === 'gen2' ? 0x1e6bff : mine ? 0xcfe8ff : 0xffd23c); trail.u.wide.value = mine ? 0.16 : 0.062; } // the 2nd Gen blazes purple and blue, Hartley V2 white
  if (state === 'replay') trail.mesh.visible = false; else trail.follow(ball.position, ball.visible && !carry && (state === 'ball' || state === 'cfly' || !!path), !path && state !== 'cfly', dt);
  if (popup.visible && (popT -= dt) <= 0) popup.visible = false;
  if (party.bits.visible || party.rope.visible) party.step(dt, ['ball', 'replay'].includes(state), !!game?.f.day);
  timing.step(time); replay.note(dt);
}

// ---------- start ----------
crew(); setField(S.ball); dress(S.mode); place(); [...fielders, umpire].forEach(p => { p.pos.x = p.home.x; p.pos.z = p.home.z; }); drawScore(); drawMenu(); menu.visible = false;
// A section at a time: paint it, send it to the graphics chip, let go of the painting, and only then the next.
const upload = t => renderer.initTexture(t), breathe = () => new Promise(r => setTimeout(r, 30));
await growTrees(upload); await breathe(); await warmSurfaces(upload); await breathe(); await warmUp(renderer, scene, camera); renderer.setAnimationLoop(frame);
$('pc').disabled = false; $('pc').onclick = () => { startAudio(); keepSafe(); $('start').hidden = true; $('help').hidden = false; if (adding === true) addNamed(); adding = false; page = sd.here ? 'showdown' : users().length > 1 && !picked ? 'users' : 'play'; picked = false; toMenu(); };
let vrReady = false, starting = false;
async function setupVR() {
  const ok = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false);
  vrReady = !!ok; const onHeadset = vrReady && /OculusBrowser|Quest/i.test(navigator.userAgent);
  $('msg').textContent = onHeadset ? 'Clear some space to swing and tighten the wrist strap. Then point anywhere here and pull the trigger.' : ok ? 'Headset found. Put it on, clear some space to swing, and tighten the wrist strap.' : 'No headset found here. Open this page in your Quest browser to play in VR, or play with a mouse.';
  if (sd.hello()) $('msg').textContent = `${sd.hello()} Press play to carry on.`; $('vr').disabled = !ok; $('vr').hidden = !ok; $('pc').hidden = onHeadset; $('start').classList.toggle('headset', onHeadset);
}
setupVR(); navigator.xr?.addEventListener?.('devicechange', setupVR);
navigator.xr?.addEventListener?.('sessiongranted', async () => { await setupVR(); $('vr').click(); }); // came here from the bowling without taking the headset off
// Who is playing: tap your own name, or add one. Everybody has their own save, and typing a new name never writes over somebody else's.
let adding = false, picked = cameIn(); /* you said who you are at the main menu */ const nameless = () => users().length === 1 && (!S.name || adding === 'first');
function whoShows() {
  const first = nameless(), box = $('chips'), L = users(); box.replaceChildren(...(first ? [] : L.map(u => Object.assign(document.createElement('button'), { type: 'button', textContent: u.name, ariaPressed: String(u.on), onclick: () => { adding = false; picked = true; if (!u.on) switchUser(u.id); whoShows(); } }))), ...(first || L.length >= MAX_USERS ? [] : [Object.assign(document.createElement('button'), { type: 'button', className: 'new', textContent: '+ Add a player', onclick: () => { adding = true; whoShows(); $('name').value = ''; $('name').focus(); } })]));
  $('named').hidden = !first && !adding; $('add').hidden = !adding || first; $('whose').hidden = first; $('own').hidden = first; if (first) $('name').value = S.name;
}
function addNamed() { const n = cleanName($('name').value); if (nameless() || !adding) return; if (n) { const was = users().find(u => u.name.toLowerCase() === n.toLowerCase()), id = was ? was.id : addUser(n); if (id !== null) { if (!was?.on) switchUser(id); picked = true; } } adding = false; whoShows(); }
$('name').oninput = e => { if (!nameless()) return; adding = 'first'; S.name = cleanName(e.target.value); save(); }; $('name').onkeydown = e => { if (e.key === 'Enter') { if (adding === 'first') adding = false; else addNamed(); whoShows(); } }; $('add').onclick = addNamed; whoShows();
$('talk').onclick = () => { startAudio(); setTalk(!S.talk); }; talkButton();
// Browsers only allow VR to start from a press, so on a headset the whole page is the button.
$('start').onclick = async e => {
  if (starting || e.target.closest('label,nav,#talk,#who') || (e.target !== $('vr') && !$('start').classList.contains('headset'))) return;
  if (!vrReady) await setupVR(); if (!vrReady) return;
  starting = true; startAudio();
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] });
    renderer.xr.setFramebufferScaleFactor(care.sharp(1.1)); await renderer.xr.setSession(s); renderer.xr.setFoveation(0.8); pace = { n: 0, t: 0, slow: 0, step: 0 };
    $('start').hidden = true; $('help').hidden = true; settleIn = 12; keepSafe(); if (adding === true) addNamed(); adding = false; page = sd.here ? 'showdown' : users().length > 1 && !picked ? 'users' : 'play'; picked = false; toMenu(); batFresh = false;
    let away = false; s.addEventListener('visibilitychange', () => { if (s.visibilityState === 'hidden' || STORE && s.visibilityState === 'visible-blurred') { away = true; net?.voice?.away(true); if (!paused) togglePause(); } else if (away && s.visibilityState === 'visible') { away = false; net?.voice?.away(false); settleIn = 12; if (paused) pausedAway = true; } }); // the headset came off and went back on
    renderer.xr.getReferenceSpace()?.addEventListener('reset', () => { settleIn = 4; }); // the headset's own recentre button
    s.addEventListener('end', () => { paused = false; result = null; leaveNet(); closeHub(); toMenu(); state = 'title'; $('start').hidden = false; whoShows(); });
  } catch (e) { $('msg').textContent = `VR could not start: ${e.message}`; }
  starting = false;
};
// Used by the automated checks.
box.load(); window.__cricket = { press: l => { hover = buttons.findIndex(b => b.label.startsWith(l)); if (hover < 0) throw Error(`no button ${l} in ${buttons.map(b => b.label)}`); clickMenu(); }, tap: i => { hover = i; clickMenu(); }, teach, party, showing4, box, act, finish, get menuCanvas() { return menuTex.image; }, get den() { return den; }, intoRoom, roomTick, bagTime, louisTime, covers, stopPlay, showOff, get holdUp() { return holdUp; }, callBall, callBetween, hit: h => { hitInfo = h; }, S, P, tv, dogs, romp: n => { romp = n; letOn(); }, onAir, replay, ptr, get spot() { return spot; }, tracker, feel, sfx, tick, keepUp, render: () => renderer.render(scene, camera), get state() { return state; }, get match() { return match; }, get D() { return D; }, get T() { return T; }, get delivery() { return delivery; }, get hit() { return hitInfo; }, get plan() { return plan; }, get paused() { return paused; }, get buttons() { return buttons; }, swing, mouse, pose, camera, rig, bowler, keeper, ball, menu, hud, bat, renderer, scene, newMatch, onHit, Game, get game() { return game; }, get result() { return result; }, get page() { return page; }, squad, world, dress, striker, aimRing, bowlIt, pcBowlUp, careerMatch, resume, hands, letGo, youUp, friendAs, pals, myWho, get R() { return R; }, get net() { return net; }, get room() { return room; }, get hub() { return hub; }, get wb() { return wb; }, openBoards, sendTops, connect, joinTour, tourMatch, setHover: l => { hover = buttons.findIndex(b => b.label.startsWith(l)); return hover; }, get caption() { return caption; }, timing, get catch() { return C; }, get palms() { return palms; }, partsMesh, landing, get roam() { return roam; }, get stance() { return stance; }, get shotPlan() { return shotPlan; }, set page(v) { page = v; drawMenu(); }, press: l => { const b = buttons.find(b => b.label.startsWith(l)); if (!b) return false; b.fn(); if (menuOpen()) drawMenu(); return true; }, fielders, pause: v => renderer.setAnimationLoop(v ? null : frame) };
