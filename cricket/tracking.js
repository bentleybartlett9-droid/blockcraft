// The ball tracking board: where each ball landed, what it did, and whether it was hitting the stumps.
import * as THREE from 'three';
import { stepDelivery, hitsStumps, BALL_R, PITCH, STUMP_H, STUMP_HALF_W } from './physics.js';
const FONT = 'system-ui,"Segoe UI",sans-serif';

// Everything the board says, worked out from the ball's path. o is +1 when the off side is to the right.
export function readBall(pts, ahead, o) {
  const all = [...pts, ...ahead], b = all.findIndex(p => p.hop), at = b < 0 ? null : all[b], slope = (p, q) => q && p && q.z !== p.z ? (q.x - p.x) / (q.z - p.z) : 0;
  let end = null; for (let i = 1; i < all.length; i++) if (all[i - 1].z <= 0 && all[i].z > 0) { const p = all[i - 1], q = all[i], t = -p.z / (q.z - p.z); end = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }; break; }
  const L = at ? -at.z : 0, full = !at || L < 0.3, length = full ? 'Full toss' : L < 2.2 ? 'Yorker' : L < 5 ? 'Full' : L < 8 ? 'Good length' : L < 10.5 ? 'Back of a length' : 'Short', X = at ? at.x * o : 0, line = full ? '' : X > 0.16 ? 'outside off' : X < -0.16 ? 'outside leg' : 'in line';
  const k = Math.min(3, all.length - 1), swing = at ? (at.x - (all[0].x + slope(all[0], all[k]) * (at.z - all[0].z))) * o * 100 : 0, turn = at && b > 2 && all[b + 3] ? (Math.atan(slope(all[b], all[b + 3])) - Math.atan(slope(all[b - 3], all[b - 1]))) * o * 180 / Math.PI : 0;
  let verdict = '', hitting = false; if (end) { const e = end.x * o, dx = Math.abs(e) - STUMP_HALF_W - BALL_R, dy = end.y - STUMP_H - BALL_R, cm = v => `${Math.max(1, Math.round(v * 100))} cm`; hitting = dx < 0 && dy < 0; verdict = hitting ? `Hitting ${end.y > STUMP_H - 0.12 ? 'the top of ' : ''}${e > 0.06 ? 'off' : e < -0.06 ? 'leg' : 'middle'} stump` : dy > 0 && dx < 0.05 ? `Going over the top by ${cm(dy)}` : `Missing ${e > 0 ? 'off' : 'leg'} stump by ${cm(dx)}`; }
  return { at, end, length, line, swing, turn, verdict, hitting, metres: L };
}

