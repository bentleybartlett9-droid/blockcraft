# Puts the real cricket recordings into cricket/sounds. All Creative Commons 0, from freesound.org: see cricket/sounds/CREDITS.md
# python3 tools/sounds.py <folder with nets, t20, bark1 and bark3 as .mp3> <folder with the hits.ogg and hits.json to start from>
import json, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt
SRC, OLD, OUT, SR = sys.argv[1], sys.argv[2], 'cricket/sounds/', 44100
def load(f, ch=1, a=None, d=None):
    cut = (['-ss', str(a)] if a is not None else []) + (['-t', str(d)] if d else [])
    raw = subprocess.run(['ffmpeg', '-v', 'error', *cut, '-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).astype(float)
def save(x, f, q):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-c:a', 'libvorbis', '-q:a', str(q), f], check=True, input=x.astype(np.float32).tobytes())
def hp(x, f): return sosfilt(butter(2, f, 'hp', fs=SR, output='sos'), x, axis=0)
def cut(x, t, d, low, peak, tail):  # one strike: from just before it, faded out before whatever came next
    y = hp(x[int((t - 0.15) * SR):int((t + d) * SR)], low); near = np.abs(y[int(0.1 * SR):int(0.2 * SR), 0]); i = int(0.1 * SR) + int(np.argmax(near > near.max() * 0.2)) - int(0.003 * SR); y = y[i:].copy(); n = len(y)
    y[:60, 0] *= np.linspace(0, 1, 60); k = int(tail * SR); y[-k:, 0] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2; return y / np.abs(y).max() * peak
nets, b1, b3 = load(SRC + '/nets.mp3'), load(SRC + '/bark1.mp3'), load(SRC + '/bark3.mp3')
hits, table = load(OLD + '/hits.ogg'), json.load(open(OLD + '/hits.json')); parts, at = [hits], len(hits)
table['crack'] = table['bat'] # the old strikes, a baseball bat's, stay for the baseball game
def add(kind, clips):
    global at; table[kind] = []
    for c in clips: gap = np.zeros((int(0.08 * SR), 1)); parts.extend([gap, c]); at += len(gap); table[kind].append([round(at / SR, 4), round(len(c) / SR, 4)]); at += len(c)
add('bat', [cut(nets, 4.76, 0.085, 60, 0.95, 0.03), cut(nets, 13.23, 0.13, 60, 0.95, 0.05), cut(nets, 24.92, 0.4, 60, 0.95, 0.2), cut(nets, 31.14, 0.27, 60, 0.95, 0.12)])
add('bounce', [cut(nets, 4.36, 0.12, 170, 0.6, 0.07), cut(nets, 24.59, 0.14, 170, 0.6, 0.08)])
add('bark', [cut(b1, 0.78, 0.4, 150, 0.8, 0.1), cut(b3, 0.85, 0.3, 150, 0.8, 0.06), cut(b3, 1.87, 0.27, 150, 0.8, 0.06), cut(b3, 2.18, 0.4, 150, 0.8, 0.1)])
save(np.concatenate(parts), OUT + 'hits.ogg', 6); json.dump(table, open(OUT + 'hits.json', 'w'))
def level(x, db): x = x * 10 ** (db / 20) / np.sqrt((x ** 2).mean()); m = np.abs(x).max(); return np.tanh(x / 0.95) * 0.95 if m > 0.95 else x
def swell(a, d, db, f, up=0.03, down=2.5):
    x = hp(load(SRC + '/t20.mp3', 2, a, d), 120); n, m = int(up * SR), int(down * SR); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-m:] *= np.linspace(1, 0, m)[:, None] ** 1.5; save(level(x, db), OUT + f, 3)
swell(103.6, 13, -17, 'roar.ogg'); swell(464.0, 12, -17, 'roar2.ogg'); swell(345.6, 6.5, -18, 'gasp.ogg', down=2)
x = hp(load(SRC + '/t20.mp3', 2, 200, 27), 120); k = 3 * SR; w = np.sqrt(np.linspace(0, 1, k))[:, None]; loop = x[k:].copy(); loop[-k:] = loop[-k:] * w[::-1] + x[:k] * w; save(level(loop, -18), OUT + 'crowd.ogg', 3)
# The other sports: each has a file of its own in sports/sounds
def pack(name, kinds):
    parts, at, out = [], 0, {}
    for kind, clips in kinds.items():
        out[kind] = []
        for c in clips: gap = np.zeros((int(0.08 * SR), 1)); parts += [c, gap]; out[kind].append([round(at / SR, 4), round(len(c) / SR, 4)]); at += len(c) + len(gap)
    save(np.concatenate(parts), f'sports/sounds/{name}.ogg', 6); json.dump(out, open(f'sports/sounds/{name}.json', 'w'))
def pitch(x, k): n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x[:, 0])[:, None]
v = lambda i: load(f'{SRC}/v{i}.mp3'); pad = lambda x: np.concatenate([np.zeros((SR // 5, 1)), x])
hit = cut(pad(v(269718)), 0.287, 0.16, 90, 0.9, 0.07); tab, flo, pro, drop, bnc = v(628637), v(634531), v(338122), v(788264), v(533410)
pack('pingpong', {'ttbat': [hit, pitch(hit, 0.94), pitch(hit, 1.05)], 'tttable': [cut(tab, t, 0.14, 120, 0.85, 0.07) for t in (3.5, 5.55, 8.18, 9.79)], 'ttfloor': [cut(flo, t, 0.12, 150, 0.7, 0.06) for t in (0.37, 1.12)]})
pack('tennis', {'racket': [cut(pro, 4.05, 0.25, 70, 0.95, 0.1), cut(pro, 7.85, 0.25, 70, 0.95, 0.1), cut(pro, 11.74, 0.25, 70, 0.95, 0.1), cut(v(418547), 0.59, 0.25, 70, 0.9, 0.1)], 'tbounce': [cut(drop, 0.65, 0.16, 50, 0.85, 0.08), cut(drop, 1.21, 0.16, 50, 0.85, 0.08), cut(bnc, 0.73, 0.16, 60, 0.8, 0.08), cut(bnc, 2.56, 0.16, 60, 0.8, 0.08)]})
