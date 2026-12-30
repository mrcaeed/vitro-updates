#!/usr/bin/env python3
"""Makes the television's sound: kicks, steps, the net and a singing crowd, timed to the pictures. Nothing is sampled.

Run:  python3 site/sound.py night      (needs numpy and ffmpeg; writes docs/assets/tv/night.m4a)"""
import pathlib, subprocess, sys
import numpy as np

SR = 32000
LEN = {"night": 12.8167, "dusk": 16.95, "day": 13.2667, "space": 5.94, "desert": 5.94}
name = sys.argv[1]; T = LEN[name]; X = 1.6; N = int((T + X) * SR); t = np.arange(N) / SR
rng = np.random.default_rng(len(name) * 7 + ord(name[1])); L = np.zeros(N); R = np.zeros(N)


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR); s = np.fft.rfft(x)
    return np.fft.irfft(s / np.sqrt(1 + (f / hi) ** 8) * (1 - 1 / np.sqrt(1 + (f / max(lo, 1)) ** 6)), len(x))


def add(at, x, g=1.0, pan=0.0):
    i = int(at * SR); n = min(len(x), N - i)
    if n > 0:
        L[i:i + n] += x[:n] * g * np.cos((pan + 1) * np.pi / 4) * 1.414; R[i:i + n] += x[:n] * g * np.sin((pan + 1) * np.pi / 4) * 1.414


def kick(power):
    n = int(.45 * SR); u = np.arange(n) / SR; f = 58 + 125 * np.exp(-u * 34)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-u * 15)
    skin = band(rng.standard_normal(n), 260, 1500) * np.exp(-u * 95) * 1.5 + np.sin(2 * np.pi * 330 * u) * np.exp(-u * 60) * .35
    return np.tanh((body * 1.2 + skin * (.5 + .5 * power)) * 1.3) * np.minimum(1, u * 900) * power


def step():
    n = int(.16 * SR); u = np.arange(n) / SR
    return (np.sin(2 * np.pi * (75 + 40 * np.exp(-u * 50)) * u) * np.exp(-u * 40) + band(rng.standard_normal(n), 300, 1300) * np.exp(-u * 55) * .5) * np.minimum(1, u * 500)


def net():
    n = int(.6 * SR); u = np.arange(n) / SR
    return band(rng.standard_normal(n), 700, 2600) * np.minimum(1, u * 60) * np.exp(-u * 9) * .8 + kick(.5)[:1].sum()


def curve(pts):
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])


def crowd(voices, roar, talk):
    """Many separate throats: a sung "oh" that follows `roar`, and chatter that follows `talk`."""
    for _ in range(voices):
        base = rng.choice([rng.uniform(105, 190), rng.uniform(190, 330)], p=[.72, .28]); slow = np.interp(t, np.arange(0, T + X + .4, .22), rng.standard_normal(int((T + X + .4) / .22) + 1)[:len(np.arange(0, T + X + .4, .22))])
        f0 = base * (1 + .035 * slow + .012 * np.sin(2 * np.pi * rng.uniform(4.5, 6.5) * t + rng.uniform(0, 6)) + .32 * roar); ph = 2 * np.pi * np.cumsum(f0) / SR + rng.uniform(0, 6)
        k = np.arange(0, T + X + .4, rng.uniform(.13, .24)); syl = np.interp(t, k, np.clip(rng.standard_normal(len(k)) * .7 + .1, 0, 1.4)); lag = int(rng.uniform(0, .22) * SR); sing = np.concatenate([np.zeros(lag), roar[:N - lag]]) * (.75 + .25 * slow)
        a, b = rng.uniform(430, 620), rng.uniform(820, 1150); out = np.zeros(N); mid = float(np.mean(f0))
        for h in range(1, 40):
            f = mid * h
            if f > 3300: break
            g = (1 / (1 + ((f - a) / 110) ** 2) + .62 / (1 + ((f - b) / 140) ** 2) + .10 / (1 + ((f - 2600) / 260) ** 2) + .03) / h ** .25
            out += np.sin(ph * h + rng.uniform(0, 6)) * g
        p = rng.uniform(-1, 1); add(0, out * (syl * talk + np.clip(sing, 0, 2)), 1 / voices ** .5 * rng.uniform(.4, 1), p)


def pad(notes, gain):
    for i, f in enumerate(notes):
        for d in (-1, 0, 1):
            f1 = round(f * T) / T + d / T  # whole turns in one loop
            a = (.6 + .4 * np.sin(2 * np.pi * t / T * (1 + i % 3) + i)) * gain / len(notes)
            add(0, sum(np.sin(2 * np.pi * f1 * h * t + i * h) / h ** 2.2 for h in (1, 2, 3)) * a, 1, d * .7)


