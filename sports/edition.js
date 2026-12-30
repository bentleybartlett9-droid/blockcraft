// Which copy this is. The one on the web says false. tools/store.py makes the copy for the headset shop, and turns this on there.
import { setOff } from './trip.js';
export const STORE = false;
export const VERSION = 34; // shown in About, so you can tell an update has gone in. One more each time something is published
let off = false; // once is enough: asking twice would start the trip again
export const pass = () => { try { sessionStorage.shed = '1'; } catch { /* private window: the gate is open anyway */ } }; // the next page knows you came from one of ours, so it does not send you to the main menu or ask who you are
export const cameIn = () => !!globalThis.cameIn;
export const mainMenu = () => { if (off) return; off = true; pass(); setOff('hub'); setTimeout(() => { location.href = '../hub/'; }, 160); }; // time for the sign to be seen first
export const leaving = () => off;
// The picture stands still while the next page gets ready, so it has to say so. Drawn over the whole of a menu.
export const waitSign = (g, W, H, name, font = 'system-ui, sans-serif', tint = '#ffc93c', dark = 0.93, say = 'Loading. The picture stops for a few seconds.') => { g.save(); g.fillStyle = `rgba(8,11,18,${dark})`; g.beginPath(); g.roundRect(0, 0, W, H, 40); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `800 ${Math.round(W * 0.085)}px ${font}`; g.fillText(name, W / 2, H * 0.4, W * 0.9); g.fillStyle = tint; g.fillRect(W / 2 - W * 0.05, H * 0.5, W * 0.1, H * 0.012); g.font = `600 ${Math.round(W * 0.036)}px ${font}`; g.fillText(say, W / 2, H * 0.6, W * 0.9); g.restore(); };
globalThis.addEventListener?.('click', e => { if (e.target.closest?.('nav a')) pass(); }, true);
globalThis.addEventListener?.('pageshow', () => { off = false; }); // they pressed Back in the browser
