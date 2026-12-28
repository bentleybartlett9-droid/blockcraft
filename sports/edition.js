// Which copy this is. The one on the web says false. tools/store.py makes the copy for the headset shop, and turns this on there.
export const STORE = false;
let off = false; // once is enough: asking twice would start the trip again
export const mainMenu = () => { if (off) return; off = true; location.href = '../hub/'; };
globalThis.addEventListener?.('pageshow', () => { off = false; }); // they pressed Back in the browser
