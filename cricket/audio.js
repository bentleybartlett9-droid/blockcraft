// All sounds are synthesised, so there is nothing to download.
let ctx, noise, crowd, master, hall, rainG, voice = true;
export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = 0.002; squash.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = 0.9; master.connect(squash);
  const sr = ctx.sampleRate; noise = ctx.createBuffer(1, sr * 4, sr);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // The ring of the stands: a couple of slaps off the far side, then a soft tail.
  const ir = ctx.createBuffer(2, sr * 1.6, sr); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let lp = 0; for (let i = 0; i < a.length; i++) { const t = i / sr; lp += ((Math.random() * 2 - 1) - lp) * 0.35; a[i] = t < 0.04 ? 0 : lp * Math.exp(-t * 4.2) * 0.5; } for (const [t, v] of [[0.19 + c * 0.03, 0.9], [0.36 - c * 0.04, 0.6], [0.52, 0.3]]) for (let i = 0; i < sr * 0.01; i++) a[Math.floor(t * sr) + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / sr * 400); }
  const con = ctx.createConvolver(); con.buffer = ir; hall = ctx.createGain(); hall.gain.value = 0.35; hall.connect(con).connect(master);
  // Crowd bed: voices are noise pushed through moving vowel-like bands, left and right.
  crowd = ctx.createGain(); crowd.gain.value = 0.05; crowd.connect(master);
  for (let i = 0; i < 10; i++) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), fl = ctx.createGain(), p = ctx.createStereoPanner(), f = [260, 380, 520, 700, 860, 1150, 1500, 2100, 2700, 3400][i];
    s.buffer = noise; s.loop = true; s.loopStart = Math.random() * 2; s.loopEnd = 3 + Math.random(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2.2; v.gain.value = [1, 1.2, 1.3, 1.1, 0.9, 0.65, 0.4, 0.24, 0.14, 0.08][i] * 0.9; p.pan.value = (i % 2 ? 1 : -1) * 0.6;
    l.frequency.value = 0.11 + Math.random() * 0.5; lg.gain.value = v.gain.value * 0.45; fl.gain.value = f * 0.12; l.connect(lg).connect(v.gain); l.connect(fl).connect(b.frequency); l.start(); s.connect(b).connect(v).connect(p).connect(crowd); s.start();
  }
  rainG = ctx.createGain(); rainG.gain.value = 0; rainG.connect(master); const rs = ctx.createBufferSource(), rf = ctx.createBiquadFilter(); rs.buffer = noise; rs.loop = true; rf.type = 'highpass'; rf.frequency.value = 1800; rs.connect(rf).connect(rainG); rs.start();
}
function out(g, wet) { g.connect(master); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(hall); } }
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
const wood = (base, ring, vol, wet, when = 0) => [[1, 1], [2.32, 0.6], [4.25, 0.36], [6.63, 0.18]].forEach(([k, v]) => tone(base * k * (0.98 + Math.random() * 0.04), base * k * 0.93, ring / Math.sqrt(k), vol * v, 'sine', when, wet));
export const sfx = {
  bat(q, speed, weight = 1, edge = false) {
    const v = Math.min(1, 0.3 + speed / 32), b = 400 / Math.sqrt(weight);
    if (edge) { burst(5200, 1.5, 0.018, v * 0.9); wood(1250, 0.035, v * 0.35, 0.25); }
    else if (q > 0.55) { burst(3800, 0.6, 0.012, v * 1.3, 'highpass', 0, 0.9); burst(1700, 1, 0.035, v * 0.9, 'bandpass', 0, 0.9); wood(b, 0.1, v * 0.75, 0.9); tone(150, 62, 0.13, v * 0.75 * weight, 'sine', 0, 0.3); }
    else { burst(900, 0.9, 0.04, v * 0.8); wood(b * 0.62, 0.06, v * 0.6, 0.25); tone(120, 60, 0.1, v * 0.5); }
  },
  bounce() { tone(125, 48, 0.09, 0.45); burst(420, 0.8, 0.045, 0.35); burst(2600, 1, 0.015, 0.1); },
  stumps() { burst(3000, 0.7, 0.03, 0.9, 'highpass', 0, 0.6); for (let i = 0; i < 6; i++) wood(520 + Math.random() * 420, 0.09, 0.5 / (1 + i * 0.35), 0.5, i * (0.03 + Math.random() * 0.035)); wood(1500, 0.05, 0.22, 0.4, 0.33); wood(1700, 0.05, 0.16, 0.4, 0.45); },
  glove() { burst(520, 0.7, 0.06, 0.7); burst(1900, 0.8, 0.02, 0.35); tone(140, 70, 0.07, 0.4); },
  step() { burst(220, 0.9, 0.06, 0.2); burst(1400, 0.7, 0.03, 0.04); },
  whoosh(v) { burst(700, 0.8, 0.16, Math.min(0.3, v * 0.012)); },
  click() { tone(700, 900, 0.05, 0.15); },
  cheer(level, dur) {
    if (!ctx) return; const t = ctx.currentTime, g = crowd.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.05 + level * 0.5, t, 0.16); g.setTargetAtTime(0.05, t + dur, 1.3);
    for (let i = 0; i < level * 150; i++) burst(1000 + Math.random() * 1500, 1.4, 0.022, 0.07 * level * Math.random(), 'bandpass', 0.3 + Math.random() * dur * 1.6);
    if (level > 0.6) for (let i = 0; i < 4; i++) tone(2100 + Math.random() * 500, 2700 + Math.random() * 500, 0.25 + Math.random() * 0.2, 0.012, 'sine', 0.4 + Math.random() * dur);
  },
  ooh() { if (!ctx) return; const t = ctx.currentTime; for (const f of [310, 620]) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = 5; b.frequency.setValueAtTime(f * 1.35, t); b.frequency.exponentialRampToValueAtTime(f * 0.8, t + 1); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.4, t + 0.18); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3); s.connect(b).connect(g); out(g, 0.3); s.start(t, Math.random()); s.stop(t + 1.4); } },
  rain(on) { if (ctx) rainG.gain.setTargetAtTime(on ? 0.035 : 0, ctx.currentTime, 0.5); },
};
// Spoken commentary, where the browser has a voice.
export function speak(text, on) { try { if (!on || !ctx || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1.12; const vs = speechSynthesis.getVoices(); u.voice = vs.find(v => v.lang === 'en-AU') || vs.find(v => v.lang === 'en-GB') || vs.find(v => v.lang?.startsWith('en')) || null; speechSynthesis.speak(u); } catch { /* no voice */ } }
