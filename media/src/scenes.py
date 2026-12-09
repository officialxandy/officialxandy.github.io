#!/usr/bin/env python3
"""scene builders — each returns a composited RGB frame at local time t"""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from base import *

COVERS = {
    'unical':   'unical-CRfmcqvP.webp',
    'xandycore':'xandycore-C-553WUZ.webp',
    'zand':     'zand-OyUxT7vm.webp',
    'x404':     'xandy404-CtzxYaA1.webp',
    'exp':      'experiments-BvJDSebc.webp',
    'drive':    'drive-CA5HuPUE.webp',
    'pine':     'pine-cToSKWb3.webp',
    'roadster': 'roadster-CN4Mkvhm.webp',
    'thissite': 'thissite-CMqQ5B2-.webp',
    'emere':    'emere-BhUrveh8.webp',
    'sikan':    'sikan-B6ds3YUe.webp',
    'kintu':    'kintu-DMJ8kCjY.webp',
    'ozidi':    'ozidi-C4yxVjxF.webp',
    'voice':    'voice-C5GNjZ-s.webp',
    'texture':  'texture-Bxc7elky.webp',
    'story':    'story-artwork-CYG3HUwc.jpg',
}

_c = {}
def cov(key, w, h):
    k = (key, int(w), int(h))
    if k not in _c:
        _c[k] = load(COVERS[key], w, h)
    return _c[k]


# ================================================================ 01 · COLD OPEN
ROOM_BG = vgrad(W, H, (243, 240, 246), (221, 216, 227))

def scene01(t, lt):
    img = ROOM_BG.copy()
    img = glow(img, W * 0.52, H * 0.46, 1500, 1500, (255, 255, 255), 0.55)
    d = ImageDraw.Draw(img)
    cx = (SAFE_L + SAFE_R) / 2

    # vertical rhythm, measured from baselines so nothing can collide
    y_eyebrow = 660
    y_word1 = 880
    y_word2 = 1068
    y_serif = 1232

    # rule above the eyebrow, wiping out from the centre
    p_rule = ease_out5(seg(lt, 0.0, 0.8))
    if p_rule > 0:
        half = 250 * p_rule
        d.line([(cx - half, y_eyebrow - 58), (cx + half, y_eyebrow - 58)],
               fill=(198, 192, 202), width=2)

    a = ease_out(seg(lt, 0.08, 0.62))
    if a > 0:
        bg = ROOM_BG.getpixel((5, 5))
        col = tuple(int(INK_SOFT[i] * a + bg[i] * (1 - a)) for i in range(3))
        label(d, (cx, y_eyebrow), 'Independent digital creator · Nigeria', col,
              size=25, tracking=7, anchor='ms')

    # OFFICIAL / XANDY — each word rises out of its own mask
    for word, delay, yb in [('OFFICIAL', 0.16, y_word1), ('XANDY', 0.30, y_word2)]:
        p = ease_out5(seg(lt, delay, delay + 0.8))
        if p <= 0:
            continue
        f = sans(200, 600, 76)
        tw = text_w(d, word, f, -3)
        box_h = 250
        layer = Image.new('RGBA', (int(tw) + 60, box_h), (0, 0, 0, 0))
        tracked(ImageDraw.Draw(layer), (30, box_h - 44), word, f, INK + (255,), -3, 'ls')
        cut = int(box_h * (1 - p))
        layer = layer.crop((0, cut, layer.width, box_h))
        img.paste(layer, (int(cx - tw / 2 - 30), int(yb - (box_h - 44) + cut)), layer)

    p3 = ease_out(seg(lt, 0.85, 1.6))
    if p3 > 0:
        f = serif(80)
        s2 = 'A digital exhibition'
        bg = ROOM_BG.getpixel((5, 5))
        col = tuple(int(GREEN_DEEP[i] * p3 + bg[i] * (1 - p3)) for i in range(3))
        d.text((cx, y_serif + (1 - p3) * 18), s2, font=f, fill=col, anchor='ms')

    # a slow breath beneath it all
    if lt > 1.4:
        b = 0.5 + 0.5 * math.sin((lt - 1.4) * 3.2)
        r = 5 + b * 2
        d.ellipse([cx - r, y_serif + 96 - r, cx + r, y_serif + 96 + r],
                  fill=tuple(int(c * (0.35 + 0.45 * b)) for c in GREEN))

    return finish(img)