export function buildTracking(scene, tex) {
  const boardTex = tex(1024, 600, () => {}), board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.289), new THREE.MeshBasicMaterial({ map: boardTex, transparent: true, toneMapped: false })); board.rotation.order = 'YXZ'; board.visible = false; scene.add(board);
  let pts = [], open = false, past = [];
  const T = {
    board, info: null, get on() { return board.visible; }, get points() { return pts; },
    // Stands across the pitch from the scoreboard, level with it.
    place(o, bowling) { if (bowling) { board.position.set(-3.1, 0.85, -12.6); board.rotation.set(0.1, Math.PI - 0.42, 0); } else { board.position.set(o * 2.7, 0.8, -7.5); board.rotation.set(-0.15, -o * 0.42, 0); } },
    show(v) { board.visible = v; },
    fresh() { pts = []; past = []; open = false; T.info = null; draw(null, 1, []); },
    begin(p) { pts = [{ x: p.x, y: p.y, z: p.z }]; open = true; },
    add(p, hop) { if (!open) return; const q = pts.at(-1); if (hop || (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2 > 0.0144) pts.push({ x: p.x, y: p.y, z: p.z, hop: hop && !pts.some(k => k.hop) }); },
    // The ball has met the bat, the stumps, or gone past: carry its path on to the stumps, and put it on the board.
    close(ball, o, title, name, stop) {
      if (!open) return; open = false; const ahead = [], to = stop || ball?.p; if (to && (to.z > pts.at(-1).z || stop)) pts.push({ x: to.x, y: to.y, z: to.z });
      if (ball?.v && pts.at(-1).z < 0.02) { const b = { ...ball, p: { ...(stop || ball.p) }, v: { ...ball.v } }; for (let i = 0; i < 3000 && b.p.z < 0.05 && b.v.z > 1; i++) { const was = b.bounced, hop = stepDelivery(b, 1 / 400); if (hop || i % 4 === 0 || b.p.z >= 0.05) ahead.push({ ...b.p, hop: hop && !was }); } }
      const I = T.info = readBall(pts, ahead, o); if (I.at) { past.push({ x: I.at.x * o, z: I.at.z }); if (past.length > 6) past.shift(); } draw(I, o, ahead, title, name);
    },
  };
  function draw(I, o, ahead, title, name) {
    const { g } = boardTex.userData, W = 1024, H = 600, t = (s, x, y, size, col = '#fff', align = 'left', w = 600, weight = 700) => { g.textAlign = align; g.fillStyle = col; g.font = `${weight} ${size}px ${FONT}`; g.fillText(s, x, y, w); }, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; g.textBaseline = 'middle';
    g.clearRect(0, 0, W, H); box(0, 0, W, H, '#0b1536'); box(0, 0, W, 84, '#12307e'); box(0, 84, W, 5, '#ffc93c'); t('BALL TRACKING', 28, 44, 44, '#ffc93c', 'left', 420, 900); t(title || '', 996, 44, 50, '#fff', 'right', 280, 900); t(name || '', 700, 46, 32, '#c9d4f4', 'right', 240, 700);
    // from above: the pitch, the line between the stumps, and where the last few landed
    const cx = 158, k = 82, zy = z => 500 + z * 33, X = x => cx + x * o * k; box(cx - 1.5 * k, 108, 3 * k, 400, '#a8905c'); box(cx - STUMP_HALF_W * k, 108, STUMP_HALF_W * 2 * k, 392, 'rgba(70,150,255,.42)'); box(cx - 1.32 * k, zy(-1.22), 2.64 * k, 3, '#fff'); for (const x of [-0.095, 0, 0.095]) box(cx + x * k - 2.5, 494, 5, 12, '#fff');
    const stumps = (hit) => { for (const x of [-0.095, 0, 0.095]) { g.fillStyle = hit ? '#ff8d6b' : '#f0c98a'; g.beginPath(); g.roundRect(sx + x * s - 8, sy - STUMP_H * s, 16, STUMP_H * s, 5); g.fill(); } box(sx - 47, sy - STUMP_H * s - 7, 46, 8, '#fff'); box(sx + 1, sy - STUMP_H * s - 7, 46, 8, '#fff'); }, sx = 822, sy = 488, s = 400, wall = () => { box(646, 108, 350, 400, '#16245c'); box(646, sy, 350, 20, '#a8905c'); };
    if (!I) { wall(); stumps(false); t('LENGTH', 312, 128, 25, '#8fa3dc'); t('LANDED', 312, 222, 25, '#8fa3dc'); t('IN THE AIR', 312, 316, 25, '#8fa3dc'); t('OFF THE PITCH', 312, 410, 25, '#8fa3dc'); box(0, 522, W, 78, '#1d2f6f'); t('Waiting for the first ball', W / 2, 562, 40, '#c9d4f4', 'center', 980, 800); boardTex.needsUpdate = true; return; }
    for (const p of past.slice(0, -1)) { g.fillStyle = 'rgba(60,30,20,.55)'; g.beginPath(); g.arc(cx + p.x * k, zy(p.z), 7, 0, 7); g.fill(); }
    const path = (list, c) => { g.strokeStyle = c; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.beginPath(); let on = false; for (const p of list) { const y = zy(p.z); if (y < 110) continue; if (on) g.lineTo(X(p.x), Math.min(506, y)); else g.moveTo(X(p.x), y); on = true; } g.stroke(); }; path(pts.filter(p => p.z < 0.1), '#e8261b'); path([pts.at(-1), ...ahead], '#1d7fe8'); if (I.at) { g.fillStyle = '#ffe14d'; g.strokeStyle = '#20140a'; g.lineWidth = 3; g.beginPath(); g.arc(X(I.at.x), zy(I.at.z), 10, 0, 7); g.fill(); g.stroke(); }
    // what it did
    const say = (l, s, y) => { t(l, 312, y, 25, '#8fa3dc', 'left', 300, 700); t(s, 312, y + 36, 38, '#fff', 'left', 318, 800); }; say('LENGTH', I.length, 128); say('LANDED', I.at && I.length !== 'Full toss' ? `${I.metres.toFixed(1)} m, ${I.line}` : 'Did not bounce', 222); say('IN THE AIR', Math.abs(I.swing) < 3 ? 'Straight' : `${Math.abs(Math.round(I.swing))} cm ${I.swing > 0 ? 'away' : 'in'}`, 316); say('OFF THE PITCH', !I.at || Math.abs(I.turn) < 0.4 ? 'Straight on' : `${Math.abs(I.turn).toFixed(1)}\u00b0 ${I.turn > 0 ? 'away' : 'in'}`, 410);
    // from the bowler's end: the stumps, and the ball as it got there
    g.save(); g.beginPath(); g.rect(646, 108, 350, 400); g.clip(); wall(); stumps(I.hitting);
    if (I.end) { const raw = sx - I.end.x * o * s, ry = sy - Math.max(BALL_R, I.end.y) * s, x = Math.min(978, Math.max(664, raw)), y = Math.max(126, ry), far = x !== raw || y !== ry; g.globalAlpha = far ? 0.6 : 1; g.fillStyle = '#d81f2a'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, BALL_R * s, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; } g.restore();
    box(0, 522, W, 78, I.hitting ? '#b3121d' : '#0f6b46'); t(I.verdict || 'Not tracked to the stumps', W / 2, 562, 44, '#fff', 'center', 980, 900); boardTex.needsUpdate = true;
  }
  T.fresh(); return T;
}
