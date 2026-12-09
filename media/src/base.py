#!/usr/bin/env python3
"""
OFFICIAL XANDY — vertical site ad (1080x1920, 30fps, 20s)

Everything is drawn from the site's own assets: the cover artworks, the
portrait, the palette and the two typefaces. No stock, no screen recording.
"""
import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops, ImageEnhance

W, H, FPS = 1080, 1920, 30
DUR = 20.0
N = int(DUR * FPS)

ROOT = '/home/user/officialxandy.github.io'
ASSETS = f'{ROOT}/assets'
FONTS = '/tmp/ad/fonts'

# palette, straight from the site
INK        = (27, 30, 29)
INK_SOFT   = (86, 82, 78)
GREY       = (138, 133, 127)
PAPER      = (246, 244, 240)
ROOM       = (234, 230, 238)
GREEN      = (79, 107, 88)
GREEN_DEEP = (53, 76, 61)
CLAY       = (164, 85, 47)
IVORY      = (252, 251, 248)

SANS = f'{FONTS}/InstrumentSans-var-sub.ttf'
SERIF = f'{FONTS}/InstrumentSerif-Regular.ttf'
SERIF_I = f'{FONTS}/InstrumentSerif-Italic.ttf'

# ---------------------------------------------------------------- safe area
# TikTok / Reels / Shorts cover the lower band with the caption UI and the
# right edge with action buttons. Keep type inside this band.
SAFE_TOP = 210
SAFE_BOT = 1560
SAFE_L, SAFE_R = 96, W - 132


# ---------------------------------------------------------------- easing
def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))

def ease_io(t):
    t = clamp(t)
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2

def ease_out(t):
    t = clamp(t)
    return 1 - (1 - t) ** 3

def ease_out5(t):
    t = clamp(t)
    return 1 - (1 - t) ** 5

def ease_back(t, s=1.2):
    t = clamp(t)
    return 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2

def seg(t, a, b):
    return 0.0 if b <= a else clamp((t - a) / (b - a))


# ---------------------------------------------------------------- type
_font_cache = {}

def sans(size, wght=400, wdth=100):
    k = ('s', size, wght, wdth)
    if k not in _font_cache:
        f = ImageFont.truetype(SANS, size)
        try:
            f.set_variation_by_axes([wdth, wght])
        except Exception:
            pass
        _font_cache[k] = f
    return _font_cache[k]

def serif(size, italic=True):
    k = ('f', size, italic)
    if k not in _font_cache:
        _font_cache[k] = ImageFont.truetype(SERIF_I if italic else SERIF, size)
    return _font_cache[k]


def text_w(draw, s, font, tracking=0):
    if not s:
        return 0
    if tracking == 0:
        return draw.textlength(s, font=font)
    t = 0.0
    for i, ch in enumerate(s):
        t += draw.textlength(ch, font=font)
        if i < len(s) - 1:
            t += tracking
    return t


def tracked(draw, xy, s, font, fill, tracking=0, anchor='ls'):
    if tracking == 0:
        draw.text(xy, s, font=font, fill=fill, anchor=anchor)
        return
    total = text_w(draw, s, font, tracking)
    x, y = xy
    if anchor[0] == 'm':
        x -= total / 2
    elif anchor[0] == 'r':
        x -= total
    for ch in s:
        draw.text((x, y), ch, font=font, fill=fill, anchor='l' + anchor[1])
        x += draw.textlength(ch, font=font) + tracking


def label(draw, xy, s, fill, size=25, tracking=7, weight=600, anchor='ls'):
    tracked(draw, xy, s.upper(), sans(size, weight, 78), fill, tracking, anchor)


def fit(draw, s, size, maxw, wght=600, wdth=80, serif_=False, italic=True, tracking=-1):
    """largest font at or below `size` that fits maxw"""
    f = serif(size, italic) if serif_ else sans(size, wght, wdth)
    w = text_w(draw, s, f, tracking)
    if w <= maxw:
        return f, w
    k = maxw / w
    size2 = max(12, int(size * k))
    f = serif(size2, italic) if serif_ else sans(size2, wght, wdth)
    return f, text_w(draw, s, f, tracking)


