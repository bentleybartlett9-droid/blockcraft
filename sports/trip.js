// Going from one sport to the next without taking the headset off.
// On a headset, the page around this one holds on to VR (sports/shell.js). It puts a loading sign up when a sport goes, and hands VR to the next one when it is ready.
const W = globalThis, KEY = 'shedTrip', here = () => { const p = W.location?.pathname?.split('/') || []; return p.at(-1) === '' ? p.at(-2) : p.at(-2) ?? ''; };
const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, put = t => { try { if (t) localStorage.setItem(KEY, JSON.stringify(t)); else localStorage.removeItem(KEY); } catch { /* private window */ } };
const NAMES = { hub: 'Main menu', cricket: 'Cricket', bowling: 'Bowling', tennis: 'Tennis', baseball: 'Baseball', tabletennis: 'Table tennis', darts: 'Darts', bowls: 'Lawn bowls' };
export const shell = () => { try { return W.parent !== W && W.parent?.shed || null; } catch { return null; } };
// VR is on already: carry on.
export const granted = fn => { W.addEventListener?.('vrgiven', fn); if (W.vrAsked) fn(); };
export const askVR = async o => {
  const h = shell(), g = W.vrGiven; if (h) return h.ask(o);
  if (g) { const s = await g.catch(() => null); if (s && W.vrGiven === g) { W.vrGiven = null; s.early = true; return s; } }
  return navigator.xr.requestSession('immersive-vr', o);
};
// The controllers were there before the game was: say hello to them again.
export const greet = s => { if (s.early && s.inputSources?.length) s.dispatchEvent(Object.assign(new Event('inputsourceschange'), { session: s, added: [...s.inputSources], removed: [] })); };
// VR would not have it this way round: from now on, the plain way.
export const noGo = () => { const h = shell(); if (!h?.s?.early) return false; h.old(); try { sessionStorage.shed = '1'; } catch { /* private window */ } W.parent.location.replace(W.location.href); return true; };
// How far a trip got, so that one that never arrives can be told apart from a crash in a game.
const setOff = to => put({ to, at: Date.now(), vr: !!W.inVR, got: 'leaving' });
export const reached = got => { const t = get(); if (t && t.to === here()) put({ ...t, got }); };
export const arrived = () => put(null);
export const lost = () => { const t = get(); if (!t) return null; if (t.to === here() && W.cameIn) { put({ ...t, got: 'the page opened' }); return null; } put(null); return t.vr && Date.now() - t.at < 864e5 ? t : null; };
// Off to another sport. ms: how long our own sign is up first.
let gone = false; export const away = () => gone; // the sign is up, and nothing of this page is on show any more
export const travel = (to, ms = 0, end = '') => { setOff(to); setTimeout(async () => { const h = shell(); if (h?.s) { gone = await h.take(NAMES[to] || 'Shed Sports').catch(() => false); const t = get(); if (gone && t) put({ ...t, got: 'the loading sign was up' }); } W.location.href = `../${to}/${end}`; }, ms); };
// The same page again, without leaving VR if that can be helped.
export const again = async () => { const h = shell(); if (h?.s) gone = await h.take('One moment').catch(() => false); W.location.reload(); return gone; };
