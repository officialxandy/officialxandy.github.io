#!/usr/bin/env python3
"""render frames, then encode.  usage: render.py stills | render.py video [workers]"""
import os, sys, time
from PIL import Image
from base import *
import scenes

OUT = '/tmp/ad/out'
os.makedirs(OUT, exist_ok=True)

# beat clock: (start, end, fn) — each scene receives its own local time
BEATS = [
    (0.00,  3.40, scenes.scene01),
    (2.40,  7.60, scenes.scene02),
    (7.60, 13.00, scenes.scene03),
    (13.00, 17.20, scenes.scene04),
    (17.20, 20.00, scenes.scene05),
]

# where a straight cut reads better than a dissolve, say so per beat index.
# (0->1 and 1->2 dissolve; 2->3 and 3->4 are deliberate cuts)
XFADE = 0.45
NO_DISSOLVE = {3, 4}


def frame(t):
    """pick the active beat and cross-fade across beat boundaries"""
    for i, (a, b, fn) in enumerate(BEATS):
        if a <= t < b + 1e-6 or i == len(BEATS) - 1:
            local = t - a
            f = fn(t, local)
            # blend up from the previous beat over the first XFADE of this one
            if i > 0 and i not in NO_DISSOLVE and local < XFADE:
                pa, pb, pfn = BEATS[i - 1]
                pf = pfn(t, min(t - pa, pb - pa - 1e-3))
                f = Image.blend(pf, f, ease_io(local / XFADE))
            break
    if t > DUR - 0.6:
        p = ease_io((t - (DUR - 0.6)) / 0.6)
        f = Image.blend(f, Image.new('RGB', (W, H), (16, 20, 18)), p)
    return f


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'stills'

    if mode == 'stills':
        for t in [0.8, 2.0, 3.2, 4.2, 5.6, 7.0, 8.6, 10.4, 12.2, 14.2, 16.2, 18.4, 19.5]:
            t0 = time.time()
            im = frame(t)
            p = f'/tmp/ad/still-{t:05.2f}.png'
            im.save(p)
            print(f'{p}  {time.time()-t0:.2f}s')
        sys.exit()

    # ---------------------------------------------------------------- video
    from multiprocessing import Pool
    workers = int(sys.argv[2]) if len(sys.argv) > 2 else max(2, (os.cpu_count() or 4))
    total = N
    print(f'rendering {total} frames with {workers} workers', flush=True)

    def job(i):
        t = i / FPS
        im = frame(t)
        p = f'{OUT}/f{i:05d}.jpg'
        im.save(p, quality=95, subsampling=1)
        return i

    t0 = time.time()
    with Pool(workers) as pool:
        for n, _ in enumerate(pool.imap_unordered(job, range(total), chunksize=4), 1):
            if n % 60 == 0 or n == total:
                el = time.time() - t0
                print(f'  {n}/{total}  {el:.0f}s  ({n/el:.2f} fps)', flush=True)
    print('frames done', flush=True)

# ---------------------------------------------------------------------------
# encode (run after `render.py video` and `audio.py`):
#
#   FF=$(python3 -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
#   $FF -y -framerate 30 -i out/f%05d.jpg -i score.wav \
#     -vf "scale=in_range=full:out_range=tv,format=yuv420p" \
#     -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
#     -c:v libx264 -profile:v high -level 4.2 -pix_fmt yuv420p \
#     -crf 19 -preset slow -g 60 -keyint_min 30 -sc_threshold 0 \
#     -c:a aac -b:a 160k -ar 44100 -ac 2 -shortest -movflags +faststart \
#     officialxandy-website-ad-9x16.mp4
# ---------------------------------------------------------------------------
