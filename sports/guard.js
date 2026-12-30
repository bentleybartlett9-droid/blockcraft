// Looks after the headset, the same way in every sport.
// 1. If the game stops all of a sudden, it remembers where and what was on, and says so in About. After that, the sport that stopped runs a bit lighter for a few days.
// 2. If the headset takes the graphics away, the page starts again by itself instead of staying black.
// 3. When you go on to another sport, the pictures of this one are given back at once.
// 4. If the headset cannot keep up, the sharpness goes first at the edges, and then the shadows get simpler.
import { WebGLRenderTarget, SRGBColorSpace } from 'three';
import { flow } from './soon.js';
import { VERSION } from './edition.js';
const BOX = 'shedBox', LIST = 'shedCrashes', DAY = 864e5, EVERY = 5000;
const get = (k, no) => { try { return JSON.parse(localStorage.getItem(k)) ?? no; } catch { return no; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
export const crashes = () => { const l = get(LIST, []); return Array.isArray(l) ? l.filter(c => c && c.sport && c.at) : []; };
const keep = c => put(LIST, [{ ...c }, ...crashes()].slice(0, 5));
// Was the last visit cut off? It writes itself down every few seconds in a headset, and signs off when it is put away properly.
{ const b = get(BOX, null); if (b && !b.off && b.sport && Date.now() - b.at < DAY) keep({ ...b, why: 'stopped' }); put(BOX, null); }
export const lighter = sport => crashes().some(c => c.sport === sport && Date.now() - c.at < 3 * DAY);
const mins = s => s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`;
export const lastCrash = () => { const c = crashes()[0]; return c && Date.now() - c.at < 7 * DAY ? `Last crash: ${c.sport}${c.doing ? `, ${c.doing}` : ''}, ${mins(c.sec || 0)} in. ${c.why === 'graphics' ? 'Graphics ran out' : 'It just stopped'} (${c.tex}, ${c.geo}).` : ''; };

// ---------- the last change of sport, step by step ----------
// Written down as it goes, so that if the headset gives up on the way, About can say how far it got.
const TRIP = 'shedTrip', BAD = 'shedTripBad', here = () => location.pathname.split('/').filter(Boolean).pop();
const step = globalThis.shedStep ??= (say, to) => { const t = to ? { to, at: Date.now(), v: VERSION, s: [] } : get(TRIP, null); if (!t?.s) return; t.s.push([say, Date.now() - t.at]); put(TRIP, t); };
const arrive = () => { const t = get(TRIP, null); if (!t?.s?.length) return; const seen = t.s.some(q => q[0] === 'page open'), gap = Date.now() - t.at - t.s.at(-1)[1]; if (seen || gap > 60000 || !globalThis.shedOne && t.to !== here()) { put(BAD, t); put(TRIP, null); } else step('page open'); };
export const lastTrip = short => { const t = get(BAD, null); return t?.s?.length && Date.now() - t.at < 7 * DAY ? short ? `Last switch, to ${t.to}, stopped after: ${t.s.at(-1)[0]}, ${(t.s.at(-1)[1] / 1000).toFixed(1)} seconds in.` : `Last switch cut off (${t.v}), to ${t.to}: ${t.s.map(([k, ms]) => `${k} ${(ms / 1000).toFixed(1)}`).join(', ')}` : ''; };

// o: { sport, scene, doing(): a few words on what is on, pace: true if this should keep up with the headset (cricket and ten-pin have their own way) }
export function guard(renderer, o) {
  const g = { light: lighter(o.sport), step: 0 }, S = () => renderer.xr.getSession?.(); globalThis.vrNow = S; arrive(); let drawn = 0, since = 0, last = 0, ours = false, n = 0, t = 0, slow = 0, odd = false;
  const note = off => { const i = renderer.info.memory; let doing = ''; try { doing = String(o.doing?.() || '').slice(0, 60); } catch { /* not ready yet */ } return { sport: o.sport, at: Date.now(), sec: Math.round((performance.now() - since) / 1000), doing, tex: i.textures, geo: i.geometries, off }; };
  const signOff = () => { if (last) { last = 0; put(BOX, null); } };
  renderer.xr.addEventListener('sessionstart', () => { since = performance.now(); last = 1; drawn = 0; step('in VR'); g.step = n = t = slow = 0; S()?.addEventListener?.('visibilitychange', e => { if (e.session?.visibilityState !== 'visible') signOff(); else last = 1; }); if (g.light) simple(); });
  renderer.xr.addEventListener('sessionend', signOff);
  // ---------- the graphics are gone ----------
  renderer.domElement.addEventListener('webglcontextlost', () => { if (ours) return; step('graphics lost'); if (renderer.xr.isPresenting) keep({ ...note(), why: 'graphics' }); signOff(); if (globalThis.shedOne) { ours = true; globalThis.shedOne.fail('the graphics were lost'); return; } let again = 0; try { again = +sessionStorage.shedAgain || 0; sessionStorage.shedAgain = Date.now(); } catch { /* private window */ } if (Date.now() - again < 60000) return; /* not round and round */
    ours = true; const go = () => { try { sessionStorage.shed = '1'; } catch { /* private window */ } location.reload(); }; setTimeout(go, 400); S()?.end?.().catch(() => {}); });
  addEventListener('pagehide', () => { signOff(); if (ours) return; ours = true; try { renderer.setAnimationLoop(null); renderer.forceContextLoss(); if (!globalThis.shedOne) empty(o.scene); } catch { /* it was going anyway */ } });
  addEventListener('pageshow', e => { if (e.persisted && ours) location.reload(); });
  // ---------- keeping up ----------
  const simple = () => { let s = null; o.scene.traverse(l => { if (l.isLight && l.castShadow) s ??= l.shadow; }); if (!s || s.mapSize.x <= 1024) return; s.mapSize.set(1024, 1024); s.map?.dispose(); s.map = null; };
  g.sharp = full => g.light ? Math.min(full, 0.95) : full;
  // Every frame, before it is drawn. real: seconds since the last one.
  g.tick = real => {
    flow(); if (!renderer.xr.isPresenting) return; const now = performance.now(); if (++drawn === 2) step('drawing'); else if (drawn === 200) put(TRIP, null); /* made it */ if (last && now - last > EVERY) { last = now; put(BOX, note()); }
    if (g.step > 1) { odd = !odd; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = odd; } // shadows every second picture
    if (!o.pace || !(real > 0 && real < 0.25)) return; n++; t += real; if (n < 144) return; const low = n / t < (S()?.frameRate || 72) * 0.9; n = t = 0; slow = low ? slow + 1 : 0; if (slow < 2 || g.step > 1) return; slow = 0; if (++g.step === 1) renderer.xr.setFoveation(1); else simple();
  };
  return g;
}
// A drawn picture that never changes: once the graphics chip has it, the drawing itself is thrown away. (If the chip loses it, the page starts again anyway.)
export const spent = t => { t.onUpdate = () => { t.onUpdate = null; const c = t.image; setTimeout(() => { if (c.getContext) c.width = c.height = 0; else c.data = null; }, 0); }; return t; };
// Get everything ready to be drawn before the first picture. The headset does this on the side; left to the first picture, it does it one by one while everybody waits.
// Then the pictures go over to the graphics chip a few at a time: all of them at once can choke a headset.
export const warmUp = async (renderer, scene, camera) => {
  step('getting ready');
  await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 8000))]).catch(e => console.warn('Not warmed up:', e.message));
  const L = new Set(); scene.traverseVisible(o => { for (const m of [o.material].flat()) if (m) for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map(u => u?.value)]) if (v?.isTexture && !v.isRenderTargetTexture && !v.isVideoTexture && v.image && v.version > 0) L.add(v); });
  let n = 0; for (const t of L) { try { renderer.initTexture(t); } catch { /* it goes over with the first picture */ } n += (t.image?.width || 0) * (t.image?.height || 0); if (n > 2e6) { n = 0; await new Promise(r => setTimeout(r, 8)); } } step('pictures sent'); prime(renderer, scene, camera); step('ready');
};
// Draw everything once, very small, the parts behind you as well. Otherwise each part goes over to the graphics chip the first time you turn your head to it, and the picture stops for a moment.
let speck = null; export const prime = (renderer, scene, camera) => {
  if (!speck) { speck = new WebGLRenderTarget(8, 8, { colorSpace: SRGBColorSpace, internalFormat: 'RGBA8', samples: 2 }); speck.isXRRenderTarget = true; } // the same make as the headset's own picture, so nothing is set up twice
  const L = [], old = renderer.getRenderTarget(), xr = renderer.xr.enabled; scene.traverseVisible(o => { if (o.frustumCulled) { L.push(o); o.frustumCulled = false; } }); renderer.xr.enabled = false; renderer.setRenderTarget(speck);
  try { renderer.render(scene, camera); } catch (e) { console.warn('Not primed:', e.message); } finally { renderer.setRenderTarget(old); renderer.xr.enabled = xr; for (const o of L) o.frustumCulled = true; }
};
// The page is going: hand back everything big in it now. The browser only gets round to an old page when it feels like it, and until then the next sport has to fit in beside it.
const gone = a => { try { const b = a?.buffer; if (b?.byteLength > 4096) structuredClone(b, { transfer: [b] }); } catch { /* shared, or gone already */ } };
const empty = scene => { const T = new Set(); scene.traverse(q => { const g = q.geometry; if (g) { for (const k in g.attributes) gone(g.attributes[k].array ?? g.attributes[k].data?.array); gone(g.index?.array); for (const k in g.morphAttributes) for (const m of g.morphAttributes[k]) gone(m.array); } gone(q.instanceMatrix?.array); for (const m of [q.material].flat()) if (m) for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map(u => u?.value)]) if (v?.isTexture) T.add(v); });
  for (const t of T) { const i = t.image; if (!i) continue; if (i.close) i.close(); else if (i.getContext) i.width = i.height = 0; else if (i.data) gone(i.data); else if (i.src) i.src = ''; } };
