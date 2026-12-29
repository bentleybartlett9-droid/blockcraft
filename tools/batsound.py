# Cuts the cricket bat's strikes out of two real recordings (Creative Commons 0, see cricket/sounds/CREDITS.md) and puts them in cricket/sounds/hits.ogg. Nothing is added to them: they are only trimmed and evened out in loudness.
# python3 tools/batsound.py <net session: freesound 141249> <ball on an English willow bat: freesound 594342>   Any format ffmpeg reads. Safe to run again.
#   bat: full shots, off the middle, from a net session.   knock: a match ball meeting a willow bat gently, recorded close.
import json, subprocess, sys
import numpy as np
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfiltfilt
D, SR = 'cricket/sounds/', 44100
def read(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout, np.float32).astype(float)
CUTS = {'bat': (sys.argv[1], [(4.76, .30), (13.20, .145), (24.92, .30), (31.09, .29)]), 'knock': (sys.argv[2], [(9.27, .22), (12.27, .22), (3.36, .22), (8.43, .22), (10.47, .22), (5.03, .22)])}
def level(y, want): # one loudness. The very tip of a peak is eased down over a millisecond instead of being cut off
    for _ in range(4):
        y = y * want / np.sqrt((y[:int(0.06 * SR)] ** 2).mean()); g = minimum_filter1d(np.minimum(1, 0.94 / (np.abs(y) + 1e-9)), 88); y = y * uniform_filter1d(g, 44)
    return y
T = json.load(open(D + 'hits.json')); x = read(D + 'hits.ogg'); T.pop('net', None); T.pop('knock', None); T.pop('bat', None)
x = x[:int((max(a + b for v in T.values() for a, b in v) + 0.05) * SR)]; parts, at = [x], len(x)
for kind, (f, cuts) in CUTS.items():
    src = sosfiltfilt(butter(2, 70, 'hp', fs=SR, output='sos'), read(f)); T[kind] = []
    for t, d in cuts:
        w = src[int((t - 0.03) * SR):int((t + 0.05) * SR)]; k = int((t - 0.03) * SR) + np.nonzero(np.abs(w) > np.abs(w).max() * 0.12)[0][0] - 60 # just before the ball lands
        y = src[k:k + int(d * SR)].copy(); y[:40] *= np.linspace(0, 1, 40); m = int(0.09 * SR); y[-m:] *= np.linspace(1, 0, m) ** 2
        y = level(y, 0.21 if kind == 'bat' else 0.13)
        gap = np.zeros(int(0.08 * SR)); parts += [gap, y]; at += len(gap); T[kind].append([round(at / SR, 4), round(len(y) / SR, 4)]); at += len(y); print(kind, t, 'peak %.2f' % np.abs(y).max(), 'loud %.3f' % np.sqrt((y[:int(0.06 * SR)] ** 2).mean()))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '7', D + 'hits.ogg'], check=True, input=np.concatenate(parts).astype(np.float32).tobytes())
json.dump(T, open(D + 'hits.json', 'w'))
