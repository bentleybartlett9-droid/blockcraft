// The headset app in one page. The page never changes and the drawing engine never stops: a sport is started inside it, and thrown out again before the next one starts. To the headset it is one game that keeps on drawing.
// Every sport is the same code as in its own page, wrapped in a function by tools/one.mjs. It is given our three.js, our timers and the one renderer.
import * as THREE_ from './three.js';
const W = window, D = document, TRY = !new URL('.', import.meta.url).pathname.includes('/store/'), HERE = new URL(TRY ? '../store/' : '../', import.meta.url).href, // TRY: the test copy on its own link. It borrows the sounds and pictures of the app and keeps its saves apart from the real ones
  SLOW = 45000; // a sport that has not shown up by now is not coming
const NAMES = { hub: 'Main menu', cricket: 'Cricket', bowling: 'Bowling', tennis: 'Tennis', baseball: 'Baseball', tabletennis: 'Table tennis', darts: 'Darts', bowls: 'Lawn bowls' };
let next = null, failing = false, early = !!W.shedGranted, up = false, own = null, session = null, busy = false; const note = (...a) => { one.log.push([Math.round(performance.now()), ...a]); if (one.log.length > 60) one.log.shift(); };
const one = W.shedOne = { app: /[?&]app\b/.test(location.search) || 'getDigitalGoodsService' in W, see: null, log: [], go, get session() { return session; }, get sport() { return own?.name; } };

// ---------- everything a sport sets going is written down, so that it can all be stopped ----------
const listen = EventTarget.prototype.addEventListener, unlisten = EventTarget.prototype.removeEventListener; let ours = 0; const quietly = f => { ours++; try { return f(); } finally { ours--; } };
EventTarget.prototype.addEventListener = function (t, f, o) { const q = this ?? W; if (own && !ours && f) own.ears.push([q, t, f, o]); return listen.call(q, t, f, o); };
const record = (key, bag) => { const C = W[key]; if (C) W[key] = new Proxy(C, { construct(c, a, n) { const x = Reflect.construct(c, a, n); own?.[bag].add(x); return x; } }); };
record('AudioContext', 'sounds'); record('Audio', 'tapes'); record('WebSocket', 'lines'); record('RTCPeerConnection', 'lines');
const make = D.createElement; D.createElement = function (...a) { const e = make.apply(D, a); if (own && !ours && e instanceof HTMLCanvasElement) own.sheets.push(new WeakRef(e)); return e; }; // drawing paper is big
const scope = o => { // the timers one sport gets. Once it is thrown out they do nothing.
  const wrap = f => typeof f === 'function' ? (...a) => { if (!o.dead) f(...a); } : f;
  return { setTimeout: (f, ms, ...a) => { if (o.dead) return 0; const id = setTimeout((...b) => { o.waits.delete(id); if (!o.dead) f(...b); }, ms, ...a); o.waits.add(id); return id; }, clearTimeout: id => { o.waits.delete(id); clearTimeout(id); },
    setInterval: (f, ms, ...a) => { if (o.dead) return 0; const id = setInterval(wrap(f), ms, ...a); o.beats.add(id); return id; }, clearInterval: id => { o.beats.delete(id); clearInterval(id); }, requestAnimationFrame: f => o.dead ? 0 : requestAnimationFrame(wrap(f)), cancelAnimationFrame: id => cancelAnimationFrame(id) };
};

const apart = (S, p = 'try:') => { const keys = () => Object.keys(S).filter(k => k.startsWith(p)).map(k => k.slice(p.length)), f = { getItem: k => S.getItem(p + k), setItem: (k, v) => S.setItem(p + k, v), removeItem: k => S.removeItem(p + k), key: i => keys()[i] ?? null, clear: () => keys().forEach(k => S.removeItem(p + k)) };
  return new Proxy({}, { get: (_, k) => typeof k !== 'string' ? undefined : k === 'length' ? keys().length : f[k] || (S.getItem(p + k) ?? undefined), set: (_, k, v) => { S.setItem(p + k, v); return true; }, deleteProperty: (_, k) => { S.removeItem(p + k); return true; }, has: (_, k) => k in f || S.getItem(p + k) !== null, ownKeys: keys, getOwnPropertyDescriptor: (_, k) => S.getItem(p + k) === null ? undefined : { configurable: true, enumerable: true, writable: true, value: S.getItem(p + k) } }); };
