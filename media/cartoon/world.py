#!/usr/bin/env python3
"""rooms, props and shot helpers for TAKE 47"""
import math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
from toon import *

# ---------------------------------------------------------------- timeline map
# chapter starts (seconds) — wide beats, dialogue is placed inside them
BEAT = {
    'open':   0.0,
    'plan':  11.0,
    'light': 25.5,
    'sound': 40.0,
    'talent':54.0,
    'honest':68.0,
    'final': 81.0,
    'coda':  92.0,
}
DUR = 100.0


# ---------------------------------------------------------------- rooms
def room_base(hour='night', warmth=1.0):
    img = Image.new('RGB', (CW, CH), ROOM)
    d = ImageDraw.Draw(img)
    # wall bands
    d.rectangle([0, 0, CW, CH * 0.62], fill=ROOM)
    d.rectangle([0, CH * 0.62, CW, CH], fill=(18, 32, 31))
    d.line([(0, CH * 0.62), (CW, CH * 0.62)], fill=(12, 22, 21), width=6)
    # a suggested window, boarded-ish
    d.rectangle([CW * 0.10, CH * 0.14, CW * 0.36, CH * 0.42], fill=(15, 30, 30))
    d.rectangle([CW * 0.10, CH * 0.14, CW * 0.36, CH * 0.42], outline=OUT, width=6)
    d.line([(CW * 0.23, CH * 0.14), (CW * 0.23, CH * 0.42)], fill=OUT, width=5)
    d.line([(CW * 0.10, CH * 0.28), (CW * 0.36, CH * 0.28)], fill=OUT, width=5)
    # a poster on the wall
    d.rectangle([CW * 0.62, CH * 0.13, CW * 0.88, CH * 0.36], fill=(30, 46, 44))
    d.rectangle([CW * 0.62, CH * 0.13, CW * 0.88, CH * 0.36], outline=OUT, width=5)
    f = sans(46, 800, 82)
    d.text((CW * 0.75, CH * 0.205), 'KEEP', font=f, fill=(196, 120, 60), anchor='ms')
    d.text((CW * 0.75, CH * 0.255), 'GOING', font=f, fill=(196, 120, 60), anchor='ms')
    # floor
    for i in range(6):
        y = CH * 0.62 + i * CH * 0.07
        d.line([(0, y), (CW, y)], fill=(14, 26, 25), width=3)
    return img


def lamp_light(img, cx, cy, r, strength=1.0, color=LAMP):
    """a warm pool, as a screen-blend so it lights rather than paints"""
    layer = Image.new('L', (CW, CH), 0)
    n = 190
    sm = Image.new('L', (n, n))
    px = sm.load()
    c = (n - 1) / 2
    for y in range(n):
        dy = (y - c) / c
        for x in range(n):
            dx = (x - c) / c
            px[x, y] = int(255 * max(0.0, 1 - math.hypot(dx, dy)) ** 2.1)
    sm = sm.resize((int(r * 2), int(r * 2)), Image.BICUBIC)
    layer.paste(sm, (int(cx - r), int(cy - r)))
    tint = Image.new('RGB', (CW, CH), color)
    lit = ImageChops.screen(img, Image.composite(tint, Image.new('RGB', (CW, CH), (0, 0, 0)), layer))
    return lit


def torch_spot(img, cx, cy, r, power=1.0):
    """harsher, cooler light from a torch"""
    return lamp_light(img, cx, cy, r, 1.0, (255, 246, 214))


def darkness(img, amount):
    return Image.blend(img, Image.new('RGB', (CW, CH), DARK), amount)


def phone_glow(img, cx, cy, r=340, power=1.0):
    return lamp_light(img, cx, cy, r, power, (176, 214, 255))


