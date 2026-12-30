// Lets you put the game on your headset, phone or computer with its own icon. The button only shows where the browser says it can be done.
let ask = null;
const place = () => document.querySelector('#start'), button = () => {
  let b = document.getElementById('install'); if (b || !place()) return b;
  b = document.createElement('button'); b.id = 'install'; b.textContent = 'Install the game'; b.hidden = true; place().append(b);
  b.onclick = async () => { if (!ask) return; const q = ask; ask = null; b.hidden = true; q.prompt(); const r = await q.userChoice.catch(() => null); if (r?.outcome !== 'accepted') { ask = q; } };
  return b;
};
const show = () => { const b = button(); if (b) b.hidden = !ask; else setTimeout(show, 200); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; show(); });
addEventListener('appinstalled', () => { ask = null; show(); });
navigator.serviceWorker?.register('../app-sw.js').catch(() => { /* it still plays, with internet */ });