if name == "night":
    crowd(70, curve([(0, 0), (1.8, .10), (2.85, .42), (3.4, .30), (5.6, .16), (7.6, .34), (8.6, .62), (8.95, 1.35), (10.2, 1.15), (11.8, .5), (12.8, .08), (15, 0)]), curve([(0, .30), (3, .22), (8.6, .2), (9, .05), (12, .2), (12.8, .30), (15, .3)]))
    for a in (.5, .98, 1.42, 1.82, 2.18, 2.5, 2.74): add(a, step(), .30 + a * .1, .1)
    add(2.90, kick(1), 1.5); add(8.70, net(), .55, -.2); add(8.72, kick(.45), .5, -.2)
    for a in (3.75, 4.6, 5.35): add(a, step(), .4)
elif name == "dusk":
    crowd(60, curve([(0, .05), (1.7, .12), (4.6, .2), (6.4, .35), (6.75, 1.0), (7.6, .6), (8.6, .1), (11, .28), (11.6, .5), (13, .1), (15.8, .3), (16.4, .45), (16.95, .05), (19, .05)]), curve([(0, .28), (19, .28)]))
    for a, p in ((1.78, .7), (2.87, .35), (3.88, .4), (4.72, .75), (6.12, .35), (6.55, 1), (9.72, .35), (10.13, .4), (10.40, .4), (10.98, .55), (11.22, .7), (14.72, .35), (15.12, .3), (15.86, .5), (16.02, .75)): add(a, kick(p), 1.25, rng.uniform(-.3, .3))
    for a in (.3, .65, 1.0, 5.0, 5.4, 7.95, 8.3, 8.68, 9.05, 9.4, 11.6, 12.0, 12.4, 13.4, 13.8, 14.2, 15.4): add(a, step(), .32, rng.uniform(-.4, .4))
elif name == "day":
    crowd(60, curve([(0, .06), (3.7, .2), (4.3, .45), (5.8, .3), (6.3, .85), (7.3, .5), (8.2, .1), (11, .35), (12.4, .6), (13.2, .06), (15, .06)]), curve([(0, .28), (15, .28)]))
    for a, p in ((.42, .4), (.95, .45), (1.17, .5), (3.84, .95), (4.86, .5), (5.42, .35), (6.2, 1), (8.88, .5), (9.95, .4), (11.08, .5), (12.3, .55)): add(a, kick(p), 1.25, rng.uniform(-.3, .3))
    for a in (.1, .7, 1.45, 1.8, 2.2, 2.7, 3.2, 3.55, 5.1, 5.85, 7.0, 8.3, 8.6, 9.3, 9.65, 10.4, 10.8, 11.5): add(a, step(), .3, rng.uniform(-.4, .4))
elif name == "space": pad([55, 82.4, 110, 164.8, 246.9, 329.6], 1.2)
else: pad([73.4, 110, 146.8, 185, 220, 293.7], 1.2)

# the bowl of the stadium answers
n = int(1.3 * SR); u = np.arange(n) / SR; wet = .16 if name in ("space", "desert") else .30
for ch in (L, R):
    ir = band(rng.standard_normal(n), 120, 1900) * np.exp(-u * 4.6); ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum()); m = N + n; ch += np.fft.irfft(np.fft.rfft(ch, m) * np.fft.rfft(ir, m), m)[:N] * wet
n = int(T * SR); x = N - n; k = np.linspace(0, 1, x); out = []
for ch in (L, R):
    ch = band(ch, 35, 5200); y = ch[:n].copy(); y[:x] = y[:x] * np.sqrt(k) + ch[n:] * np.sqrt(1 - k); out.append(y)  # the end flows into the start
s = np.stack(out, 1); s = np.tanh(s / np.percentile(np.abs(s), 99.7) * .8) * .85
S = np.abs(np.fft.rfft(s[:, 0])) ** 2; f = np.fft.rfftfreq(n, 1 / SR); print(name, "above 3 kHz: %.2f%%" % (S[f > 3000].sum() / S.sum() * 100), "rms by second", [round(float(np.sqrt((s[i * SR:(i + 1) * SR] ** 2).mean())), 2) for i in range(int(T))])
to = pathlib.Path(__file__).parent.parent / "docs/assets/tv" / f"{name}.m4a"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", str(to)], input=(s * 32767).astype("<i2").tobytes(), check=True)