let boxes = null; const saves = () => boxes ??= TRY ? { localStorage: apart(localStorage), sessionStorage: apart(sessionStorage), indexedDB: { open: (n, v) => indexedDB.open('try-' + n, v) } } : { localStorage, sessionStorage, indexedDB };

// ---------- one renderer for everybody ----------
const live = new Set(), hear = THREE_.EventDispatcher.prototype.addEventListener; // everything on the graphics chip asks to be told when it is thrown away: that is how we know what there is
THREE_.EventDispatcher.prototype.addEventListener = function (t, f) { if (t === 'dispose' && !this.isXRRenderTarget) live.add(new WeakRef(this)); return hear.call(this, t, f); };
let R = null, look = null, base = null, inside = false, first = null, loop = null, turn = null, joining = null, beat = 0, drawing = null, spin = null; // drawing: what draws, wrapped up. spin: starts the flat page's loop. beat: seconds since the last good picture. loop: what draws. turn: what the sport wants to draw with, once it is its turn
const src = [null, null];
const keep = ['toneMapping', 'toneMappingExposure', 'outputColorSpace', 'sortObjects', 'autoClear', 'autoClearColor', 'autoClearDepth', 'autoClearStencil', 'localClippingEnabled'], shade = ['enabled', 'type', 'autoUpdate', 'needsUpdate'];
const pads = () => [0, 1].flatMap(i => [[i, R.xr.getController(i)], [i, R.xr.getControllerGrip(i)], [i, R.xr.getHand(i)]]);
const box = () => saves().localStorage, TRIP = 'shedTrip', trip = () => { try { return JSON.parse(box().getItem(TRIP)); } catch { return null; } }, step = W.shedStep = (say, to) => { try { const t = to ? { to, at: Date.now(), v: 'one page', s: [] } : trip(); if (!t?.s) return; t.s.push([say, Date.now() - t.at]); box().setItem(TRIP, JSON.stringify(t)); } catch { /* full or private */ } }; // how far a change of sport got: see guard.js
const cut = () => { const t = trip(); if (t?.s?.length) try { box().setItem('shedTripBad', JSON.stringify(t)); box().removeItem(TRIP); } catch { /* full */ } };
function engine(o) {
  if (R) { quietly(() => D.body.contains(R.domElement)); return R; }
  R = quietly(() => new THREE_.WebGLRenderer(o)); const xr = R.xr, set = xr.setSession.bind(xr), size = R.setSize.bind(R), ratio = R.setPixelRatio.bind(R), held = xr.getSession.bind(xr), scale = xr.setFramebufferScaleFactor.bind(xr); const pace = xr.setAnimationLoop.bind(xr); spin = R.setAnimationLoop.bind(R); loop = f => { drawing = f && ((...a) => { try { f(...a); } catch (e) { if (!f.told) { f.told = true; note('drawing', e?.message); console.error(e); } } }); /* one bad picture must not stop all the pictures after it */ (held() ? pace : spin)(drawing); }; // in VR only the headset says when to draw. Asking three.js itself for a new loop would start the flat page's one as well, and two drawing over each other flash
  look = Object.fromEntries(keep.map(k => [k, R[k]])); look.shade = Object.fromEntries(shade.map(k => [k, R.shadowMap[k]])); look.loud = Object.fromEntries(Object.entries(xr._listeners || {}).map(([k, l]) => [k, [...l]]));
  R.setAnimationLoop = f => { turn = f; if (!session || inside) loop(f); }; xr.setFramebufferScaleFactor = v => { if (!held()) scale(v); };
  const draw = R.render; R.render = (s, c) => { draw.call(R, s, c); if (xr.enabled && session) { beat = 0; if (one.app && xr.isPresenting && !one.see?.() && xr.getEnvironmentBlendMode() === 'alpha-blend') solid(); } }; // only a picture that really was drawn for the headset counts
  R.forceContextLoss = () => {}; R.dispose = () => {};
  R.setSize = (...a) => { if (!session) size(...a); }; R.setPixelRatio = v => { if (!session) ratio(v); };
  xr.getSession = () => inside ? held() : null; // a sport that is still loading is not in VR yet
  xr.setSession = async s => {
    if (!s) return set(s); if (held() !== s) { joining ??= quietly(() => set(s)).then(() => { base = xr.getReferenceSpace(); inside = true; }).finally(() => { joining = null; }); return joining; }
    inside = true; xr.isPresenting = true; loop(turn); for (const f of (xr._listeners?.sessionstart || []).filter(f => !(look.loud.sessionstart || []).includes(f))) f.call(xr, { type: 'sessionstart', target: xr });
    pads().forEach(([i, g]) => { if (src[i]) g.dispatchEvent({ type: 'connected', data: src[i] }); });
  };
  for (const i of [0, 1]) watch(i); listen.call(R.domElement, 'webglcontextlost', () => note('the graphics were lost')); return R;
}
const watch = i => { const g = R.xr.getController(i); hear.call(g, 'connected', e => { src[i] = e.data; }); hear.call(g, 'disconnected', () => { src[i] = null; }); };
const T = new Proxy({}, { get: (_, k) => k === 'WebGLRenderer' ? Make : k === '__esModule' ? true : THREE_[k], has: (_, k) => k in THREE_, ownKeys: () => Reflect.ownKeys(THREE_).filter(k => typeof k === 'string'), getOwnPropertyDescriptor: (_, k) => ({ configurable: true, enumerable: true, value: k === 'WebGLRenderer' ? Make : THREE_[k] }) });
function Make(o) { return engine(o); }

