// Your player at the cricket: eleven faces with their names, and the one you picked standing there with a bat. The same person as in the other sports.
import * as THREE from 'three';
import { Squad } from './players.js';
import { Body } from './replay.js';
import { WHO, myLook, wearing, figureWindow, head, onHeads, pickOne, nameIt, about, tick } from '../sports/hero.js';
import { STARS } from './stars.js';
export const nameOf = who => nameIt(who, 0);
const HEAD = new THREE.Vector3(-0.32, 1.72, 0.75), BAT = new THREE.Vector3(-0.2, 0.93, 0.32);

// o: { renderer, panel, assets, kit(), bat: a bat to hold, holds(): which one, fetch(who) -> done, picked(who), draw() }
export function buildYou(o) {
  const fig = figureWindow(o.renderer, o.panel), spin = new THREE.Group(); fig.stage.add(spin); fig.disc.scale.setScalar(0.62); let squad = null, body = null, held = '', busy = '', t = 0, n = 0; const bodies = {};
  o.bat.position.copy(BAT); o.bat.quaternion.set(0, 0.9945, -0.1045, 0); o.bat.userData.gloves.visible = false; o.bat.visible = false; spin.add(o.bat); onHeads(() => o.draw());
  function stand(who) {
    if (!o.assets.models[who + 'bat']) { if (busy !== who) { busy = who; o.fetch(who).then(ok => { if (busy === who) busy = ''; if (ok === false) return; /* no internet: try again the next time the page is drawn, not straight away for ever */ o.draw(); }); } return; }
    if (held !== o.holds()) o.bat.userData.set(held = o.holds()); busy = ''; const b = bodies[who] ??= (squad ??= Object.assign(new Squad(spin, o.assets)), squad.blobs.visible = false, new Body(squad, o.kit(), who + 'bat')); if (b === body) return;
    body?.p.show(false); body = b; b.p.show(true); if (b.p.asked !== o.kit()) b.p.kit(o.kit()); spin.rotation.y = 0; spin.updateMatrixWorld(true); o.bat.visible = true; b.pose(HEAD, o.bat, false, null); const x = b.p.root.position.x, z = b.p.root.position.z; for (const c of [b.p.root.position, o.bat.position]) { c.x -= x; c.z -= z; } b.held = o.bat.position.clone(); o.bat.position.copy(BAT);
  }
  let seen = '', stood = null, drawn = 0;
  const Y = {
    hide() { fig.glass.visible = false; },
    pick(who) { wearing({ ...myLook(), ...pickOne(who) }); o.picked(who); },
    face(g, x, y, size) { head(g, myLook().who, x, y, size); },
    // A button with your face on it and who you are.
    button(d, x, y, w, h, fn) { const who = myLook().who; d.btn(x, y, w, h, '', 0, fn, 1); d.buttons().at(-1).label = 'Your player'; head(d.g, who, x + 6, y + 6, h - 12); d.text('YOUR PLAYER', x + h + 4, y + 18, 18, '#5a4300', w - h - 12, 800); d.text('Tap to change', x + h + 4, y + 72, 18, '#5a4300', w - h - 12, 800); d.text(nameOf(who), x + h + 4, y + 46, 34, '#0b1638', w - h - 12, 900); },
    page(d, { MW, MH, foot }) {
      const { g, text, btn } = d, who = myLook().who; text('Choose your player', 44, 162, 52, '#fff', 860, 900);
      WHO.forEach((k, i) => {
        const x = 44 + (i % 6) * 148, y = 204 + (i / 6 | 0) * 212, on = k === who; btn(x, y, 138, 200, '', on, () => Y.pick(k)); d.buttons().at(-1).label = nameOf(k); if (on) { g.strokeStyle = '#ffc93c'; g.lineWidth = 9; g.stroke(); }
        head(g, k, x + 7, y + 16, 124); text(nameOf(k), x + 69, y + 174, 29, on ? '#0b1638' : '#fff', 130, 900, 'center');
        if (on) tick(g, x + 116, y + 26);
      });
      const [X, Y0, W, H] = [952, 136, 444, 664], q = g.createRadialGradient(X + W / 2, Y0 + H * 0.45, 20, X + W / 2, Y0 + H / 2, H * 0.62), u = 2.3 / MW; q.addColorStop(0, '#ffffff38'); q.addColorStop(1, '#00000055'); g.fillStyle = q; g.beginPath(); g.roundRect(X, Y0, W, H, 18); g.fill();
      fig.glass.position.set((X + W / 2 - MW / 2) * u, (MH / 2 - Y0 - 50 - (H - 50) / 2) * u, 0.002); fig.glass.scale.set(W * u, (H - 50) * u, 1); fig.cam.aspect = W / (H - 50); fig.glass.visible = true; text(`You are ${nameOf(who)}`, X + W / 2, Y0 + 38, 40, '#ffc93c', W - 30, 900, 'center'); stand(who); if (busy) text('Getting them ready', X + W / 2, Y0 + H - 36, 28, '#fff', W - 20, 600, 'center');
      text(about(who) || 'Wears your team colours. The same player as in the other sports.', 44, 646, 30, about(who) ? '#ff8fd0' : '#c9d4f4', 880, 600); foot(who);
    },
    tick(dt, open, xr) { if (!open) { fig.glass.visible = false; return; } if (!fig.glass.visible || !body) return; if (xr) { const k = myLook().who + o.holds(); if (k !== seen || body !== stood) { seen = k; stood = body; drawn = 0; } if (drawn > 60 || ++n % 2) return; drawn++; } /* in the headset they turn for a moment and then stand still */ t += dt * (xr ? 2 : 1); spin.rotation.y = Math.PI + Math.sin(t * 0.7) * 0.85; o.bat.position.copy(body.held); const own = STARS[myLook().who]?.pose; o.bat.visible = !own; if (own && body === bodies[myLook().who]) { body.p.root.position.set(0, 0, 0); body.p.root.rotation.set(0, Math.PI, 0); own(body.p.root, o.assets.models[myLook().who + 'bat'].scene, t); } const c = fig.cam, tall = Math.max(2.02, 1.15 / c.aspect), d = 7; c.fov = 2 * Math.atan(tall / 2 / d) * 180 / Math.PI; c.position.set(0, 1.35, d); c.lookAt(0, tall / 2 - 0.12, 0); c.updateProjectionMatrix(); fig.snap(); },
    get body() { return body; }, fig, special: who => !!STARS[who],
  };
  return Y;
}
