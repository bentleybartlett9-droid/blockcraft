// Real alley recordings, all CC0 (sounds/CREDITS.md), placed in the room so you hear where they come from.
import { mixer } from '../sports/mixer.js';
import { band } from '../sports/music.js';
import { toonSounds } from '../sports/toonsound.js';
let ctx, out, hall, fans, table = {}, pins, noise, rolling, last = {}; const buf = {};
const get = async (n, url) => { const r = await fetch(new URL(url, import.meta.url)); if (!r.ok) throw new Error(`${url}: ${r.status}`); buf[n] = await ctx.decodeAudioData(await r.arrayBuffer()); };
export const heard = []; // what has been played, for the tests
export function startAudio() {
  if (ctx) { ctx.resume?.(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; ctx = new X();
  const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -12; squash.ratio.value = 4; squash.attack.value = 0.002; const D = mixer(ctx); squash.connect(D.all); band(ctx, D.music); out = ctx.createGain(); out.gain.value = 0.9; out.connect(D.lane('game', squash)); fans = ctx.createGain(); fans.gain.value = 0.9; fans.connect(D.lane('crowd', squash));
  const sr = ctx.sampleRate, ir = ctx.createBuffer(2, sr * 1.1, sr); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let lp = 0; for (let i = 0; i < a.length; i++) { const t = i / sr; lp += ((Math.random() * 2 - 1) - lp) * 0.4; a[i] = t < 0.012 ? 0 : lp * Math.exp(-t * 5.5); } }
  const con = ctx.createConvolver(); con.buffer = ir; hall = ctx.createGain(); hall.gain.value = 0.3; hall.connect(con).connect(out);
  noise = ctx.createBuffer(1, sr, sr); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const quiet = e => console.warn('Sound not loaded:', e.message);
  fetch(new URL('sounds/pins.json', import.meta.url)).then(r => r.json()).then(t => { table = t; }).catch(quiet); get('pins', 'sounds/pins.ogg').catch(quiet);
  get('roll', 'sounds/roll.ogg').then(() => { rolling = place(0, 0.1, 0, 2.5); rolling.g.gain.value = 0; rolling.s = ctx.createBufferSource(); rolling.s.buffer = buf.roll; rolling.s.loop = true; rolling.f = ctx.createBiquadFilter(); rolling.f.type = 'lowpass'; rolling.f.frequency.value = 3000; rolling.s.connect(rolling.f).connect(rolling.g); rolling.s.start(); }).catch(quiet);
  get('alley', 'sounds/alley.ogg').then(() => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf.alley; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(0.16, ctx.currentTime, 1.5); s.connect(g).connect(fans); s.start(); }).catch(quiet);
  for (const n of ['claps', 'team', 'team2']) get(n, `../cricket/sounds/${n}.ogg`).catch(quiet);
}
export const soundsReady = () => Object.keys(buf);
function place(x, y, z, ref = 5) { const g = ctx.createGain(), p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 0.8; set(p, x, y, z); g.connect(p); p.connect(out); p.connect(hall); return { g, p }; }
const set = (p, x, y, z) => { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); };
export function listen(p, f, u) { if (!ctx) return; const L = ctx.listener; if (L.positionX) { [L.positionX.value, L.positionY.value, L.positionZ.value] = [p.x, p.y, p.z]; [L.forwardX.value, L.forwardY.value, L.forwardZ.value] = [f.x, f.y, f.z]; [L.upX.value, L.upY.value, L.upZ.value] = [u.x, u.y, u.z]; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); } }
function clip(kind, vol, x, y, z, rate = 1, low = 0) {
  heard.push(kind); const t = table[kind]; if (!ctx || !buf.pins || !t) return; let i = Math.floor(Math.random() * t.length); if (t.length > 1 && i === last[kind]) i = (i + 1) % t.length; last[kind] = i;
  const s = ctx.createBufferSource(), e = place(x, y, z); s.buffer = buf.pins; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); e.g.gain.value = vol; if (low) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; s.connect(f).connect(e.g); } else s.connect(e.g); s.start(0, t[i][0], t[i][1]);
}
function swell(n, vol, dur, when = 0) { heard.push(n); if (!ctx || !buf[n]) return; const t = ctx.currentTime + when, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + dur, 0.5); s.connect(g); g.connect(fans); s.start(t); s.stop(t + dur + 3); }
function note(f, when, dur, vol, type = 'triangle') { if (!ctx) return; const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 2600; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.3); o.connect(l).connect(g); g.connect(out); g.connect(hall); o.start(t); o.stop(t + dur * 3); }
const tune = (list, vol, step = 0.1, dur = 0.24) => list.forEach((f, i) => { note(f, i * step, dur, vol, 'sawtooth'); note(f * 2, i * step, dur, vol * 0.4); });
// Cartoon noises, from the TV over the lane.
let tv; const speaker = () => (tv ??= place(-0.4, 2.7, -4.6, 6)).g;
const TOON = toonSounds(() => ({ ctx, noise, out: speaker() }));
export const TOON_SOUNDS = Object.keys(TOON);
let lastKnock = 0;
export const sfx = {
  duck(on) { if (ctx && out && on !== last.duck) { last.duck = on; out.gain.setTargetAtTime(on ? 0.4 : 0.9, ctx.currentTime, on ? 0.07 : 0.4); } }, // quieter while your friend is talking
  roll(speed, x, z, gutter) { if (!rolling) return; const t = ctx.currentTime; rolling.g.gain.setTargetAtTime(speed < 0.2 ? 0 : Math.min(1, 0.25 + speed * 0.1) * (gutter ? 1.25 : 1), t, 0.05); rolling.s.playbackRate.setTargetAtTime(0.55 + speed * 0.07, t, 0.05); rolling.f.frequency.setTargetAtTime(gutter ? 900 : 2200 + speed * 260, t, 0.05); set(rolling.p, x, 0.1, z); },
  drop(v, x, z) { clip('drop', Math.min(1.1, 0.3 + v * 0.28), x, 0.05, z, 0.9); },
  gutter(x, z) { clip('drop', 0.8, x, 0, z, 0.66, 1500); },
  crash(speed, down, z, far = 1) { clip('crash', Math.min(1.5, 0.35 + speed * 0.11) * far, 0, 0.3, z, 0.96 + speed * 0.008); if (down > 7) clip('strike', 0.95 * far, 0, 0.3, z); },
  next(x, z, down) { clip(down > 7 ? 'strike' : 'crash', 0.5, x, 0.3, z, 0.95); }, // on the lane beside yours
  knock(J, x, z) { const t = ctx?.currentTime || 0; if (t - lastKnock < 0.022) return; lastKnock = t; clip('knock', Math.min(1, 0.06 + J * 0.13), x, 0.2, z, 0.92 + Math.random() * 0.2, Math.min(12000, 2200 + J * 1500)); },
  machine() { clip('machine', 0.5, 0, 0.8, -18.6, 1); }, back() { clip('return', 0.55, 1.02, 0.5, 1.6); },
  ding() { tune([988, 1319], 0.08, 0.1); }, pick() { clip('knock', 0.14, 0.5, 0.7, 1.5, 0.6, 900); }, click() { note(620, 0, 0.06, 0.09); }, hover() { note(430, 0, 0.03, 0.03); },
  strike(run) { tune([392, 494, 587, 784, ...(run > 1 ? [988] : []), ...(run > 2 ? [1175, 1568] : [])], 0.075); swell('claps', 0.32 + Math.min(run, 3) * 0.08, 1.6 + run * 0.5, 0.25); if (run > 1) swell(run % 2 ? 'team2' : 'team', 0.4, 1.8, 0.15); },
  toon(n) { heard.push('toon ' + n); if (ctx && ctx.state === 'running') TOON[n]?.(); }, post(x, z) { clip('knock', 1.1, x, 0.2, z, 0.55, 2600); clip('drop', 0.6, x, 0.1, z, 1.2); }, beep(hi) { note(hi ? 1320 : 880, 0, 0.09, 0.09, 'square'); }, buzzer() { note(196, 0, 0.7, 0.12, 'sawtooth'); note(208, 0, 0.7, 0.1, 'sawtooth'); }, lose() { tune([392, 370, 349, 262], 0.06, 0.2, 0.3); },
  spare() { tune([440, 554, 659], 0.06, 0.09); swell('claps', 0.22, 1.1, 0.2); }, win() { tune([523, 523, 523, 698, 880, 1047], 0.08, 0.13, 0.3); swell('claps', 0.5, 3.5, 0.1); swell('team', 0.4, 2, 0.3); },
};
