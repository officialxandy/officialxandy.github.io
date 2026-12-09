#!/usr/bin/env python3
"""
Original score for the 20s ad. Synthesised, so it is free to use and cannot
trip a copyright claim on TikTok / Reels / Shorts.

22050 Hz mono. Pad in D minor with a slow filter sweep, an A2 D3 F3 A3 arpeggio
that accelerates, soft sine impacts on the beat cuts, pink-noise air.
"""
import math
import struct
import wave

import numpy as np

SR = 22050
DUR = 20.0
N = int(SR * DUR)
t = np.arange(N) / SR

rng = np.random.default_rng(7)

# ---------------------------------------------------------------- harmony
# a Dm(add9) → Bb(maj7) → F(maj9) drift, each voice gently detuned so the
# pad breathes instead of sitting still
CHORDS = [
    ([146.83, 174.61, 220.00, 261.63, 329.63], 0.0, 7.2),    # D3 F3 A3 C4 E4
    ([116.54, 174.61, 233.08, 293.66, 349.23], 6.4, 13.4),   # Bb2 F3 Bb3 D4 F4
    ([87.31, 174.61, 261.63, 329.63, 440.00], 12.6, 17.3),  # F2 F3 C4 E4 A4
    ([58.27, 146.83, 220.00, 293.66, 440.00], 16.7, 20.0),   # Bb1 D3 A3 D4 A4
]

def env(n, a, r, sr=SR):
    a_n, r_n = max(1, int(a * sr)), max(1, int(r * sr))
    e = np.ones(n)
    a_n = min(a_n, n)
    e[:a_n] = np.linspace(0, 1, a_n) ** 0.6
    r_n = min(r_n, n)
    e[-r_n:] *= np.linspace(1, 0, r_n) ** 1.4
    return e

pad = np.zeros(N)
for notes, start, end in CHORDS:
    s, e = int(start * SR), min(N, int(end * SR))
    n = e - s
    seg = np.zeros(n)
    for f in notes:
        for det in (-0.16, 0.0, 0.17):
            ff = f * (1 + det / 100)
            # a couple of soft harmonics make it feel like a bowed string
            v = (np.sin(2 * np.pi * ff * t[:n]) * 1.0
                 + np.sin(2 * np.pi * ff * 2 * t[:n]) * 0.16
                 + np.sin(2 * np.pi * ff * 3 * t[:n]) * 0.05)
            # slow vibrato
            v *= 1 + 0.06 * np.sin(2 * np.pi * 0.23 * t[:n] + f)
            seg += v / len(notes)
    seg *= env(n, 1.6, 2.4)
    seg /= 3.0
    pad[s:e] += seg

# ---------------------------------------------------------------- arpeggio
notes_pool = [220.00, 261.63, 293.66, 329.63, 440.00, 523.25]
arp = np.zeros(N)
# tempo rises then settles: 0.42s steps at the start, 0.26s at the end
pos = 1.2
i = 0
while pos < 19.2:
    dur = 0.34 + 0.10 * math.sin(i * 0.7)
    s = int(pos * SR)
    n = min(int(dur * 2.2 * SR), N - s)
    if n > 0:
        f = notes_pool[(i * 2 + (i // 3)) % len(notes_pool)]
        v = (np.sin(2 * np.pi * f * t[:n]) * 0.5
             + np.sin(2 * np.pi * f * 2.0 * t[:n]) * 0.10)
        e = np.exp(-t[:n] * 3.4)
        ramp = np.clip((pos - 1.0) / 3.0, 0, 1) * np.clip((19.0 - pos) / 2.5, 0.2, 1)
        arp[s:s + n] += v * e * 0.16 * ramp
    pos += dur
    i += 1

# ---------------------------------------------------------------- impacts
def impact(at, size=1.0, low=52.0):
    s = int(at * SR)
    n = min(int(2.4 * SR), N - s)
    if n <= 0:
        return
    tt = t[:n]
    sub = np.sin(2 * np.pi * low * tt * (1 - 0.18 * tt)) * np.exp(-tt * 2.6)
    click = rng.standard_normal(n) * np.exp(-tt * 46) * 0.35
    body = np.sin(2 * np.pi * (low * 2.0) * tt) * np.exp(-tt * 6.0) * 0.3
    v = (sub * 0.95 + body + click) * size
    impact.all.append((s, v))

impact.all = []

# land on the cuts, but not on the very first — the pad should arrive alone
for at, size in [(2.40, 0.62), (7.60, 0.80), (10.40, 0.42), (13.00, 0.72), (17.20, 0.95)]:
    impact(at, size)

# ---------------------------------------------------------------- air
air = rng.standard_normal(N)
# one-pole high-pass to keep only the hiss, then a slow swell
air = np.concatenate([[0], np.diff(air)])
air = air / (np.max(np.abs(air)) + 1e-9)
slow = 0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * t - 1.2)
air *= slow * 0.022

# ---------------------------------------------------------------- mix
mix = pad * 0.52 + arp + air
for s, v in impact.all:
    mix[s:s + len(v)] += v * 0.55

# gentle low-pass on the whole thing to remove synth fizz
k = np.ones(5) / 5
mix = np.convolve(mix, k, mode='same')

# ---------------------------------------------------------------- space
# a short stereo-ish tail (mono here, the encoder will keep it mono)
ir_n = int(1.1 * SR)
ir = rng.standard_normal(ir_n) * np.exp(-np.arange(ir_n) / (0.22 * SR))
ir[0] = 1.0
wet = np.convolve(mix, ir[:ir_n], mode='full')[:N] * 0.06
mix = mix + wet

# ---------------------------------------------------------------- fades + master
fade_in = np.clip(t / 0.9, 0, 1) ** 1.5
fade_out = np.clip((DUR - t) / 1.4, 0, 1) ** 1.3
mix *= fade_in * fade_out

peak = np.max(np.abs(mix))
mix = mix / peak * 0.92
# soft clip for a little glue
mix = np.tanh(mix * 1.25) / np.tanh(1.25)

# 16-bit PCM
pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
with wave.open('/tmp/ad/score.wav', 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())

print('wrote /tmp/ad/score.wav', round(N / SR, 2), 's  peak', round(float(np.max(np.abs(mix))), 3))