# ---------------------------------------------------------------- image
def cover(im, w, h):
    w, h = max(1, int(w)), max(1, int(h))
    sw, sh = im.size
    s = max(w / sw, h / sh)
    nw, nh = max(1, int(sw * s + 0.5)), max(1, int(sh * s + 0.5))
    im = im.resize((nw, nh), Image.LANCZOS)
    return im.crop(((nw - w) // 2, (nh - h) // 2, (nw - w) // 2 + w, (nh - h) // 2 + h))


def load(name, w=None, h=None):
    im = Image.open(f'{ASSETS}/{name}').convert('RGB')
    return cover(im, w, h) if (w and h) else im


def rounded_mask(w, h, r):
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], radius=max(1, int(r)), fill=255)
    return m


def paste_rounded(base, im, xy, r):
    base.paste(im, (int(xy[0]), int(xy[1])), rounded_mask(im.width, im.height, r))


def matted(img, card, x, y, pad=13, blur=24, shadow=115):
    """draw a print: soft shadow, ivory mat, hairline, then the artwork"""
    w, h = card.width, card.height
    sw, sh = w + pad * 2 + 70, h + pad * 2 + 84
    s = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(s).rounded_rectangle(
        [35, 30, w + pad * 2 + 35, h + pad * 2 + 54], radius=8, fill=shadow)
    s = s.filter(ImageFilter.GaussianBlur(blur))
    img.paste((112, 106, 114), (int(x - pad - 35), int(y - pad - 30)), s)

    m = Image.new('RGB', (w + pad * 2, h + pad * 2), IVORY)
    ImageDraw.Draw(m).rectangle([0, 0, m.width - 1, m.height - 1], outline=(206, 200, 206), width=1)
    paste_rounded(m, card, (pad, pad), 2)
    img.paste(m, (int(x - pad), int(y - pad)))


def vgrad(w, h, top, bottom):
    g = Image.new('RGB', (1, 64))
    px = g.load()
    for y in range(64):
        t = y / 63
        px[0, y] = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
    return g.resize((w, h), Image.BICUBIC)


_RAD = {}
def _radial(w, h, power=1.9):
    k = (w, h, power)
    if k in _RAD:
        return _RAD[k]
    n = 128
    sm = Image.new('L', (n, n))
    px = sm.load()
    c = (n - 1) / 2
    for y in range(n):
        dy = (y - c) / c
        for x in range(n):
            dx = (x - c) / c
            px[x, y] = int(255 * (max(0.0, 1.0 - math.hypot(dx, dy)) ** power))
    sm = sm.resize((max(1, int(w)), max(1, int(h))), Image.BICUBIC)
    _RAD[k] = sm
    return sm


def glow(img, cx, cy, rx, ry, color, amount=0.5):
    """light pooled at a point — a real falloff, never a hard ellipse"""
    rx, ry = int(rx), int(ry)
    mask = _radial(rx, ry)
    layer = Image.new('L', (W, H), 0)
    layer.paste(mask, (int(cx - rx / 2), int(cy - ry / 2)))
    if amount != 1.0:
        layer = layer.point(lambda p: int(p * amount))
    return Image.composite(Image.new('RGB', (W, H), color), img, layer)


def vignette(strength=0.55):
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    p = -int(W * 0.30)
    d.ellipse([p, p, W - p, H - p], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(150))
    m = m.point(lambda v: int((255 - v) * strength))
    return Image.new('RGB', (W, H), (0, 0, 0)), m

VIG_V, VIG_M = vignette()
_dither = None
def _dither_layer():
    global _dither
    if _dither is None:
        _dither = Image.effect_noise((W, H), 22).convert('L').convert('RGB')
    return _dither

def finish(img, seed=0, vig=1.0):
    if vig > 0:
        img = Image.composite(VIG_V, img, VIG_M.point(lambda p: int(p * vig)))
    # a whisper of grain keeps gradients from banding on phone screens
    g = Image.effect_noise((W // 2, H // 2), 18).resize((W, H), Image.BILINEAR).convert('RGB')
    return Image.blend(img, ImageChops.overlay(img, g), 0.22)
