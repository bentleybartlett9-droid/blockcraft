// Real recordings (listed in sounds/CREDITS.md, with who made them; the full shots are CC BY and must keep their credit). Until they arrive, or if one fails to load, synthesised versions play.
import { mixer, level } from '../sports/mixer.js';
import { band } from '../sports/music.js';
const rec = {}, lastPick = {}, more = []; let roar = 0; export const alsoLoad = n => more.push(n); let teamPick = Math.random() < 0.5; let table = {}, bed, rainBed; // another sport's own recordings, from sports/sounds
let small = 1, ctx, noise, crowd, master, hall, rainG, voice = true, stands, middle, clean, bus, under, aside, desks, fans, says, ducked = 1;
const rec_ = async n => { const r = await fetch(new URL(`sounds/${n}.ogg`, import.meta.url)); if (!r.ok) throw new Error(`${n}: ${r.status}`); rec[n] = await (CROWD.has(n) ? new OfflineAudioContext(2, 1, 32000) : ctx).decodeAudioData(await r.arrayBuffer()); };
const CROWD = new Set(['crowd', 'cheer', 'claps', 'rain', 'team', 'team2', 'roar', 'roar2']); // long ones, with nothing in them above what this can hold: a third less to keep
const left = () => ctx.state === 'closed'; // they have gone off to another sport
async function loadSounds() {
  const get = n => rec_(n).catch(e => console.warn('Sound not loaded:', e.message));
  try { table = await (await fetch(new URL('sounds/hits.json', import.meta.url))).json(); } catch { table = {}; }
  for (const n of ['hits', 'crowd', 'cheer', 'claps', 'team', 'team2', 'roar', 'roar2', 'bagtime', 'bagwho']) { if (left()) return; await get(n); } if (left()) return; if (wet) await rainy(); // one at a time: all at once is a lot to ask of a headset that is still loading the ground
  for (const n of more) try { const u = new URL(`../sports/sounds/${n}`, import.meta.url).href, [t, b] = await Promise.all([fetch(u + '.json').then(r => r.json()), fetch(u + '.ogg').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a))]); rec[n] = b; for (const k in t) { table[k] = t[k]; table[k].from = n; } } catch (e) { console.warn('Sound not loaded:', e.message); }
  if (left()) return; const loop = (n, to) => { const s = ctx.createBufferSource(); s.buffer = rec[n]; s.loop = true; s.connect(to); s.start(); };
  if (rec.crowd) { bed.gain.setTargetAtTime(0.12, ctx.currentTime, 0.5); crowd.gain.setTargetAtTime(0.012, ctx.currentTime, 0.5); loop('crowd', bed); }
}
let wet = false, raining = null; const rainy = () => raining ??= rec_('rain').then(() => { rainG.disconnect(); const s = ctx.createBufferSource(); s.buffer = rec.rain; s.loop = true; s.connect(rainBed); s.start(); }).catch(e => { raining = null; console.warn('Sound not loaded:', e.message); }); // only once it rains
addEventListener('pagehide', e => { if (e.persisted || !ctx) return; for (const n in rec) delete rec[n]; ctx.close().catch(() => {}); });
// One strike from the hits file, never the same take twice running, a touch different each time.
export function play(kind, vol, rate = 1, wet = 0, low = 0) {
  const t = table[kind], from = rec[t?.from || 'hits']; if (!ctx || !from || !t) return false;
  let i = Math.floor(Math.random() * t.length); if (t.length > 1 && i === lastPick[kind]) i = (i + 1) % t.length; lastPick[kind] = i;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = from; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = vol;
  if (low) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; s.connect(f).connect(g); } else s.connect(g);
  out(g, wet); s.start(0, t[i][0], t[i][1]); return true;
}
// A longer crowd recording, faded out after `dur` seconds.
function swell(n, vol, dur, when = 0, fade = 0.9) {
  if (!ctx || !rec[n]) return false; const t = ctx.currentTime + when, s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = rec[n]; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + dur, fade); s.connect(g).connect(fans); s.start(t); s.stop(t + dur + fade * 6); return true;
}
export const soundsReady = () => Object.keys(rec);
export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  setInterval(() => { if (ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume().catch(() => {}); }, 1000); // a headset can leave sound asleep, above all when the party moved you here
  const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = 0.002; desks = mixer(ctx); squash.connect(desks.all); band(ctx, desks.music);
  // Three kinds of sound share the squash, each with its own level: the game (master), the crowd (fans) and people shouting (says).
  const lane = k => { const a = ctx.createGain(); a.gain.value = 0.9; a.connect(desks.lane(k, squash)); return a; }; master = lane('game'); fans = lane('crowd'); says = lane('voice'); bus = master;
  // The bat has its own way out, so the crowd never squashes it, and the crowd dips for a moment under each strike.
  const lid = ctx.createDynamicsCompressor(); lid.threshold.value = -4; lid.knee.value = 3; lid.ratio.value = 16; lid.attack.value = 0.001; lid.release.value = 0.08; const loud = ctx.createGain(); loud.gain.value = 1.5; const top = ctx.createWaveShaper(), bend = new Float32Array(2001); for (let i = 0; i < 2001; i++) { const x = (i - 1000) / 500, a = Math.abs(x); bend[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); } top.curve = bend; const half = ctx.createGain(); half.gain.value = 0.5; lid.connect(loud).connect(half).connect(top).connect(desks.game); /* rounded off at the top, never cut */ middle = ctx.createGain(); middle.gain.value = 0.85; middle.connect(lid); clean = ctx.createGain(); { // clean: the real recordings of a bat. They were filmed from the boundary, which leaves only the tink, like a golf club. This gives the wood its body back, takes the edge off, and makes it loud, rounded off at the top and never cut
    let to = clean; for (const [type, f, db, q] of [['lowshelf', 260, 1, 0.7], ['peaking', 700, 4, 0.6], ['highshelf', 2300, -8, 0.7]]) { const e = ctx.createBiquadFilter(); e.type = type; e.frequency.value = f; e.gain.value = db; e.Q.value = q; to = to.connect(e); } const up = ctx.createGain(), cap = ctx.createWaveShaper(); up.gain.value = 0.5 * 1.8; cap.curve = bend; to.connect(up).connect(cap).connect(desks.game); } stands = ctx.createGain(); under = ctx.createGain(); stands.connect(under).connect(fans); aside = ctx.createGain(); aside.connect(master);
  const sr = ctx.sampleRate; noise = ctx.createBuffer(1, sr * 4, sr);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // The ring of the stands: a couple of slaps off the far side, then a soft tail.
  const ir = ctx.createBuffer(2, sr * 1.6, sr); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let lp = 0; for (let i = 0; i < a.length; i++) { const t = i / sr; lp += ((Math.random() * 2 - 1) - lp) * 0.35; a[i] = t < 0.04 ? 0 : lp * Math.exp(-t * 4.2) * 0.5; } for (const [t, v] of [[0.19 + c * 0.03, 0.9], [0.36 - c * 0.04, 0.6], [0.52, 0.3]]) for (let i = 0; i < sr * 0.01; i++) a[Math.floor(t * sr) + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / sr * 400); }
  const con = ctx.createConvolver(); con.buffer = ir; hall = ctx.createGain(); hall.gain.value = 0.35; hall.connect(con).connect(master);
  // Crowd bed: voices are noise pushed through moving vowel-like bands, left and right.
  crowd = ctx.createGain(); crowd.gain.value = 0.05; crowd.connect(stands);
  for (let i = 0; i < 10; i++) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), fl = ctx.createGain(), p = ctx.createStereoPanner(), f = [260, 380, 520, 700, 860, 1150, 1500, 2100, 2700, 3400][i];
    s.buffer = noise; s.loop = true; s.loopStart = Math.random() * 2; s.loopEnd = 3 + Math.random(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2.2; v.gain.value = [1, 1.2, 1.3, 1.1, 0.9, 0.65, 0.4, 0.24, 0.14, 0.08][i] * 0.9; p.pan.value = (i % 2 ? 1 : -1) * 0.6;
    l.frequency.value = 0.11 + Math.random() * 0.5; lg.gain.value = v.gain.value * 0.45; fl.gain.value = f * 0.12; l.connect(lg).connect(v.gain); l.connect(fl).connect(b.frequency); l.start(); s.connect(b).connect(v).connect(p).connect(crowd); s.start();
  }
  rainG = ctx.createGain(); rainG.gain.value = 0; rainG.connect(master); const rs = ctx.createBufferSource(), rf = ctx.createBiquadFilter(); rs.buffer = noise; rs.loop = true; rf.type = 'highpass'; rf.frequency.value = 1800; rs.connect(rf).connect(rainG); rs.start();
  bed = ctx.createGain(); bed.gain.value = 0; bed.connect(stands); rainBed = ctx.createGain(); rainBed.gain.value = 0; rainBed.connect(master); loadSounds();
}
function out(g, wet) { g.connect(bus); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(hall); } }
function burst(freq, q, dur, vol, type = 'bandpass', when = 0, wet = 0) {
  if (!ctx) return; const t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f).connect(g); out(g, wet); s.start(t, Math.random() * 3); s.stop(t + dur);
}
function tone(f0, f1, dur, vol, type = 'sine', when = 0, wet = 0) {
  if (!ctx) return; const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g); out(g, wet); o.start(t); o.stop(t + dur);
}
// Struck wood: a few unrelated pitches that die away fast.
const clamp01 = n => Math.min(1, Math.max(0, n));
const wood = (base, ring, vol, wet, when = 0) => [[1, 1], [2.32, 0.6], [4.25, 0.36], [6.63, 0.18]].forEach(([k, v]) => tone(base * k * (0.98 + Math.random() * 0.04), base * k * 0.93, ring / Math.sqrt(k), vol * v, 'sine', when, wet));
// What the stupid cricket bats sound like. q: how well you hit it. v: how loud.
function silly(b, q, v) {
  const k = 0.55 + q * 0.45; v *= b.plank || b.thong ? 1.5 : 2.1; if (b.plastic) { tone(520, 455, 0.16, v * 0.75 * k, 'triangle', 0, 0.35); tone(1190, 1080, 0.07, v * 0.3 * k, 'sine', 0, 0.3); tone(210, 160, 0.13, v * 0.5, 'sine', 0, 0.2); burst(1500, 1.4, 0.02, v * 0.6); } // hollow: bonk
  else if (b.plank) { wood(236, 0.12, v * 0.75, 0.4); wood(171, 0.09, v * 0.5, 0.3, 0.012); burst(700, 0.8, 0.05, v * 0.9); for (let i = 0; i < 4; i++) tone(2700 + Math.random() * 1500, 2600, 0.03, v * 0.1, 'sine', 0.03 + i * 0.028, 0.2); } // a loose old plank, with its nails rattling
  else if (b.snag) { burst(420, 0.8, 0.09, v * 1.2, 'lowpass'); tone(150, 70, 0.12, v * 0.7); for (let i = 0; i < 7; i++) { const f = 260 + Math.random() * 420; tone(f, f * (Math.random() < 0.5 ? 1.8 : 0.55), 0.045 + Math.random() * 0.04, v * 0.22, 'sine', 0.02 + i * 0.03 * (1 + Math.random() * 0.4), 0.05); burst(900 + Math.random() * 1400, 4, 0.03, v * 0.35, 'bandpass', 0.02 + i * 0.03); } } // splat
  else if (b.thong) { burst(2300, 0.5, 0.02, v * 1.5, 'highpass', 0, 0.6); burst(950, 0.7, 0.07, v * 1.4, 'bandpass', 0, 0.7); tone(210, 88, 0.1, v * 0.7, 'sine', 0, 0.3); burst(1300, 0.9, 0.05, v * 0.5, 'bandpass', 0.075, 0.4); tone(140, 95, 0.07, v * 0.3, 'triangle', 0.075, 0.2); } // slap, and it flaps back
}
export const sfx = {
  // Ball on bat. The harder and truer you hit it the bigger the crack; the toe and the shoulder thud; an edge snicks. Proper bats all sound very nearly the same, whatever they weigh. The stupid ones make their own noise.
  bat(q, speed, edge = false, kind = {}) {
    if (!ctx) return; const w = kind.silly || kind.baseball ? kind.weight || 1 : Math.pow(kind.weight || 1, 0.25), V = Math.min(1, 0.42 + speed / 30), b = 410 / Math.sqrt(w), real = rec.hits && table.bat, crack = kind.baseball && table.crack ? 'crack' : 'bat', ours = real && crack === 'bat' ? 0.3 : 1, t = ctx.currentTime, sweet = q > 0.55; let v = V * (kind.hush || 1);
    stands.gain.cancelScheduledValues(t); stands.gain.setTargetAtTime(0.3 * small, t, 0.01); stands.gain.setTargetAtTime(small, t + 0.22, 0.25); bus = middle;
    if (real && crack === 'bat') { // a real bat: only recordings, with nothing made up put on top
      const s = clamp01((speed - 3) / 25), hard = 0.2 + 0.8 * Math.pow(s, 1.2), h = kind.hush || (kind.silly ? 0.62 : 1), r = 1 / Math.sqrt(w); bus = clean;
      if (edge) play('knock', h * (0.34 + 0.2 * s), 1.6 * r, 0.03); // a nick: a small, high tick
      else if (sweet && speed > 10) { const k = h * hard * (0.82 + 0.18 * clamp01((q - 0.55) / 0.4)); play('bat', 1.25 * k, 0.94 * r, 0.05 + 0.12 * s * s); play('knock', 0.5 * k, 0.85 * r, 0.03); } // the crack, and the willow under it
      else if (sweet) play('knock', h * (0.4 + 0.5 * clamp01(speed / 10)), r, 0.03); // a block or a push
      else { const c = clamp01(q / 0.55); play('bat', h * (0.4 + 0.5 * s), (0.88 + 0.1 * c) * r, 0.04, 2600 + 4400 * c); } // off the toe or up high: lower and duller, but still wood
      bus = middle;
    } else if (edge) { if (real) play('tap', v * 1.1, 1.65, 0.25); burst(5600, 1.4, 0.016, v * 0.9); wood(1350 / Math.sqrt(w), 0.04, v * 0.4, 0.25); if (!real) burst(2600, 1, 0.02, v * 0.5); }
    else if (sweet) {
      const big = Math.max(0, (q - 0.55) / 0.45) * v; if (real) play(crack, v * (crack === 'bat' ? 1.9 : 1.5), 1.02 / Math.sqrt(w), 0.4 + big * 0.5); burst(3600, 0.6, 0.012, v * ours * (real ? 0.55 : 1.3), 'highpass', 0, 0.9); burst(1650, 1, 0.034, v * ours * (real ? 0.4 : 0.9), 'bandpass', 0, 0.8); // a real hit on a real bat, with only a little weight put under it
      wood(b, kind.w < 0.95 ? 0.07 : 0.11, v * ours * (real ? 0.42 : 0.75), 0.7); tone(172 / Math.sqrt(w), 58, 0.15, v * (ours < 1 ? 0.4 : 0.75) * Math.min(1.3, w), 'sine', 0, 0.25); if (big > 0.7) burst(1200, 0.7, 0.05, 0.3 * big, 'bandpass', 0.17, 0.9); // off the far stand
    } else { if (real) play('tap', v * 1.35, 0.7 / Math.sqrt(w), 0.2, 2300); burst(850, 0.9, 0.045, v * 0.7); wood(b * 0.6, 0.06, v * 0.5, 0.2); tone(118, 54, 0.12, v * 0.65); }
    v = V; if (kind.hush) silly(kind, q, v); if (kind.glass) sfx.clink(q); if (kind.bong) { if (!kind.glass) tone(330, 170, 0.09, v * 0.6, 'triangle', 0, 0.2); if (!kind.glass) burst(1900, 1.2, 0.03, v * 0.5); for (let i = 0; i < 9; i++) { const f = 150 + Math.random() * 170; tone(f, f * 1.9, 0.05 + Math.random() * 0.03, v * (0.34 - i * 0.022), 'sine', 0.07 + i * 0.05 + Math.random() * 0.02, 0.1); } } if (kind.bag) { for (let i = 0; i < 16; i++) burst(3200 + Math.random() * 5200, 1.6, 0.012 + Math.random() * 0.02, v * 0.3 * Math.random(), 'bandpass', Math.random() * 0.2); burst(300, 0.6, 0.11, v * 0.7, 'lowpass'); } // glass rings, a plastic bottle bonks and its water bubbles, a bag crinkles
    bus = master;
  },
  // Ball on strings: a hollow pop, higher and cleaner from the middle. Baseball: a crack of wood, or the thump of a glove.
  strings(v, q = 1) { if (!ctx) return; const k = Math.min(1, 0.35 + v / 38); bus = middle; if (play('racket', k * 1.25, 0.94 + q * 0.1, 0.3)) { tone(170, 80, 0.07, k * 0.3); if (q < 0.45) burst(520, 0.7, 0.06, k * 0.4); bus = master; return; } tone(330 + q * 130, 150, 0.075, k * 0.9, 'sine', 0, 0.35); tone(780 + q * 260, 520, 0.05, k * 0.3, 'triangle', 0, 0.3); burst(1500, 0.8, 0.022, k * 0.9, 'bandpass', 0, 0.35); burst(4200, 1, 0.009, k * 0.5, 'highpass'); if (q < 0.45) burst(520, 0.7, 0.06, k * 0.6); bus = master; },
  rim(v) { if (!ctx) return; const k = Math.min(1, 0.4 + v / 40); bus = middle; tone(1240, 900, 0.07, k * 0.35, 'triangle', 0, 0.2); tone(2130, 1800, 0.05, k * 0.16, 'square', 0, 0.2); burst(2600, 2.2, 0.03, k * 0.9); tone(180, 90, 0.08, k * 0.4); bus = master; }, // off the frame
  burstPop() { if (!ctx) return; bus = middle; burst(1800, 0.5, 0.05, 1.1, 'bandpass', 0, 0.4); burst(5200, 0.8, 0.02, 0.7, 'highpass'); tone(420, 90, 0.06, 0.5); bus = master; }, // a balloon
  netcord() { burst(420, 0.8, 0.1, 0.4); tone(190, 120, 0.12, 0.2); },
  clink(q) { const f = 1900 + Math.random() * 250; [[1, 1, 0.34], [1.52, 0.55, 0.22], [2.63, 0.4, 0.16], [3.9, 0.2, 0.09]].forEach(([k, v, d]) => tone(f * k, f * k * 0.995, d * (0.6 + q * 0.6), v * 0.16, 'sine', 0.004, 0.5)); }, // glass
  tap() { if (play('tap', 0.16, 0.7, 0, 1800)) return; tone(160, 90, 0.05, 0.12); },
  bounce() { if (play('tbounce', 0.55) || play('bounce', 0.5)) return; tone(125, 48, 0.09, 0.45); burst(420, 0.8, 0.045, 0.35); burst(2600, 1, 0.015, 0.1); },
  stumps() { if (play('stumps', 1.1, 1.05, 0.5)) return; burst(3000, 0.7, 0.03, 0.9, 'highpass', 0, 0.6); for (let i = 0; i < 6; i++) wood(520 + Math.random() * 420, 0.09, 0.5 / (1 + i * 0.35), 0.5, i * (0.03 + Math.random() * 0.035)); wood(1500, 0.05, 0.22, 0.4, 0.33); wood(1700, 0.05, 0.16, 0.4, 0.45); },
  glove() { if (play('glove', 0.5, 0.9, 0.12)) return; burst(520, 0.7, 0.06, 0.7); burst(1900, 0.8, 0.02, 0.35); tone(140, 70, 0.07, 0.4); },
  step() { if (play('step', 0.3)) return; burst(220, 0.9, 0.06, 0.2); burst(1400, 0.7, 0.03, 0.04); },
  whoosh(v) { if (play('whoosh', Math.min(0.5, v * 0.022), 0.85)) return; burst(700, 0.8, 0.16, Math.min(0.3, v * 0.012)); },
  click() { tone(700, 900, 0.05, 0.15); }, coin() { tone(990, 990, 0.07, 0.16); setTimeout(() => tone(1320, 1320, 0.22, 0.16), 70); }, nope() { tone(220, 170, 0.16, 0.14); },
  cheer(level, dur) {
    if (ctx && rec.cheer && rec.claps) {
      const t = ctx.currentTime, g = bed.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.12 + level * 0.25, t, 0.2); g.setTargetAtTime(0.12, t + dur, 1.5);
      if (level > 0.6) { roar ^= 1; if (swell(roar ? 'roar' : 'roar2', level * 1.05, dur + 3, 0, 1.4)) swell('cheer', level * 0.4, dur + 1, 0.15, 1.1); else swell('cheer', level * 0.9, dur + 1.5, 0.05, 1.1); } swell('claps', 0.25 + level * 0.45, dur + 1, level > 0.6 ? 0.5 : 0.1, 1); return;
    }
    if (!ctx) return; const t = ctx.currentTime, g = crowd.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.05 + level * 0.5, t, 0.16); g.setTargetAtTime(0.05, t + dur, 1.3);
    for (let i = 0; i < level * 150; i++) burst(1000 + Math.random() * 1500, 1.4, 0.022, 0.07 * level * Math.random(), 'bandpass', 0.3 + Math.random() * dur * 1.6);
  },
  slowclap(secs) { // the whole crowd clapping together, quicker and quicker as the bowler comes in
    if (!ctx || !rec.claps) return; const s = ctx.createBufferSource(), g = ctx.createGain(), t0 = ctx.currentTime + 0.05; s.buffer = rec.claps; s.loop = true; g.gain.value = 0.0001; let t = t0, gap = 0.56; while (t < t0 + secs) { const k = 0.35 + 0.5 * (t - t0) / secs; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(k, t + 0.018); g.gain.setTargetAtTime(0.0001, t + 0.05, 0.035); t += gap; gap = Math.max(0.24, gap * 0.9); } s.connect(g).connect(fans); s.start(t0); s.stop(t + 0.3);
  },
  size(k) { small = k; if (ctx) { stands.gain.cancelScheduledValues(ctx.currentTime); stands.gain.setTargetAtTime(k, ctx.currentTime, 0.3); } }, // how many people there are to hear: a few in the backyard, thousands anywhere else
  duck(on) { if (pal !== on) { pal = on; settle(); } }, // the crowd drops back while your friend is talking
  sniff(T = 1.6) { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = noise; s.loop = true; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.12); for (let i = 1; i < 9; i++) g.gain.linearRampToValueAtTime(0.38 + 0.22 * Math.random(), t + 0.12 + (T - 0.2) * i / 9); g.gain.linearRampToValueAtTime(0.0001, t + T); for (const [f0, f1, q, v] of [[1500, 3100, 2.4, 1], [4200, 6400, 1.6, 0.5], [620, 900, 2, 0.5]]) { const f = ctx.createBiquadFilter(), a = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + T); a.gain.value = v; s.connect(f).connect(a).connect(g); } g.connect(master); s.start(t, Math.random()); s.stop(t + T + 0.05); },
  yell(n, vol) { if (!ctx || !rec[n]) return false; const s = ctx.createBufferSource(), g = ctx.createGain(), w = ctx.createGain(); s.buffer = rec[n]; s.playbackRate.value = 0.97 + Math.random() * 0.07; g.gain.value = vol * 1.1; w.gain.value = 0.5 * level('voice'); s.connect(g).connect(says); g.connect(w).connect(hall); s.start(); return true; }, // somebody on the field, with the ring of the ground behind it
  team() { teamPick = !teamPick; swell(teamPick ? 'team' : 'team2', 0.85, 3.4, 0.12, 0.3); }, // the fielding side has a wicket: eleven players yelling at once
  bark(k = 1, vol = 0.5) { return play('bark', vol * 0.6, k, 0.5); }, // k: how high. A small dog yaps higher
  // Splitting wood.
  snap() { if (!ctx) return; bus = middle; burst(4200, 0.6, 0.02, 1.3, 'highpass', 0, 0.6); burst(1500, 1.1, 0.05, 1.1); wood(690, 0.05, 0.6, 0.3); for (let i = 0; i < 7; i++) burst(1800 + Math.random() * 3200, 1.8, 0.018, 0.5 * Math.random(), 'bandpass', 0.03 + Math.random() * 0.16); bus = master; },
  shells(at, v = 0.8) { if (!ctx) return; bus = stands; for (const w of at) { const k = v * (0.65 + Math.random() * 0.35), t = w + 0.12; burst(95, 0.7, 0.7, k * 1.5, 'lowpass', t, 0.5); tone(74, 32, 0.45, k * 0.55, 'sine', t, 0.4); burst(900, 0.6, 0.1, k * 0.3, 'bandpass', t, 0.5); for (let i = 0; i < 9; i++) burst(2600 + Math.random() * 2600, 1.6, 0.03, k * 0.08 * Math.random(), 'bandpass', t + 0.35 + Math.random() * 0.8, 0.5); } bus = master; }, // rockets over the stands: a thump and a crackle, and never a whistle
  flames(when = 0) { if (!ctx) return; bus = stands; burst(240, 0.6, 1, 0.85, 'lowpass', when, 0.3); burst(620, 0.5, 0.6, 0.28, 'bandpass', when + 0.03, 0.3); bus = master; },
  rain(on) { wet = on; if (ctx && on && rec.crowd) rainy(); if (ctx) rainBed.gain.setTargetAtTime(on ? 0.4 : 0, ctx.currentTime, 0.5); if (ctx) rainG.gain.setTargetAtTime(on ? 0.035 : 0, ctx.currentTime, 0.5); },
};
export const wires = () => ctx && ctx.state === 'running' ? { ctx, noise, out: aside || master } : null; // for noises made somewhere else
// The umpires and callers in the other sports: the browser's own voice, where it has one.
export function speak(text, on) { try { if (!on || !ctx || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1.12; u.volume = level('voice') * level('all'); const vs = speechSynthesis.getVoices(); u.voice = vs.find(v => v.lang === 'en-AU') || vs.find(v => v.lang === 'en-GB') || vs.find(v => v.lang?.startsWith('en')) || null; speechSynthesis.speak(u); } catch { /* no voice */ } }
// The way in for the commentators (caller.js): their own channel, straight to the speakers, so a big hit never squashes them. The crowd drops a little while they talk.
let desk = null, chat = false, pal = false;
const settle = () => { const v = pal ? 0.4 : chat ? 0.62 : 1; if (ctx && v !== ducked) { const down = v < (ducked || 1); ducked = v; for (const n of [under, aside]) n.gain.setTargetAtTime(v, ctx.currentTime, down ? 0.07 : 0.45); } if (ctx && desk) desk.gain.setTargetAtTime(pal ? 0.35 : 1, ctx.currentTime, 0.08); };
export const booth = {
  open(data) { return ctx ? ctx.decodeAudioData(data) : Promise.reject(new Error('no sound yet')); },
  live(on) { if (chat !== on) { chat = on; settle(); } },
  say(buf, gap, done) { // returns a way to stop it
    if (!ctx) return null; if (!desk) { desk = ctx.createGain(); desk.connect(desks.voice); if (pal) desk.gain.value = 0.35; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = 0.8; s.connect(g).connect(desk); s.onended = done; s.start(ctx.currentTime + gap); return (fade = 0.1) => { s.onended = null; g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); s.stop(ctx.currentTime + fade); };
  },
};