// ---------- the loading sign: drawn by the same renderer, in a room of its own ----------
// The app was opened see-through, for your own room, but this is not your own room: fill in every place the real world would show.
const solid = () => { const c = R.state.buffers.color, g = R.getContext(); c.setMask(true); c.setClear(0, 0, 0, 1); g.colorMask(false, false, false, true); g.clear(g.COLOR_BUFFER_BIT); g.colorMask(true, true, true, true); };
let sign = null; const plate = name => {
  if (!sign) { const c = quietly(() => D.createElement('canvas')); c.width = 1024; c.height = 512; const t = new THREE_.CanvasTexture(c); t.colorSpace = THREE_.SRGBColorSpace; const scene = new THREE_.Scene(); scene.background = new THREE_.Color(0x243044); const at = new THREE_.Group(), m = new THREE_.Mesh(new THREE_.PlaneGeometry(2, 1), new THREE_.MeshBasicMaterial({ map: t, toneMapped: false })); at.add(m); scene.add(at); const dots = [-1, 0, 1].map(i => { const d = new THREE_.Mesh(new THREE_.CircleGeometry(0.024, 20), new THREE_.MeshBasicMaterial({ color: 0xffc93c, toneMapped: false })); d.position.set(i * 0.1, -0.33, 0.01); at.add(d); return d; }); const cam = new THREE_.PerspectiveCamera(60, 1, 0.05, 50); sign = { c, t, scene, at, m, dots, cam, n: 0, mine: new Set() }; }
  const g = sign.c.getContext('2d'); g.fillStyle = '#10182a'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#ffc93c'; g.lineWidth = 8; g.strokeRect(4, 4, 1016, 504); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 120px system-ui,sans-serif'; g.fillText(name, 512, 220, 960); g.fillStyle = '#c6cfde'; g.font = '600 48px system-ui,sans-serif'; g.fillText('Loading', 512, 310); sign.t.needsUpdate = true; sign.set = false;
};
const drawSign = time => {
  if (!session) return; const xr = R.xr; xr.isPresenting = true; xr.enabled = true;
  try { if (!sign.set) { const p = new THREE_.Vector3(), d = new THREE_.Vector3(0, 0, -1), c = xr.getCamera(); if (sign.n) { p.setFromMatrixPosition(c.matrixWorld); d.transformDirection(c.matrixWorld); d.y = 0; if (d.lengthSq() < 0.01) d.set(0, 0, -1); d.normalize(); sign.at.position.copy(p).addScaledVector(d, 2.4); sign.at.rotation.set(0, Math.atan2(-d.x, -d.z), 0); sign.set = true; } }
    sign.dots.forEach((d, i) => d.scale.setScalar(0.6 + 0.6 * Math.max(0, Math.sin(time / 260 - i * 0.9)))); const k = look.shade.enabled, tm = R.toneMapping; R.shadowMap.enabled = k; R.toneMapping = THREE_.NoToneMapping; R.render(sign.scene, sign.cam); R.toneMapping = tm; sign.n++; one.frames = (one.frames || 0) + 1; }
  finally { if (!inside) { xr.isPresenting = false; R.setRenderTarget(null); } }
};

