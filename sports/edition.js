// Which copy this is. The one on the web says false. tools/store.py makes the copy for the headset shop, and turns this on there.
export const STORE = false;
export const VERSION = 40; // shown in About, so you can tell an update has gone in. One more each time something is published
let off = false; // once is enough: asking twice would start the trip again
export const pass = () => { try { sessionStorage.shed = '1'; } catch { /* private window: the gate is open anyway */ } }; // the next page knows you came from one of ours, so it does not send you to the main menu or ask who you are
export const cameIn = () => !!globalThis.cameIn;
export const mainMenu = () => { if (off) return; off = true; pass(); travel('../hub/', 700); }; // time for the sign to be seen first
export const leaving = () => off;
// Off to another page. Changing the page in the middle of VR can bring the headset's browser down, so come out of VR first, properly, and only then go. The next page has to be asked for VR again: that is one more pull of the trigger.
const inVR = () => { try { return globalThis.vrNow?.() || null; } catch { return null; } }, nap = ms => new Promise(r => setTimeout(r, ms));
const cover = () => { const d = document.createElement('div'); d.id = 'going'; d.textContent = 'Loading'; d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#0a0e17;color:#fff;font:800 40px system-ui,sans-serif'; d.onclick = e => e.stopPropagation(); document.body.append(d); }; // nothing here to press any more
export const travel = (url, ms = 0) => setTimeout(async () => {
  if (globalThis.shedOne) { globalThis.shedOne.go(url || '../hub/'); return; } // the one-page copy never changes page: tools/one/one.js
  const s = !STORE && inVR(), step = globalThis.shedStep; step?.(s ? 'leaving VR' : 'leaving', (url || './').split('/').filter(q => /^\w+$/.test(q)).pop() || 'here');
  if (s) { cover(); await Promise.race([new Promise(r => { s.addEventListener('end', r); s.end().catch(r); }), nap(4000)]); await nap(500); step?.('out of VR'); }
  step?.('changing page');
  if (url) location.href = url; else location.reload();
}, ms);
// The picture stands still while the next page gets ready, so it has to say so. Drawn over the whole of a menu.
export const waitSign = (g, W, H, name, font = 'system-ui, sans-serif', tint = '#ffc93c', dark = 0.93, say = !STORE && inVR() ? 'You will come out of VR. Pull the trigger to go back in.' : 'Loading. The picture stops for a few seconds.') => { g.save(); g.fillStyle = `rgba(8,11,18,${dark})`; g.beginPath(); g.roundRect(0, 0, W, H, 40); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `800 ${Math.round(W * 0.085)}px ${font}`; g.fillText(name, W / 2, H * 0.4, W * 0.9); g.fillStyle = tint; g.fillRect(W / 2 - W * 0.05, H * 0.5, W * 0.1, H * 0.012); g.font = `600 ${Math.round(W * 0.036)}px ${font}`; g.fillText(say, W / 2, H * 0.6, W * 0.9); g.restore(); };
globalThis.addEventListener?.('click', e => { if (e.target.closest?.('nav a')) pass(); }, true);
globalThis.addEventListener?.('pageshow', () => { off = false; document.getElementById('going')?.remove(); }); // they pressed Back in the browser
