// Which copy this is. The one on the web says false. tools/store.py makes the copy for the headset shop, and turns this on there.
export const STORE = false;
export const VERSION = 31; // shown in About, so you can tell an update has gone in. One more each time something is published
let off = false; // once is enough: asking twice would start the trip again
export const pass = () => { try { sessionStorage.shed = '1'; } catch { /* private window: the gate is open anyway */ } }; // the next page knows you came from one of ours, so it does not send you to the main menu or ask who you are
export const cameIn = () => !!globalThis.cameIn;
export const mainMenu = () => { if (off) return; off = true; pass(); location.href = '../hub/'; };
globalThis.addEventListener?.('click', e => { if (e.target.closest?.('nav a')) pass(); }, true);
globalThis.addEventListener?.('pageshow', () => { off = false; }); // they pressed Back in the browser