// ---------- VR ----------
const XR = navigator.xr; if (XR) {
  const ask = XR.requestSession.bind(XR); let asking = null;
  listen.call(XR, 'sessiongranted', () => { if (busy && !own?.ears.some(([q, t]) => q === XR && t === 'sessiongranted')) early = true; }); // the headset said come in before anybody was listening
  XR.requestSession = (mode, o) => failing ? Promise.reject(Error('starting again')) : session ? Promise.resolve(session) : asking ??= enter(mode, o).finally(() => { asking = null; });
  const enter = async (mode, o) => { const s = await ask(mode, o); session = s; beat = 0; listen.call(s, 'end', () => { note('VR ended'); if (session === s) { session = null; inside = false; src[0] = src[1] = null; spin?.(drawing); if (busy) { flat(); loop?.(turn); } } }); note('VR started'); return s; };
}
// Out of your own room and back into VR, because the other sports have a world of their own. If the headset says no, the next sport opens on the screen and one press goes in.
const shut = async () => { const s = session; note('out of the real room'); let t = 0; const till = (ev, ms) => new Promise(r => { t = setTimeout(r, ms); listen.call(s, ev, () => { clearTimeout(t); r(); }, { once: true }); }); await till('select', 700); const over = till('end', 2500); await s.end().catch(() => {}); await over; await new Promise(r => setTimeout(r, 60)); try { await R.xr.setSession(await XR.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] })); } catch (e) { note('VR said no', e?.message); } };
const flat = () => { D.body.style.background = '#0a0e17'; };
// It went wrong: never leave anybody in the dark. Out of VR, and the whole thing again from the start.
async function fail(why) { if (failing) return; failing = true; note('gave up', why); step(`gave up: ${why}`); let old = false; try { const n = +sessionStorage.shedOneBad || 0; if (!up) { sessionStorage.shedOneBad = n + 1; old = n >= 1 && !TRY; } } catch { /* private window */ } /* the menu itself will not start, twice: use the old pages */ try { localStorage.shedOneFail = JSON.stringify({ at: Date.now(), why: String(why).slice(0, 200), log: one.log.slice(-12) }); } catch { /* private window */ } const s = session; if (s) { await Promise.race([s.end().catch(() => {}), new Promise(r => setTimeout(r, 3000))]); await new Promise(r => setTimeout(r, 400)); } location.replace((old ? HERE + 'hub/page.html' : location.pathname) + (/[?&]app\b/.test(location.search) ? '?app=1' : '')); }
one.fail = fail;
// In VR and seeing it, but nothing has been drawn for this long: get them out. Counted in ticks, so a long think does not count as time.
setInterval(() => { if (session && session.visibilityState === 'visible') { if (++beat === 15) fail(`nothing drawn in ${own?.name}`); } else beat = 0; }, 1000);

