# Makes the cricket bat's strikes in cricket/sounds/hits.ogg fuller: the real net recordings (kind 'net'), with their crack brought up, their body held on for longer and a little of a real wooden bat's snap on top.
# python3 tools/batsound.py   Safe to run again: it always starts from the untouched recordings.
import json, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, resample
D, SR = 'cricket/sounds/', 44100
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', D + 'hits.ogg', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
x, T = np.frombuffer(raw, np.float32).astype(float), json.load(open(D + 'hits.json'))
if 'net' in T: x = x[:int((T['bat'][0][0] - 0.08) * SR)]
else: T['net'] = T['bat']
get = lambda t: x[int(t[0] * SR):int((t[0] + t[1]) * SR)].copy()
band = lambda y, a, b: sosfilt(butter(2, [a, b], 'bp', fs=SR, output='sos'), y)
def start(y): k = np.nonzero(np.abs(y) > np.abs(y).max() * 0.2)[0][0]; return y[max(0, k - 60):]
def env(y, ms): n = int(ms * SR / 1000); return np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'same')) + 1e-4
def make(net, snap, k):
    n = int(0.24 * SR); a, b = start(net), start(snap); a, b = a / np.abs(a).max(), b / np.abs(b).max(); y = np.zeros(n); y[:min(n, len(a))] += a[:n]; s = np.zeros(n); s[:min(n, len(b))] += b[:n]
    y = band(y, 150, 7000) + 1.5 * band(y, 900, 3200) + 0.5 * band(s, 700, 5000) # the crack
    t = np.arange(n) / SR; hold = np.exp(-t / 0.024); e = env(y, 4); y = y * np.minimum(3.5, (hold / (e / e.max())) ** 0.55) # hold the body on, where the recording drops away too soon
    for f, d, v in ((465 * k, 0.045, 0.2), (1010 * k, 0.026, 0.2), (1720 * k, 0.015, 0.13)): y += v * np.abs(y).max() * np.sin(2 * np.pi * f * t) * np.exp(-t / d) * np.minimum(1, t / 0.0012) # the blade's own ring
    y = np.tanh(2.1 * y / np.abs(y).max()); y *= np.where(t < 0.09, 1, np.exp(-(t - 0.09) / 0.03)); m = int(0.02 * SR); y[-m:] *= np.linspace(1, 0, m); y[:40] *= np.linspace(0, 1, 40); return y / np.abs(y).max() * 0.96
nets, snaps = [get(t) for t in T['net']], [get(t) for t in T['crack'] if t not in T['net']]
parts, at, T['bat'] = [x], len(x), []
for i in range(5):
    gap = np.zeros(int(0.08 * SR)); y = make(nets[i % 4], snaps[i % len(snaps)], [1, 0.97, 1.03, 0.985, 1.015][i]); parts += [gap, y]; at += len(gap); T['bat'].append([round(at / SR, 4), round(len(y) / SR, 4)]); at += len(y)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '6', D + 'hits.ogg'], check=True, input=np.concatenate(parts).astype(np.float32).tobytes())
json.dump(T, open(D + 'hits.json', 'w'))
