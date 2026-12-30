# Cuts the cricket bat's strikes out of two real recordings (Creative Commons 0, see cricket/sounds/CREDITS.md) and puts them in cricket/sounds/hits.ogg. Nothing is made up: they are only trimmed, brightened a little and evened out in loudness.
# python3 tools/batsound.py <net session: freesound 141249> <ball on an English willow bat: freesound 594342>   Any format ffmpeg reads. Safe to run again.
#   bat: full shots, off the middle, from a net session, each cut before the ball hits anything else, with a close recording of ball on willow under it.   knock: a match ball meeting a willow bat gently, recorded close.
import json, subprocess, sys
import numpy as np
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfiltfilt
D, SR = 'cricket/sounds/', 44100
def read(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout, np.float32).astype(float)
NET, WILLOW = sys.argv[1:3]
CUTS = {'knock': (WILLOW, [(9.27, .22), (12.27, .22), (3.36, .22), (8.43, .22), (10.47, .22), (5.03, .22)])}
SHOTS = [((24.924, .17), 12.277), ((31.147, .17), 3.361), ((4.762, .10), 21.874), ((13.236, .10), 2.479)] # a full shot, and the willow that goes under it
def shots(): # the first thousandth of a second is the crack, so it is never squashed
    hp = lambda y, f: sosfiltfilt(butter(2, f, 'hp', fs=SR, output='sos'), y); net, will = hp(read(NET), 110), hp(read(WILLOW), 110)
    def cut(x, t, d, fade):
        i = int((t - 0.012) * SR); w = np.abs(x[i:i + int(0.03 * SR)]); k = i + np.nonzero(w > w.max() * 0.15)[0][0] - int(0.0008 * SR); y = x[k:k + int(d * SR)].copy(); y[:22] *= np.linspace(0, 1, 22); m = int(fade * SR); y[-m:] *= np.linspace(1, 0, m) ** 2; return y / np.abs(y).max()
    for (t, d), w in SHOTS:
        a, b = cut(net, t, d, 0.05), cut(will, w, 0.2, 0.09); y = b * 0.45; y[:len(a)] += a; y += 0.5 * hp(y, 1400); yield np.tanh(y / np.abs(y).max() * 1.3) / np.tanh(1.3) * 0.96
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
        y = level(y, 0.13)
        gap = np.zeros(int(0.08 * SR)); parts += [gap, y]; at += len(gap); T[kind].append([round(at / SR, 4), round(len(y) / SR, 4)]); at += len(y); print(kind, t, 'peak %.2f' % np.abs(y).max(), 'loud %.3f' % np.sqrt((y[:int(0.06 * SR)] ** 2).mean()))
T['bat'] = []
for y in shots(): gap = np.zeros(int(0.08 * SR)); parts += [gap, y]; at += len(gap); T['bat'].append([round(at / SR, 4), round(len(y) / SR, 4)]); at += len(y); print('bat', 'peak at %.1f ms' % (np.abs(y).argmax() / SR * 1000))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '7', D + 'hits.ogg'], check=True, input=np.concatenate(parts).astype(np.float32).tobytes())
json.dump(T, open(D + 'hits.json', 'w'))
