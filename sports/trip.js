// Going from one sport to the next without taking the headset off.
// The headset tells the new page once that it may carry on in VR, as soon as the page opens and long before a big sport has loaded. The first script in every index.html listens for that and says yes straight away (window.vrGiven). This hands the VR it was given to the game once the game is ready.
const W = globalThis, KEY = 'shedTrip', here = () => { const p = W.location?.pathname?.split('/') || []; return p.at(-1) === '' ? p.at(-2) : p.at(-2) ?? ''; };
const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, put = t => { try { if (t) localStorage.setItem(KEY, JSON.stringify(t)); else localStorage.removeItem(KEY); } catch { /* private window */ } };
// The headset says you may carry on.
export const granted = fn => { W.addEventListener?.('vrgiven', fn); if (W.vrAsked) fn(); };
export const askVR = async o => {
  const g = W.vrGiven; if (g) { const s = await g.catch(() => null); if (s && W.vrGiven === g) { W.vrGiven = null; s.early = true; return s; } }
  return navigator.xr.requestSession('immersive-vr', o);
};
// The controllers were there before the game was: say hello to them again.
export const greet = s => { if (s.early && s.inputSources?.length) s.dispatchEvent(Object.assign(new Event('inputsourceschange'), { session: s, added: [...s.inputSources], removed: [] })); };
// How far a trip got, so that one that never arrives can be told apart from a crash in a game.
export const setOff = to => put({ to, at: Date.now(), vr: !!W.inVR, got: 'leaving' });
export const reached = got => { const t = get(); if (t && t.to === here()) put({ ...t, got }); };
export const arrived = () => put(null);
export const lost = () => { const t = get(); if (!t) return null; if (t.to === here() && W.cameIn) { put({ ...t, got: 'the page opened' }); return null; } put(null); return t.vr && Date.now() - t.at < 864e5 ? t : null; };