// ---------- out with the old, in with the new ----------
const heads = new Set(), names = new Set();
// Hand back the big things inside something that has been thrown away, there and then. Left to itself the headset tidies up when it feels like it, and until then the next sport has to fit in beside the last one.
const gone = a => { const b = a?.buffer; if (b?.byteLength > 65536) try { structuredClone(b, { transfer: [b] }); } catch { /* shared, or gone already */ } };
const hollow = x => { if (x.isBufferGeometry) { for (const k in x.attributes) gone(x.attributes[k].array ?? x.attributes[k].data?.array); gone(x.index?.array); for (const k in x.morphAttributes) for (const m of x.morphAttributes[k]) gone(m.array); } else if (x.isTexture && !x.isRenderTargetTexture) { const i = x.image; if (i?.close) i.close(); else if (i?.getContext) { if (i.width * i.height > 65536) i.width = i.height = 0; } else if (i instanceof HTMLImageElement) i.src = ''; else gone(i?.data); } };
function clear() {
  one.see = null;  const o = own; if (!o) return; o.dead = true;
  for (const [q, t, f] of o.ears) if (q === W && t === 'pagehide') try { f.call(W, new PageTransitionEvent('pagehide', { persisted: false })); } catch (e) { note('bye', e.message); } // it saves, and hangs up
  own = null; for (const [q, t, f, x] of o.ears) try { unlisten.call(q, t, f, x); } catch { /* gone */ }
  for (const id of o.waits) clearTimeout(id); for (const id of o.beats) clearInterval(id); try { speechSynthesis.cancel(); } catch { /* no voice */ }
  for (const a of o.sounds) a.close?.().catch(() => {}); for (const a of o.tapes) { a.pause(); a.removeAttribute('src'); a.load(); } for (const l of o.lines) try { l.close(); } catch { /* closed */ }
  if (R) {
    const xr = R.xr; xr._listeners = Object.fromEntries(Object.entries(look.loud).map(([k, l]) => [k, [...l]])); pads().forEach(([, g]) => { g.clear(); g.removeFromParent(); g._listeners = undefined; g.userData = {}; }); watch(0); watch(1); if (base && session) xr.setReferenceSpace(base);
    R.setRenderTarget(null); const mine = sign ? new Set([sign.t, sign.m.geometry, sign.m.material, ...sign.dots.flatMap(d => [d.geometry, d.material])]) : null; for (const w of [...live]) { const x = w.deref(); if (x && mine?.has(x)) continue; live.delete(w); try { x?.dispose?.(); if (x) hollow(x); } catch (e) { note('dispose', e.message); } }
    R.renderLists.dispose(); for (const k of keep) R[k] = look[k]; Object.assign(R.shadowMap, look.shade); R.setClearColor(0, 1); R.xr.setFoveation?.(0.6); R.domElement.removeAttribute('style'); R.resetState();
  }
  for (const w of o.sheets) { const c = w.deref(); if (c && c !== R?.domElement) c.width = c.height = 0; }
  THREE_.Cache.clear(); for (const k of Object.keys(W)) if (!names.has(k)) try { delete W[k]; } catch { /* stays */ }
  for (const n of [...D.head.children]) if (!heads.has(n)) n.remove(); D.body.replaceChildren(); D.body.removeAttribute('class'); D.body.removeAttribute('style'); D.documentElement.removeAttribute('class');
}
async function start(name, end) {
  const at = HERE + name + '/', html = await (await fetch(at + (name === 'hub' ? 'page.html' : 'index.html'))).text(), doc = new DOMParser().parseFromString(html, 'text/html'); if (!doc.body.querySelector) throw Error('no page');
  for (const e of doc.querySelectorAll('[href],[src]')) for (const k of ['href', 'src']) { const v = e.getAttribute(k); if (v && !/^(#|data:|[a-z]+:)/i.test(v)) e.setAttribute(k, new URL(v, at).href); }
  const { default: run } = await import(`./${name}.js`); step('code here'); // the code itself is kept, what it makes is not
  const o = { name, dead: false, ears: [], waits: new Set(), beats: new Set(), sounds: new Set(), tapes: new Set(), lines: new Set(), sheets: [] }; own = o; W.cameIn = first !== null || W.cameIn; first ??= name;
  D.title = doc.title; for (const s of doc.head.querySelectorAll('style')) D.head.append(s); for (const n of [...doc.body.childNodes]) if (n.nodeName !== 'SCRIPT' && n.nodeName !== 'LINK') D.body.append(n);
  history.replaceState(null, '', location.pathname + (end || location.search)); note('starting', name);
  await run({ T, at, ...scope(o), ...saves() }); note('ready', name); up = true; try { delete sessionStorage.shedOneBad; } catch { /* private window */ }
}
// Off to another sport. url: the same as on the web, ../cricket/ or ../tennis/?x#showdown
async function go(url) {
  if (failing) return; if (busy) { next = url; return; } busy = true; next = null; if (!one.app && session && R.xr.getEnvironmentBlendMode() === 'alpha-blend') await shut(); const had = !!session; const u = new URL(url || './', HERE + (own?.name || 'hub') + '/'), name = u.pathname.split('/').filter(Boolean).pop(), t = setTimeout(() => fail(`${name} took too long`), SLOW); note('off to', name); if (had) step('picked', name);
  try {
    if (session) { plate(NAMES[name] || 'Shed Sports'); sign.n = 0; }
    clear(); inside = false; if (session) { R.xr.isPresenting = true; loop(drawSign); const n = one.frames || 0, t0 = performance.now(); while (session && (one.frames || 0) < n + 3 && performance.now() - t0 < 2500) await new Promise(r => setTimeout(r, 20)); if (session && (one.frames || 0) < n + 3) throw Error('the sign did not show'); step('sign up'); R.xr.isPresenting = false; }
    await start(name, u.search + u.hash);
    if (early && !session) XR.dispatchEvent(new Event('sessiongranted')); early = false;
    if (had && session) { XR.dispatchEvent(new Event('sessiongranted')); const t0 = performance.now(); while (session && !inside && performance.now() - t0 < 20000) await new Promise(r => setTimeout(r, 50)); if (session && !inside) throw Error('it did not take VR over'); note('in VR', name); }
  } catch (e) { clearTimeout(t); await fail(e?.message || e); return; }
  clearTimeout(t); busy = false; if (next) go(next); // they picked before it had quite finished
}
listen.call(D, 'click', e => { const a = e.target.closest?.('nav a'); if (a && a.origin === location.origin) { e.preventDefault(); e.stopPropagation(); go(a.href); } }, true);
for (const n of D.head.children) heads.add(n); for (const k of Object.keys(W)) names.add(k); names.add('cameIn'); names.add('Peer'); names.add('peerjs'); names.add('__kept');
// In the app VR can never be stopped and started again: the headset shuts an app that leaves VR. So your own room waits for the next time the app is opened, that once, and it opens there.
const WAIT = 'shedOwnRoom'; one.later = on => { try { if (on) localStorage.setItem(WAIT, '1'); else localStorage.removeItem(WAIT); } catch { /* private window */ } };
let room = false; try { room = one.app && localStorage.getItem(WAIT) === '1'; } catch { /* private window */ } one.later(false); if (room) note('own room this time');
cut(); go(HERE + (room ? 'tabletennis/' : 'hub/') + location.search + location.hash);