def grain_soft(img):
    g = Image.effect_noise((CW // 3, CH // 3), 26).resize((CW, CH), Image.BILINEAR).convert('RGB')
    return Image.blend(img, ImageChops.overlay(img, g), 0.16)


# ---------------------------------------------------------------- props
def draw_phone(img, x, y, w=150, angle=0, screen=None, dead=False):
    h = int(w * 1.95)
    ph = Image.new('RGBA', (w + 40, h + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(ph)
    d.rounded_rectangle([20, 20, 20 + w, 20 + h], radius=int(w * 0.16), fill=OUT)
    d.rounded_rectangle([26, 26, 14 + w, 14 + h], radius=int(w * 0.14), fill=(246, 244, 240))
    # screen
    if screen == 'battery':
        d.text((20 + w / 2, 20 + h * 0.30), '3%', font=sans(int(w * 0.62), 800, 84),
               fill=(196, 70, 50), anchor='ms')
        d.rounded_rectangle([20 + w * 0.2, 20 + h * 0.46, 20 + w * 0.8, 20 + h * 0.52],
                            radius=8, outline=OUT, width=4)
        d.rectangle([20 + w * 0.22, 20 + h * 0.475, 20 + w * 0.26, 20 + h * 0.505], fill=(196, 70, 50))
    elif screen == 'rec':
        d.rectangle([20, 20, 20 + w, 20 + h], fill=(30, 40, 46))
        d.ellipse([20 + w * 0.42, 20 + h * 0.44, 20 + w * 0.58, 20 + h * 0.56], fill=(220, 70, 60))
        d.text((20 + w / 2, 20 + h * 0.62), 'REC', font=sans(int(w * 0.22), 800, 90),
               fill=(240, 240, 240), anchor='ms')
    elif screen == 'view':
        d.rectangle([20, 20, 20 + w, 20 + h], fill=(26, 36, 42))
        d.text((20 + w / 2, 20 + h * 0.44), '1', font=sans(int(w * 0.7), 800, 84),
               fill=(240, 240, 240), anchor='ms')
        d.text((20 + w / 2, 20 + h * 0.56), 'VIEW', font=sans(int(w * 0.18), 700, 90),
               fill=(150, 170, 180), anchor='ms')
    else:
        d.rectangle([20, 20, 20 + w, 20 + h], fill=(18, 28, 30) if dead else (236, 232, 226))
    # lens
    d.ellipse([20 + w * 0.40, 20 + h * 0.955, 20 + w * 0.60, 20 + h * 0.985], fill=OUT)
    if angle:
        ph = ph.rotate(-angle, resample=Image.BICUBIC, center=(20 + w / 2, 20 + h / 2))
    img.alpha_composite(ph, (int(x - ph.width / 2), int(y - ph.height / 2)))
    return img


def draw_torch(img, x, y, angle=0, on=True, size=1.0):
    w, h = int(150 * size), int(74 * size)
    t = Image.new('RGBA', (w + 40, h + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(t)
    d.rounded_rectangle([20, 20, 20 + w, 20 + h], radius=int(h * 0.3), fill=OUT)
    d.rounded_rectangle([26, 26, 14 + w, 14 + h], radius=int(h * 0.28), fill=(74, 84, 92))
    d.rounded_rectangle([20 + w * 0.62, 30, 20 + w * 0.98, 10 + h], radius=int(h * 0.26),
                        fill=(196, 200, 204))
    if on:
        d.ellipse([20 + w * 0.72, 20 + h * 0.28, 20 + w * 0.96, 20 + h * 0.72], fill=(255, 248, 210))
    t = t.rotate(-angle, resample=Image.BICUBIC, expand=True)
    img.alpha_composite(t, (int(x - t.width / 2), int(y - t.height / 2)))
    return img


def cap_sprite(size=1.0, backwards=False, colour=None):
    w = int(300 * size)
    h = int(210 * size)
    c = Image.new('RGBA', (w + 40, h + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(c)
    col = colour or CAP
    cx, cy = (w + 40) / 2, h * 0.62
    if backwards:
        d.pieslice([cx - w * .42 - 5, cy - h * .52 - 5, cx + w * .42 + 5, cy + h * .30 + 5],
                   start=0, end=180, fill=OUT)
        d.pieslice([cx - w * .42, cy - h * .50, cx + w * .42, cy + h * .28], start=0, end=180, fill=col)
        d.polygon([(cx - w * .50, cy - h * .06), (cx + w * .50, cy - h * .06),
                   (cx + w * .50, cy + h * .10), (cx - w * .50, cy + h * .10)], fill=col)
        d.polygon([(cx - w * .50, cy - h * .08), (cx + w * .50, cy - h * .08),
                   (cx + w * .50, cy + h * .04), (cx - w * .50, cy + h * .04)], fill=OUT)
    else:
        d.pieslice([cx - w * .42 - 5, cy - h * .55 - 5, cx + w * .42 + 5, cy + h * .22 + 5],
                   start=180, end=360, fill=OUT)
        d.pieslice([cx - w * .42, cy - h * .53, cx + w * .42, cy + h * .20], start=180, end=360, fill=col)
        # brim
        d.polygon([(cx - w * .10, cy - h * .02), (cx + w * .62, cy + h * .08),
                   (cx + w * .58, cy + h * .24), (cx - w * .10, cy + h * .14)], fill=OUT)
        d.polygon([(cx - w * .10, cy + h * .00), (cx + w * .58, cy + h * .10),
                   (cx + w * .56, cy + h * .19), (cx - w * .10, cy + h * .10)], fill=col)
        d.ellipse([cx - 11, cy - h * .55 - 11, cx + 11, cy - h * .55 + 11], fill=col)
    return c


def draw_phone_to_camera(img, x, y, w=190, rec=True, dead=False):
    """a phone seen from BEHIND: the back panel faces us, a lens at the top."""
    h = int(w * 1.95)
    ph = Image.new('RGBA', (w + 40, h + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(ph)
    d.rounded_rectangle([20, 20, 20 + w, 20 + h], radius=int(w * 0.16), fill=OUT)
    d.rounded_rectangle([27, 27, 13 + w, 13 + h], radius=int(w * 0.14),
                        fill=(38, 46, 54) if not dead else (26, 30, 34))
    # camera island
    d.rounded_rectangle([20 + w * 0.10, 34, 20 + w * 0.52, 30 + w * 0.52], radius=int(w * 0.10),
                        fill=(26, 32, 38))
    for i in range(2):
        cx = 20 + w * 0.22 + (i % 2) * w * 0.20
        cy = 44 + w * 0.20 + (i // 2) * w * 0.20
        d.ellipse([cx - w * 0.075, cy - w * 0.075, cx + w * 0.075, cy + w * 0.075], fill=(10, 12, 14))
        d.ellipse([cx - w * 0.040, cy - w * 0.040, cx + w * 0.040, cy + w * 0.040], fill=(44, 60, 76))
        d.ellipse([cx - w * 0.014, cy - w * 0.014, cx + w * 0.014, cy + w * 0.014], fill=(150, 190, 220))
    if rec:
        d.ellipse([20 + w / 2 - 16, 20 + h * 0.86, 20 + w / 2 + 16, 20 + h * 0.86 + 32],
                  fill=(214, 60, 50))
    img.alpha_composite(ph, (int(x - ph.width / 2), int(y - ph.height / 2)))
    return img


def draw_books(img, x, y, n=5, wobble=0.0):
    colors = [(176, 96, 60), (70, 96, 116), (150, 140, 96), (92, 116, 96), (120, 80, 96)]
    yy = y
    for i in range(n):
        w = 190 - i * 12 + (i % 2) * 16
        h = 30
        xo = x + math.sin(i * 1.7 + wobble) * (8 + i * 3)
        r = Image.new('RGBA', (CW, 4), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([xo - w / 2 - 5, yy - h - 5, xo + w / 2 + 5, yy + 5], radius=7, fill=OUT)
        d.rounded_rectangle([xo - w / 2, yy - h, xo + w / 2, yy], radius=5,
                            fill=colors[i % len(colors)])
        yy -= h + 3
    return img


def caption_sticker(img, text, x, y, scale=1.0, rot=0.0, color=(252, 250, 246), ink=OUT,
                    bg=(214, 68, 52)):
    f = sans(int(96 * scale), 800, 84)
    tw = f.getlength(text)
    pad = int(34 * scale)
    w, h = int(tw + pad * 2), int(150 * scale)
    box = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(box)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=int(18 * scale), fill=bg + (255,))
    d.text((w / 2, h / 2), text, font=f, fill=color, anchor='mm')
    if rot:
        box = box.rotate(rot, resample=Image.BICUBIC, expand=True)
    img.alpha_composite(box, (int(x - box.width / 2), int(y - box.height / 2)))
    return img


def speech_bubble(img, x, y, text, scale=1.0, tail='left'):
    f = sans(max(6, int(62 * scale)), 700, 86)
    tw = f.getlength(text)
    pad = int(46 * scale)
    w, h = int(tw + pad * 2), int(150 * scale)
    b = Image.new('RGBA', (w + 80, h + 110), (0, 0, 0, 0))
    d = ImageDraw.Draw(b)
    d.rounded_rectangle([4, 4, w + 4, h + 4], radius=26, fill=OUT)
    d.rounded_rectangle([0, 0, w, h], radius=24, fill=(252, 250, 246))
    d.text((w / 2, h / 2), text, font=f, fill=OUT, anchor='mm')
    # tail
    tx = w * 0.28 if tail == 'left' else w * 0.72
    d.polygon([(tx - 24, h - 2), (tx + 30, h - 2), (tx + (26 if tail == 'left' else -26), h + 74)], fill=OUT)
    d.polygon([(tx - 14, h - 10), (tx + 18, h - 10), (tx + (18 if tail == 'left' else -18), h + 58)],
              fill=(252, 250, 246))
    img.alpha_composite(b, (int(x - b.width / 2), int(y - b.height)))
    return img


def callout(img, text, x0, y0, x1, y1, scale=1.0):
    f = sans(max(6, int(46 * scale)), 700, 88)
    tw = f.getlength(text)
    pad = int(24 * scale)
    w, h = int(tw + pad * 2), int(80 * scale)
    bx, by = x1, y1
    c = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    d = ImageDraw.Draw(c)
    d.ellipse([x0 - 12, y0 - 12, x0 + 12, y0 + 12], outline=(252, 250, 246) + (255,), width=6)
    d.line([(x0, y0), (bx, by)], fill=(252, 250, 246, 255), width=6)
    d.rounded_rectangle([bx - (0 if bx > x0 else w), by - h / 2 - 4,
                         bx + (w if bx > x0 else 0), by + h / 2 + 4], radius=10, fill=OUT + (255,))
    d.text((bx + (w / 2 if bx > x0 else -w / 2), by), text, font=f, fill=(252, 250, 246), anchor='mm')
    img.alpha_composite(c)
    return img


def subtitle(img, text, alpha=1.0):
    """burned-in captions, sized for phone viewing"""
    if not text:
        return img
    f = sans(46, 700, 88)
    maxw = CW * 0.82
    words = text.split()
    lines, cur = [], ''
    for w in words:
        trial = (cur + ' ' + w).strip()
        if f.getlength(trial) <= maxw:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    lines = lines[-2:]
    lh = 66
    y0 = CH * 0.855 - len(lines) * lh
    for i, ln in enumerate(lines):
        tw = f.getlength(ln)
        x = CW / 2 - tw / 2
        yy = y0 + i * lh
        d = ImageDraw.Draw(img)
        # a soft slug so it reads over any background
        d.rounded_rectangle([x - 18, yy - 8, x + tw + 18, yy + 56],
                            radius=10, fill=(0, 0, 0, int(150 * alpha)))
        d.text((CW / 2, yy), ln, font=f, fill=(250, 248, 244), anchor='ms')
    return img
