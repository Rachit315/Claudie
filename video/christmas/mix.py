"""python mix.py <out.wav>: lays the band recording and the recorded effects against the picture."""
import sys, subprocess, numpy as np, scipy.io.wavfile as wav, scipy.signal as sg, imageio_ffmpeg, pathlib
FF = imageio_ffmpeg.get_ffmpeg_exe(); HERE = pathlib.Path(__file__).parent / 'audio'; SR = 48000; N = 20 * SR
def load(n): return np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', str(HERE / f'{n}.mp3'), '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2).astype('f8')
B = 60 / 158.5
bar = lambda b, q=0: (b * 4 + q) * B
db = lambda d: 10 ** (d / 20)
def fade(x, a=.003, z=.02):
    x = x.copy(); a = int(a * SR); z = min(int(z * SR), len(x)); x[:a] *= np.linspace(0, 1, a)[:, None]; x[-z:] *= np.linspace(1, 0, z)[:, None]; return x
def flt(x, kind, f): return sg.sosfilt(sg.butter(2, f, kind, fs=SR, output='sos'), x, axis=0)
def speed(x, k): i = np.arange(0, len(x) - 1, k); return np.stack([np.interp(i, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
def trim(x): i = np.argmax(np.abs(x).max(1) > .08 * np.abs(x).max()); return x[max(0, i - 60):]  # attack lands on the cue
def norm(x): return x / np.abs(x).max()

# ---- music: the last verse line and the chorus, then the recording's own final chord
m = load('usaf_jingle'); T0 = .37 + 64 * B; music = np.zeros((N, 2)); cut = int(bar(12) * SR)
a = m[int(T0 * SR):int(T0 * SR) + cut + 480].copy(); a[:240] *= np.linspace(0, 1, 240)[:, None]; a[-960:] *= np.linspace(1, 0, 960)[:, None]
music[:len(a)] += a
e = m[int(109.355 * SR):]; e = e[:N - cut + 480].copy(); e[:480] *= np.linspace(0, 1, 480)[:, None]; music[cut - 480:cut - 480 + len(e)] += e
t = np.arange(N) / SR; g = np.ones(N)
def dip(a, b, d, r=.06): g[:] *= 1 - (1 - db(d)) * np.clip(np.minimum((t - a) / r, (b - t) / r), 0, 1)
dip(0, bar(4), -1.5, .001); dip(bar(1) - .05, bar(2), -5, .12); dip(bar(3, 3) + .08, bar(4) - .004, -16, .05); dip(bar(4), bar(4) + .5, -3, .02)
music *= g[:, None]; music *= np.clip((20 - t) / 1.0, 0, 1)[:, None] ** .7

# ---- effects
fx = np.zeros((N, 2))
def put(x, at, gain, pan=0):
    i = int(at * SR); s = max(0, -i); x = x[s:]; i = max(0, i); x = x[:N - i]; fx[i:i + len(x)] += x * db(gain) * np.array([min(1, 1 - pan), min(1, 1 + pan)])
pop = norm(trim(load(570459))); swish = norm(load(393811)); boom = norm(trim(load(621003))); popper = norm(trim(load(26349))); crack = norm(trim(load(458398)))
sleigh = norm(trim(load(369506))); shake = norm(trim(load(541360))); bell = norm(trim(load(452379))); snow = load(422630); slide = norm(load(457528)); ho = load(110641)
rng = np.random.default_rng(5)
whoosh = lambda k: norm(fade(speed(swish, k), .01, .05))
steps = [norm(fade(snow[int(p * SR):int((p + .22) * SR)], .01, .08)) for p in (2.47, 2.97, 3.3)]
for i in range(7): put(steps[i % 3], (i + 1) * B / 2, -13, -.6 + i * .06)
for q in range(4): put(sleigh, q * B, -17 + (q == 0) * 3)
ho = norm(flt(ho, 'highpass', 90)); ho = fade(ho[:int(1.5 * SR)], .003, .12); put(ho, bar(1) - .02, -3.5, -.1)
put(whoosh(.36), bar(2) - .5, -9, .2)
thud = norm(flt(boom[:int(.7 * SR)], 'lowpass', 420)); put(fade(thud, .001, .4), bar(2), -4, .1); put(fade(slide[int(.9 * SR):int(1.7 * SR)], .02, .4), bar(2), -14)
for q, v in ((1, -14), (2, -11), (3, -8)): put(shake, bar(2, q), v, .2); put(speed(pop, .55), bar(2, q), v + 2, .2)
low = speed(pop, .42)
put(speed(pop, .8), bar(3), -9); put(whoosh(.6), bar(3) + .02, -14); put(low, bar(3, 1), -4); put(sleigh, bar(3, 1), -15); put(low, bar(3, 2), -5); put(whoosh(.45), bar(3, 2) + .17, -10); put(whoosh(.5), bar(4) - .38, -10)
put(boom, bar(4), -.5); put(crack, bar(4), -5); put(popper, bar(4) + .03, -6, -.4); put(popper, bar(4) + .11, -8, .4); put(sleigh, bar(4), -8); put(whoosh(.25), bar(4) + .06, -9)
for i in range(22): put(speed(pop, rng.uniform(.8, 1.9)), bar(4) + .12 + i * .034, rng.uniform(-19, -13), rng.uniform(-.7, .7))
put(fade(thud, .001, .4), bar(4, 2), -9); put(popper, bar(4, 2), -11); put(crack, bar(4, 3), -13); put(low, bar(5), -8, -.4)
for i, q in enumerate((0, 1, 2, 3, 4, 5, 6, 6.5, 7, 7.5)): put(speed(pop, 1 + .06 * i), bar(6) + q * B, -7); put(whoosh(.9), bar(6) + q * B - .06, -13, .4 * (-1) ** i)
put(whoosh(.22), bar(8) - .05, -8, -.3); put(whoosh(.3), bar(9) - .55, -12, .3); put(sleigh, bar(9), -12)
put(flt(pop, 'highpass', 900) * 2, bar(9, 2), -6, -.5); put(bell, bar(9, 2) + .05, -13); put(whoosh(.4), bar(9, 3) - .12, -11)
put(low, bar(10), -5, .3); put(speed(pop, 1.4), bar(10, 2), -9, .3); put(whoosh(.35), bar(11) - .2, -11)
put(popper, bar(11, 1), -10, -.2); put(popper, bar(11, 2), -10, .2)
put(bell, bar(12), -9); put(popper, bar(12), -7, -.6); put(crack, bar(12) + .02, -10, .6); put(sleigh, bar(12), -9); put(fade(thud, .001, .4), bar(12), -10)
fx *= np.clip((20 - t) / .25, 0, 1)[:, None]

mix = music * db(-1) + fx * db(-3)
# look-ahead limiter
c = db(-1.6); pk = np.abs(mix).max(1); w = int(.004 * SR); need = np.minimum(1, c / np.maximum(pk, 1e-9)); from scipy.ndimage import minimum_filter1d, uniform_filter1d
gain = uniform_filter1d(minimum_filter1d(need, 2 * w + 1), w); mix *= gain[:, None]
print('peak %.2f  max limiting %.1f dB  limited %.1f%% of the time' % (np.abs(mix).max(), 20 * np.log10(gain.min()), 100 * (gain < .98).mean()))
for n, x in (('music', music), ('fx', fx)): print(n, [round(float(20 * np.log10(np.sqrt((x[int(k * SR):int((k + 1) * SR)] ** 2).mean()) + 1e-6))) for k in range(20)])
wav.write(sys.argv[1], SR, (mix * 32767).astype('i2'))
