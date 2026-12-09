#!/usr/bin/env python3
"""TAKE 47 — assemble: timeline, audio bed, render, encode"""
import math, os, subprocess, sys, time
import numpy as np
from PIL import Image

sys.path.insert(0, '/tmp/toon')
from toon import W, H, CW, CH, FPS, sans, OUT, DARK
import shots

FF = open('/tmp/ad/ffpath').read().strip()
SR = 44100


def adur(path):
    out = subprocess.run([FF, '-i', path, '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    for line in reversed(out.splitlines()):
        if 'time=' in line:
            t = line.split('time=')[1].split()[0]
            h, m, s = t.split(':')
            return int(h) * 3600 + int(m) * 60 + float(s)
    return 0.0


# ---------------------------------------------------------------- narration
# The film is a straight sequence: each line plays, then a small tail, then the
# next. `shot` names the visual that runs underneath.
SEQ = [
    ('vo/01.mp3', 0.9,  'ch_open'),
    ('vo/02.mp3', 0.9,  'ch_open'),
    ('vo/03.mp3', 1.5,  'ch_plan'),
    ('vo/04.mp3', 1.2,  'ch_plan'),
    ('vo/05.mp3', 1.1,  'ch_light'),
    ('vo/06.mp3', 1.3,  'ch_sound'),
    ('vo/07.mp3', 1.0,  'ch_talent'),
    ('vo/08.mp3', 0.8,  'ch_talent'),
    ('vo/09.mp3', 1.5,  'ch_honest'),
    ('vo/10.mp3', 1.2,  'ch_final'),
    (None,        9.0,  'ch_coda'),
    (None,        4.2,  'endcard'),
]
TAIL = 1.1


def build_timeline():
    clock = 0.0
    vo, chapters = [], []
    for clip, gap, shot in SEQ:
        clock += gap
        if chapters and chapters[-1][0] == shot:
            chapters[-1][1] = clock
        else:
            chapters.append([shot, clock])
        if clip:
            vo.append((clock, clip, shot))
            clock += adur('/tmp/toon/' + clip) + TAIL
    for c in chapters:
        c[1] += 0.5
    return vo, [tuple(c) for c in chapters], clock


CHAPTER_FN = {
    'ch_open': 'ch_open', 'ch_plan': 'ch_plan', 'ch_light': 'ch_light',
    'ch_sound': 'ch_sound', 'ch_talent': 'ch_talent', 'ch_honest': 'ch_honest',
    'ch_final': 'ch_final', 'ch_coda': 'ch_coda', 'endcard': 'endcard',
}


# ================================================================ audio
def build_audio(vo, chapters, total, out='/tmp/toon/score.wav'):
    n = int(total * SR)
    mix = np.zeros(n, dtype=np.float64)

    for start, clip, shot in vo:
        pcm = subprocess.run([FF, '-v', 'error', '-i', '/tmp/toon/' + clip,
                              '-ar', str(SR), '-ac', '1', '-f', 's16le', '-'],
                             capture_output=True).stdout
        a = np.frombuffer(pcm, dtype='<i2').astype(np.float64) / 32768.0
        s = int(start * SR)
        e = min(n, s + len(a))
        if e > s:
            mix[s:e] += a[:e - s]

    t = np.arange(n) / SR
    # ---- music: a tired, affectionate loop in A minor
    music = np.zeros(n)
    roots = [110.00, 110.00, 130.81, 174.61, 110.00, 110.00, 146.83, 130.81]
    bar = total / len(roots)
    for bi, r in enumerate(roots):
        s0 = int(bi * bar * SR)
        s1 = min(n, int((bi + 1) * bar * SR))
        m = s1 - s0
        if m <= 0:
            continue
        for beat in range(3):
            bs = int(beat * 0.8 * SR)
            if bs >= m:
                break
            bl = min(m - bs, int(1.4 * SR))
            env = np.exp(-np.arange(bl) / SR * 4.2)
            v = np.sin(2 * np.pi * r * np.arange(bl) / SR) * env
            music[s0 + bs:s0 + bs + bl] += v * 0.30
        for i, semi in enumerate([0, 7, 12]):
            note = r * 2 ** (semi / 12) * 2
            ns = int((0.4 + i * 0.55) * SR)
            if ns >= m:
                break
            nl = min(m - ns, int(1.8 * SR))
            env = np.exp(-np.arange(nl) / SR * 2.6)
            v = (np.sin(2 * np.pi * note * np.arange(nl) / SR) * 0.5
                 + np.sin(2 * np.pi * note * 2 * np.arange(nl) / SR) * 0.12)
            music[s0 + ns:s0 + ns + nl] += v * env * 0.13
    for f in (220.0, 261.63, 329.63):
        music += np.sin(2 * np.pi * f * t) * 0.016 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.05 * t))
    mix += music * 0.60

    # ---- sfx
    rng = np.random.default_rng(3)

    def blip(at, f0=880, f1=1320, dur=0.16, amp=0.20):
        s = int(at * SR); L = int(dur * SR)
        if s < 0 or s + L > n:
            return
        tt = np.arange(L) / SR
        f = np.linspace(f0, f1, L)
        v = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / (dur * 0.4))
        mix[s:s + L] += v * amp

    def thud(at, amp=0.5, low=68):
        s = int(at * SR); L = int(0.9 * SR)
        if s < 0 or s + L > n:
            return
        tt = np.arange(L) / SR
        v = np.sin(2 * np.pi * low * tt * (1 - 0.3 * tt)) * np.exp(-tt * 5.0)
        mix[s:s + L] += v * amp

    def whoosh(at, dur=0.45, amp=0.16):
        s = int(at * SR); L = int(dur * SR)
        if s < 0 or s + L > n:
            return
        noise = rng.standard_normal(L)
        noise = np.convolve(noise, np.ones(9) / 9, mode='same')
        env = np.sin(np.linspace(0, math.pi, L)) ** 1.6
        mix[s:s + L] += noise * env * amp

    def generator(at, dur, amp=0.10):
        s = int(at * SR); L = int(dur * SR)
        if s < 0 or s + L > n:
            return
        tt = np.arange(L) / SR
        buzz = (np.sin(2 * np.pi * 61 * tt) * 0.6
                + np.sin(2 * np.pi * 122 * tt) * 0.3
                + rng.standard_normal(L) * 0.12)
        env = np.minimum(1, np.minimum(tt / 0.4, (dur - tt) / 0.5))
        mix[s:s + L] += buzz * env * amp

    ch = dict(chapters)
    generator(ch['ch_sound'] + 1.5, 8.0, 0.085)
    whoosh(ch['ch_light'] + 3.6, 0.5, 0.20)
    thud(ch['ch_light'] + 4.1, 0.45)
    thud(ch['ch_plan'] + 2.6, 0.30, 90)
    blip(ch['ch_plan'] + 8.5, 300, 700, 0.35, 0.22)
    blip(ch['ch_talent'] + 1.4, 700, 900, 0.12, 0.18)
    whoosh(ch['ch_talent'] + 5.0, 0.7, 0.13)
    for i in range(7):
        blip(ch['ch_talent'] + 6.6 + i * 0.26, 460 + i * 40, 520 + i * 40, 0.09, 0.08)
    blip(ch['ch_final'] + 6.4, 200, 900, 0.30, 0.22)
    thud(ch['ch_final'] + 6.4, 0.35, 80)
    blip(ch['ch_coda'] + 3.2, 1400, 1100, 0.18, 0.16)
    for i in range(2):
        blip(ch['ch_coda'] + 1.6 + i * 0.9, 900, 1200, 0.12, 0.06)

    mix = np.convolve(mix, np.ones(3) / 3, mode='same')
    mix *= np.clip(t / 0.8, 0, 1)
    mix *= np.clip((total - t) / 2.0, 0, 1)
    peak = np.max(np.abs(mix)) or 1.0
    mix = mix / peak * 0.90
    mix = np.tanh(mix * 1.2) / np.tanh(1.2)

    import wave
    pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
    with wave.open(out, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    return out


# ================================================================ render
_FN = {}


def _frame(args):
    i, spans, total_frames, outdir = args
    tt = i / FPS
    for name, a, b in spans:
        if a <= tt < b or name == spans[-1][0]:
            if name not in _FN:
                _FN[name] = getattr(shots, name)
            f = _FN[name](tt - a).convert('RGB')
            if i > total_frames - int(FPS * 0.9):
                k = (i - (total_frames - FPS * 0.9)) / (FPS * 0.9)
                f = Image.blend(f, Image.new('RGB', f.size, DARK), min(1.0, k))
            f = f.resize((W, H), Image.LANCZOS)
            f.save(f'{outdir}/f{i:05d}.jpg', quality=92, subsampling=1)
            return i
    return i


def render(chapters, total, workers=4, outdir='/tmp/toon/out'):
    import multiprocessing as mp
    os.makedirs(outdir, exist_ok=True)
    total_frames = int(math.ceil(total * FPS))
    spans = [(chapters[i][0], chapters[i][1],
              chapters[i + 1][1] if i + 1 < len(chapters) else total)
             for i in range(len(chapters))]
    jobs = [(i, spans, total_frames, outdir) for i in range(total_frames)]
    t0 = time.time()
    with mp.Pool(workers) as pool:
        for k, _ in enumerate(pool.imap_unordered(_frame, jobs, chunksize=3), 1):
            if k % 80 == 0 or k == total_frames:
                el = time.time() - t0
                print(f'  {k}/{total_frames}  {el:.0f}s  ({k/el:.2f} fps)', flush=True)
    return total_frames


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'plan'
    vo, chapters, total = build_timeline()
    if cmd == 'plan':
        for name, t0 in chapters:
            print(f'{name:10s} starts {t0:7.2f}s')
        print(f'total {total:.2f}s  frames@{FPS} = {int(math.ceil(total*FPS))}')
    elif cmd == 'audio':
        print(build_audio(vo, chapters, total))
    elif cmd == 'render':
        w = int(sys.argv[2]) if len(sys.argv) > 2 else 4
        print('frames:', render(chapters, total, w))
