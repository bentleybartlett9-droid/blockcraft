# Cuts the cricket bat's strikes out of two real recordings (see cricket/sounds/CREDITS.md for who made them and the licences) and puts them in cricket/sounds/hits.ogg. Nothing is made up: they are only trimmed, cleaned and evened out in loudness.
# python3 tools/batsound.py <club match: the video on Wikimedia Commons named in CREDITS.md, any size> <ball on an English willow bat: freesound 594342>   Any format ffmpeg reads. Safe to run again.
#   bat: full shots in a real match, with a little of a close recording of ball on willow under each.   knock: a match ball meeting a willow bat gently, recorded close.
import json, subprocess, sys
import numpy as np
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, istft, sosfiltfilt, stft
D, SR = 'cricket/sounds/', 44100
def read(f, at=0, secs=None): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(at), *(['-t', str(secs)] if secs else []), '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout, np.float32).astype(float)
MATCH, WILLOW = sys.argv[1:3]
CUTS = {'knock': (WILLOW, [(9.27, .22), (12.27, .22), (3.36, .22), (8.43, .22), (10.47, .22), (5.03, .22)])}
# When the ball met the bat in the match, seen in the picture as well as heard: pulls, drives, a sweep and a slog. Then the willow that goes under it, and how long before the next noise.
SHOTS = [(4534.873, 12.277, .22), (4492.423, 3.361, .22), (3018.860, 21.874, .22), (3288.321, 2.479, .22), (3433.920, 12.277, .22), (4456.460, 3.361, .2), (2951.076, 21.874, .22), (1637.334, 2.479, .22)]
UNDER = 0.22 # how much of the close recording goes under it. The match was filmed from the boundary, and you are holding the bat
def clean(y, noise): # takes away the birds and the wind that were there just before the shot, and leaves the crack alone
    _, _, N = stft(noise, SR, nperseg=512, noverlap=448); f, t, Y = stft(y, SR, nperseg=512, noverlap=448); n = np.sqrt((np.abs(N) ** 2).mean(1))[:, None]; g = np.clip(1 - 1.6 * (n / (np.abs(Y) + 1e-12)) ** 2, 0.12, 1); return istft(Y * uniform_filter1d(g, 3, axis=1), SR, nperseg=512, noverlap=448)[1][:len(y)]
def shots():
    hp = lambda y, f: sosfiltfilt(butter(2, f, 'hp', fs=SR, output='sos'), y); will = hp(read(WILLOW), 110)
    def start(x, i): w = np.abs(x[i:i + int(0.03 * SR)]); return i + np.nonzero(w > w.max() * 0.15)[0][0] - int(0.0008 * SR)
    def trim(y, fade): y = y.copy(); y[:22] *= np.linspace(0, 1, 22); m = int(fade * SR); y[-m:] *= np.linspace(1, 0, m) ** 2; return y / np.abs(y).max()
    for t, w, d in SHOTS:
        x = read(MATCH, t - 1, 1.6); x = hp(x, 130); i = SR - int(0.012 * SR); k = start(x, i); y = clean(x[k - 2000:k + int(d * SR) + 2000], x[k - 2000 - int(0.45 * SR):k - 2000])[2000:2000 + int(d * SR)]
        y += 0.6 * hp(y, 1800) # sixty metres of air takes the edge off a crack: this puts it back
        y = trim(y, 0.12); p = np.abs(y[:int(0.02 * SR)]).argmax(); r = np.arange(len(y)); y *= 1 + 1.2 * np.clip((r - p - 0.004 * SR) / (0.012 * SR), 0, 1) # the ring after it, brought up as if you were nearer
        j = start(will, int((w - 0.012) * SR)); u = trim(will[j:j + int(0.2 * SR)], 0.09); y[:len(u)] += u * UNDER; yield np.tanh(y / np.abs(y).max() * 1.5) / np.tanh(1.5) * 0.96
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