# ================================================================ 02 · THE WALL
WALL = ['unical', 'xandycore', 'zand', 'x404', 'exp', 'drive', 'pine']
CW, CH = 520, 650

def scene02(t, lt):
    img = vgrad(W, H, (247, 245, 241), (225, 220, 230))
    img = glow(img, W * 0.5, H * 0.47, 1500, 1300, (255, 255, 255), 0.5)
    d = ImageDraw.Draw(img)

    p = ease_out5(seg(lt, 0.0, 0.7))
    if p > 0:
        label(d, (W / 2, 300 - (1 - p) * 16), 'The wall', INK_SOFT, size=24, tracking=8, anchor='ms')
        f, tw = fit(d, 'Seven works', 92, SAFE_R - SAFE_L, 600, 80)
        tracked(d, (W / 2, 400 - (1 - p) * 20), 'Seven works', f, INK, -1, 'ms')

    journey = ease_io(seg(lt, 0.3, 3.9))
    centre = journey * (len(WALL) - 1)   # lands squarely on the last frame

    R = CW * 2.0
    step = 17.0
    base_y = 985
    items = []
    for i, key in enumerate(WALL):
        off = i - centre
        th = math.radians(off * step)
        items.append((R - math.cos(th) * R, i, off, math.sin(th) * R))
    items.sort(reverse=True)

    for z, i, off, x in items:
        ao = abs(off)
        sc = max(0.5, 1.0 - ao * 0.105)
        depth = clamp(z / (R * 1.1))
        w = int(CW * sc * (1 - depth * 0.12))
        h = int(CH * sc * (1 - depth * 0.12))
        if w < 8 or h < 8:
            continue
        card = cov(WALL[i], w, h)
        dim = clamp(ao * 0.17, 0, 0.60)
        if dim > 0:
            card = Image.blend(card, Image.new('RGB', card.size, (228, 223, 232)), dim)

        cx = W / 2 + x
        cy = base_y - z * 0.14
        x0, y0 = int(cx - w / 2), int(cy - h / 2)
        if x0 > W + 40 or x0 + w < -40:
            continue
        matted(img, card, x0, y0, pad=10, blur=16, shadow=int(95 - ao * 20))

    # the wall fades into the floor near the frame's bottom
    fl = Image.new('L', (1, H))
    fp = fl.load()
    for y in range(H):
        v = clamp((y - H * 0.695) / (H * 0.20))
        fp[0, y] = int(140 * v * v)
    img.paste((219, 214, 224), (0, 0), fl.resize((W, H)))

    a = ease_out(seg(lt, 0.5, 1.2))
    if a > 0:
        d2 = ImageDraw.Draw(img)
        n = int(clamp(1 + round(journey * 7), 1, 7))
        label(d2, (W / 2, 1372), f'{n:02d} / 07'.replace(' ', ''),
              tuple(int(INK[i] * a) for i in range(3)), size=30, tracking=3, anchor='ms')
        # progress rail
        for i in range(7):
            on = i < n
            w2 = 46 if i < n - 1 else (78 if i == n - 1 else 46)
            x = W / 2 - (7 * 46 + 6 * 10) / 2 + i * 56
            d2.rounded_rectangle([x, 1420, x + w2, 1426], radius=3,
                                 fill=INK if on else (198, 192, 200))

    return finish(img)


# ================================================================ 03 · THE WORKS
WORKS = [
    ('unical',    '01 / Campus experience', 'UNICAL Life 3D', 'Eight semesters, one campus.', 'Live'),
    ('xandycore', '02 / African folklore',  'XandyCore',      'Rare legends, retold for a phone screen.', 'Ongoing'),
    ('drive',     '06 / Browser game',      'Xandy Drive',    'Your phone is the controller.', 'Live'),
]

def _chip(d, x, y, text, live=True, alpha=1.0):
    f = sans(23, 600, 90)
    s = text.upper()
    tw = text_w(d, s, f, 4)
    w, h = tw + 32 + 26, 50
    col = GREEN if live else CLAY
    col = tuple(int(c * alpha + 246 * (1 - alpha)) for c in col)
    d.rounded_rectangle([x, y, x + w, y + h], radius=h / 2, outline=col, width=2)
    d.ellipse([x + 16, y + h / 2 - 5, x + 26, y + h / 2 + 5], fill=col)
    tracked(d, (x + 34, y + h / 2), s, f, col, 4, 'lm')
    return w

def scene03(t, lt):
    per = 1.8
    idx = min(2, int(lt / per))
    local = lt - idx * per
    key, eyebrow, title, plaque, status = WORKS[idx]

    # the room borrows the work's colour, then washes most of it out
    tint = cov(key, W // 10, H // 10).resize((W, H), Image.BILINEAR).filter(ImageFilter.GaussianBlur(26))
    img = Image.blend(Image.new('RGB', (W, H), IVORY), tint, 0.26)
    img = Image.blend(img, vgrad(W, H, (252, 251, 248), (233, 229, 235)), 0.55)
    img = glow(img, W * 0.5, H * 0.34, 1400, 1200, (255, 255, 255), 0.42)

    d = ImageDraw.Draw(img)
    label(d, (W / 2, 250), 'The exhibition', INK_SOFT, size=24, tracking=8, anchor='ms')

    in_p = ease_out5(seg(local, 0.0, 0.5))
    out_p = ease_io(seg(local, per - 0.34, per))

    # ---- artwork occupies the upper-middle third, matted
    cw = 640
    ch = int(cw * 1.25)
    push = 1.0 + 0.05 * ease_io(seg(local, 0.0, per))
    big = cov(key, int(cw * push), int(ch * push))
    card = big.crop(((big.width - cw) // 2, (big.height - ch) // 2,
                     (big.width - cw) // 2 + cw, (big.height - ch) // 2 + ch))
    card_y = 400 + (1 - in_p) * 70 - out_p * 40
    card_x = W / 2 - cw / 2

    # neighbours, soft and cut off by the frame edges
    for k2, dx in [(WORKS[idx - 1][0] if idx else 'x404', -1.24), (WORKS[idx + 1][0] if idx < 2 else 'exp', 1.24)]:
        pw, ph = int(cw * 0.9), int(ch * 0.9)
        pim = cov(k2, pw, ph).filter(ImageFilter.GaussianBlur(8))
        pim = Image.blend(pim, Image.new('RGB', pim.size, IVORY), 0.5)
        px = W / 2 + dx * cw * 0.86
        paste_rounded(img, pim, (px - pw / 2, card_y + 14), 3)

    matted(img, card, card_x, card_y, pad=14, blur=30, shadow=120)

    # ---- type block sits strictly below the artwork
    ty = card_y + ch + 74
    a1 = ease_out(seg(local, 0.16, 0.55))
    if a1 > 0:
        label(d, (W / 2, ty), eyebrow, tuple(int(c * a1 + 252 * (1 - a1)) for c in GREEN),
              size=24, tracking=7, anchor='ms')

    a2 = ease_out5(seg(local, 0.22, 0.68))
    if a2 > 0:
        f, tw = fit(d, title, 96, SAFE_R - SAFE_L, 600, 80, tracking=-1)
        tracked(d, (W / 2, ty + 86 + (1 - a2) * 22), title, f, INK, -1, 'ms')

    # plaque, word by word
    # plaque gets its own band, wrapped to at most two lines
    f = serif(56)
    maxw = SAFE_R - SAFE_L
    lines = [plaque]
    if d.textlength(plaque, font=f) > maxw:
        words = plaque.split(' ')
        lines, cur = [], ''
        for wd in words:
            trial = (cur + ' ' + wd).strip()
            if d.textlength(trial, font=f) <= maxw:
                cur = trial
            else:
                if cur:
                    lines.append(cur)
                cur = wd
        lines.append(cur)
        if len(lines) > 2:                      # too tall: shrink a step
            f = serif(46)
            lines, cur = [], ''
            for wd in words:
                trial = (cur + ' ' + wd).strip()
                if d.textlength(trial, font=f) <= maxw:
                    cur = trial
                else:
                    if cur:
                        lines.append(cur)
                    cur = wd
            lines.append(cur)

    wordlist = [(li, wd) for li, ln in enumerate(lines) for wd in ln.split(' ')]
    k = 0
    for li, ln in enumerate(lines):
        total = d.textlength(ln, font=f)
        wx = W / 2 - total / 2
        yb = ty + 168 + li * 70
        for wd in ln.split(' '):
            wp = ease_out(seg(local, 0.40 + k * 0.035, 0.74 + k * 0.035))
            k += 1
            if wp > 0:
                d.text((wx, yb + (1 - wp) * 16), wd, font=f,
                       fill=tuple(int(GREEN_DEEP[c] * wp + 252 * (1 - wp)) for c in range(3)))
            wx += d.textlength(wd + ' ', font=f)

    a3 = ease_out(seg(local, 0.56, 0.9))
    if a3 > 0:
        cf = sans(23, 600, 90)
        tw = text_w(d, status.upper(), cf, 4)
        _chip(d, W / 2 - (tw + 58) / 2, ty + 168 + len(lines) * 70 + 22, status,
              status == 'Live', a3)

    # three dots mark the rhythm — small, quiet, well below the chip
    for i in range(3):
        on = i == idx
        r = 7 if on else 4
        cx2 = W / 2 + (i - 1) * 34
        cy2 = 1560
        d.ellipse([cx2 - r, cy2 - r, cx2 + r, cy2 + r],
                  fill=INK if on else (202, 197, 204))

    return finish(img)


# ================================================================ 04 · THE PERSON
def scene04(t, lt):
    img = vgrad(W, H, (238, 234, 240), (214, 209, 219))
    img = glow(img, W * 0.5, H * 0.36, 1600, 1500, (255, 255, 255), 0.55)
    d = ImageDraw.Draw(img)

    p = ease_back(seg(lt, 0.0, 0.8))
    if p > 0:
        size = int(520 * (0.9 + 0.1 * p))
        portrait = cover(Image.open(f'{ASSETS}/portrait-square-CAxAZ2RT.jpg').convert('RGB'), size, size)
        portrait = ImageEnhance.Color(portrait).enhance(0.72)
        portrait = ImageEnhance.Brightness(portrait).enhance(1.05)
        mask = Image.new('L', (size, size), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(1.0))
        sh = Image.new('L', (size + 100, size + 100), 0)
        ImageDraw.Draw(sh).ellipse([50, 56, size + 50, size + 56], fill=105)
        sh = sh.filter(ImageFilter.GaussianBlur(26))
        cx, cy = W / 2, 610
        img.paste((116, 110, 118), (int(cx - size / 2 - 50), int(cy - size / 2 - 50)), sh)
        img.paste(portrait, (int(cx - size / 2), int(cy - size / 2)), mask)
        d.ellipse([cx - size / 2 - 1, cy - size / 2 - 1, cx + size / 2 + 1, cy + size / 2 + 1],
                  outline=(255, 255, 255), width=3)

    a = ease_out5(seg(lt, 0.18, 0.78))
    if a > 0:
        f, _ = fit(d, 'Francis Chinonso', 78, SAFE_R - SAFE_L, 600, 80)
        tracked(d, (W / 2, 1000 - (1 - a) * 18), 'Francis Chinonso', f, INK, -1, 'ms')
        tracked(d, (W / 2, 1090 - (1 - a) * 18), 'Ikedinobi', f, INK, -1, 'ms')

    b = ease_out(seg(lt, 0.38, 0.95))
    if b > 0:
        f, _ = fit(d, 'Pure Chemistry, UNICAL — building in public.', 52, SAFE_R - SAFE_L,
                   serif_=True)
        d.text((W / 2, 1178), 'Pure Chemistry, UNICAL — building in public.', font=f,
               fill=tuple(int(INK_SOFT[i] * b + 238 * (1 - b)) for i in range(3)), anchor='ms')

    c = ease_out(seg(lt, 0.85, 1.5))
    if c > 0:
        yy = 1322
        d.line([(W / 2 - 230 * c, yy - 50), (W / 2 + 230 * c, yy - 50)], fill=(202, 196, 204), width=2)
        label(d, (W / 2, yy), 'Profiled by Neusroom · November 2026', INK_SOFT,
              size=23, tracking=5, anchor='ms')

    return finish(img)


# ================================================================ 05 · PLATE
def scene05(t, lt):
    img = vgrad(W, H, (31, 42, 36), (18, 24, 21))
    img = glow(img, W * 0.5, H * 0.42, 1700, 1400, (74, 104, 82), 0.26)
    img = glow(img, W * 0.5, H * 0.30, 1000, 700, (110, 138, 112), 0.10)
    # a whisper of the wall, far behind the plate
    faint = cov('texture', W // 14, H // 14).resize((W, H), Image.BILINEAR).filter(ImageFilter.GaussianBlur(34))
    img = Image.blend(img, faint, 0.07)
    d = ImageDraw.Draw(img)

    # a clay mark, top — the same dot that opens the film
    if lt > 0.15:
        b = 0.5 + 0.5 * math.sin(lt * 3.0)
        d.ellipse([W / 2 - 5, 262 - 5, W / 2 + 5, 262 + 5],
                  fill=tuple(int(c * (0.6 + 0.4 * b)) for c in CLAY))

    p = ease_out(seg(lt, 0.0, 0.7))
    if p > 0:
        label(d, (W / 2, 344 + (1 - p) * 14), 'A digital exhibition', (146, 170, 150),
              size=24, tracking=8, anchor='ms')

    q = ease_out5(seg(lt, 0.12, 0.9))
    if q > 0:
        f, _ = fit(d, 'OFFICIAL', 172, SAFE_R - SAFE_L - 20, 600, 76, tracking=-3)
        tracked(d, (W / 2, 520 + (1 - q) * 26), 'OFFICIAL', f, IVORY, -3, 'ms')
        tracked(d, (W / 2, 668 + (1 - q) * 26), 'XANDY', f, IVORY, -3, 'ms')

    r = ease_out(seg(lt, 0.5, 1.15))
    if r > 0:
        f2 = serif(72)
        d.text((W / 2, 836), 'Creating, building, exploring', font=f2,
               fill=tuple(int(190 * r) for _ in range(3)), anchor='ms')
        d.text((W / 2, 930), 'beyond the ordinary.', font=f2,
               fill=tuple(int(190 * r) for _ in range(3)), anchor='ms')

    s = ease_out5(seg(lt, 0.8, 1.5))
    if s > 0:
        boxw = SAFE_R - SAFE_L
        x0, y0, boxh = SAFE_L, 1090, 158
        d.rounded_rectangle([x0, y0, x0 + boxw, y0 + boxh], radius=6,
                            outline=(92, 118, 96), width=2)
        label(d, (W / 2, y0 + 52), 'Visit', (146, 170, 150), size=21, tracking=8, anchor='ms')
        fa, _ = fit(d, 'OFFICIALXANDY.GITHUB.IO', 46, boxw - 56, 500, 90)
        tracked(d, (W / 2, y0 + 118), 'OFFICIALXANDY.GITHUB.IO', fa, IVORY, 2, 'ms')

    u = ease_out(seg(lt, 1.2, 1.85))
    if u > 0:
        label(d, (W / 2, 1370), 'One handle, everywhere · @Official_xandy', (146, 170, 150),
              size=22, tracking=4, anchor='ms')

    return finish(img, vig=1.15)
