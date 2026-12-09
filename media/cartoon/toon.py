#!/usr/bin/env python3
"""
TAKE 47 — character rig for a 2D cartoon.

Bold outlines, flat fills, big expressive eyes. Everything is drawn from
primitives (capsules, ellipses, rounded polygons) so a pose is just numbers:
head tilt, brows, eye state, mouth shape, arm angles. That makes real
animation possible without any drawing software.

Coordinate space: body units, origin at the feet, character ~760 units tall.
"""
import math
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SS = 1.5
FPS = 24
W, H = 1080, 1920
CW, CH = int(W * SS), int(H * SS)

# ---------------------------------------------------------------- palette
OUT      = (21, 23, 26)       # every outline
SKIN     = (128, 76, 47)
SKIN_S   = (102, 57, 34)
SHIRT    = (223, 141, 45)
SHIRT_S  = (184, 111, 31)
CAP      = (201, 78, 45)
CAP_S    = (168, 60, 33)
PANTS    = (56, 76, 98)
SHOE     = (38, 45, 53)
WHITE    = (251, 249, 245)
MOUTH_IN = (58, 26, 24)
TONGUE   = (198, 104, 96)
TEETH    = (252, 250, 246)

# room / night
ROOM     = (24, 42, 40)
ROOM_L   = (33, 55, 51)
ROOM_HI  = (45, 71, 65)
LAMP     = (255, 214, 140)
DARK     = (11, 18, 18)

FONTS = '/tmp/ad/fonts'
SANS = f'{FONTS}/InstrumentSans-var-sub.ttf'

_fc = {}
def sans(size, wght=700, wdth=84):
    k = (size, wght, wdth)
    if k not in _fc:
        f = ImageFont.truetype(SANS, size)
        try:
            f.set_variation_by_axes([wdth, wght])
        except Exception:
            pass
        _fc[k] = f
    return _fc[k]


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))

def lerp(a, b, t):
    return a + (b - a) * t

def ease_io(t):
    t = clamp(t)
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2

def ease_out(t):
    return 1 - (1 - clamp(t)) ** 3

def ease_back(t, s=1.6):
    t = clamp(t)
    return 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2

def seg(t, a, b):
    return 0.0 if b <= a else clamp((t - a) / (b - a))


# ---------------------------------------------------------------- primitives
def capsule(d, p0, p1, r, fill, ow=5, ol=OUT):
    """a thick round-capped line with a crisp outline"""
    x0, y0 = p0
    x1, y1 = p1
    R = r + ow
    d.line([(x0, y0), (x1, y1)], fill=ol, width=max(1, int(2 * R)))
    d.ellipse([x0 - R, y0 - R, x0 + R, y0 + R], fill=ol)
    d.ellipse([x1 - R, y1 - R, x1 + R, y1 + R], fill=ol)
    d.line([(x0, y0), (x1, y1)], fill=fill, width=max(1, int(2 * r)))
    d.ellipse([x0 - r, y0 - r, x0 + r, y0 + r], fill=fill)
    d.ellipse([x1 - r, y1 - r, x1 + r, y1 + r], fill=fill)


def blob(d, cx, cy, rx, ry, fill, ow=5, ol=OUT):
    d.ellipse([cx - rx - ow, cy - ry - ow, cx + rx + ow, cy + ry + ow], fill=ol)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=fill)


def poly(d, pts, fill, ow=5, ol=OUT):
    d.polygon(pts, fill=ol, outline=ol)
    d.polygon(pts, fill=fill)


def rrect(d, x0, y0, x1, y1, r, fill, ow=5, ol=OUT):
    d.rounded_rectangle([x0 - ow, y0 - ow, x1 + ow, y1 + ow], radius=r + ow, fill=ol)
    d.rounded_rectangle([x0, y0, x1, y1], radius=r, fill=fill)


def stroke(d, pts, width, color, joint=True):
    d.line(pts, fill=color, width=int(width), joint='curve' if joint else None)
    r = width / 2
    for p in pts:
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=color)


# ---------------------------------------------------------------- the face
def draw_eyes(d, ex, ey, spread, size, state, look=(0, 0), ss=1.0):
    """state: open | wide | half | shut | dead | side | squint"""
    rx, ry = size * ss, size * ss * 1.12
    for side in (-1, 1):
        cx = ex + side * spread
        cy = ey
        if state == 'shut':
            # happy closed: an arc that curves up
            d.arc([cx - rx, cy - ry * 0.9, cx + rx, cy + ry * 0.9],
                  start=200, end=340, fill=OUT, width=max(3, int(rx * 0.30)))
            continue
        if state == 'squint':
            d.arc([cx - rx, cy - ry * 0.7, cx + rx, cy + ry * 1.1],
                  start=190, end=350, fill=OUT, width=max(3, int(rx * 0.34)))
            continue
        if state == 'dead':
            # a half-lidded stare: white sliver, pupil resting on the lid line
            d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=WHITE, outline=OUT,
                      width=max(3, int(rx * 0.16)))
            d.rectangle([cx - rx, cy - ry, cx + rx, cy - ry * 0.10], fill=OUT)
            d.ellipse([cx - rx * 0.36 + look[0], cy - ry * 0.15, cx + rx * 0.36 + look[0],
                       cy + ry * 0.55], fill=OUT)
            continue
        # open family
        k = 1.0
        if state == 'wide':
            k = 1.22
        d.ellipse([cx - rx * k, cy - ry * k, cx + rx * k, cy + ry * k],
                  fill=WHITE, outline=OUT, width=max(3, int(rx * 0.17)))
        pr = rx * (0.40 if state == 'wide' else 0.52)
        px = cx + look[0] * rx * 0.45
        py = cy + look[1] * ry * 0.40
        d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=OUT)
        # catchlight
        hr = pr * 0.42
        d.ellipse([px - pr * 0.62 - hr, py - pr * 0.72 - hr,
                   px - pr * 0.62 + hr, py - pr * 0.72 + hr], fill=WHITE)
        if state == 'half':
            # a heavy lid across the top third
            d.rectangle([cx - rx * k - 1, cy - ry * k - 1, cx + rx * k + 1, cy - ry * 0.22],
                        fill=OUT)


def draw_brows(d, ex, ey, spread, size, brow, weight=1.0):
    """brow: -1 furious, 0 calm, +1 alarmed"""
    for side in (-1, 1):
        cx = ex + side * spread
        cy = ey - size * 1.22
        tilt = -brow * side * size * 0.42
        inner_x = cx - side * size * 0.62
        outer_x = cx + side * size * 0.58
        inner_y = cy + tilt * 0.7
        outer_y = cy - tilt * 0.30 - (abs(brow) * size * 0.10)
        # brows sit a little higher when raised
        drop = -brow * size * 0.16
        d.line([(inner_x, inner_y + drop), (outer_x, outer_y + drop)],
               fill=OUT, width=int(size * 0.36 * weight), joint='curve')
        for p in ((inner_x, inner_y + drop), (outer_x, outer_y + drop)):
            r = size * 0.18 * weight
            d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=OUT)


def draw_mouth(d, mx, my, mw, shape, open_amt=0.0):
    """shape: smile | flat | grin | open | o | wobble | yell | smirk"""
    if shape == 'smile':
        d.arc([mx - mw, my - mw * 0.85, mx + mw, my + mw * 0.85],
              start=20, end=160, fill=OUT, width=max(3, int(mw * 0.14)))
    elif shape == 'smirk':
        d.arc([mx - mw * 0.7, my - mw * 0.7, mx + mw * 1.1, my + mw * 0.9],
              start=30, end=120, fill=OUT, width=max(3, int(mw * 0.15)))
    elif shape == 'flat':
        d.line([(mx - mw * 0.72, my), (mx + mw * 0.72, my)], fill=OUT,
               width=max(3, int(mw * 0.13)))
    elif shape == 'wobble':
        pts = []
        for i in range(28):
            u = i / 27
            pts.append((mx - mw * 0.8 + u * mw * 1.6,
                        my + math.sin(u * math.pi * 3.4) * mw * 0.13))
        stroke(d, pts, max(3, mw * 0.13), OUT)
    elif shape == 'o':
        r = mw * 0.30
        bl = int(3)
        d.ellipse([mx - r, my - r * 1.15, mx + r, my + r * 1.15], fill=MOUTH_IN,
                  outline=OUT, width=bl)
    else:
        # filled shapes: open, grin, yell
        h = mw * (0.55 + open_amt * 0.75)
        w = mw * (0.85 if shape != 'yell' else 1.05)
        d.ellipse([mx - w, my - h * 0.55, mx + w, my + h * 0.85], fill=MOUTH_IN,
                  outline=OUT, width=5)
        if shape in ('grin', 'yell'):
            # teeth along the top
            d.chord([mx - w, my - h * 0.55, mx + w, my + h * 0.10], start=0, end=180,
                    fill=TEETH)
        if open_amt > 0.35:
            # tongue
            d.ellipse([mx - w * 0.45, my + h * 0.34, mx + w * 0.45, my + h * 0.86],
                      fill=TONGUE)


# ---------------------------------------------------------------- the body
def draw_xandy(pose):
    """returns an RGBA canvas with the character's feet at the bottom centre"""
    p = {
        'tilt': 0.0, 'brow': 0.0, 'eyes': 'open', 'look': (0, 0),
        'mouth': 'smile', 'open_amt': 0.0,
        'arm_l': (16, 6), 'arm_r': (16, 6),
        'lean': 0.0, 'squash': (1.0, 1.0),
        'head_dx': 0.0, 'head_dy': 0.0, 'sit': 0.0,
        'shirt': SHIRT, 'cap': CAP, 'hands': None, 'no_cap': False,
    }
    p.update(pose)

    SIZE = 900
    img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    cx = SIZE / 2
    feet_y = SIZE - 60
    # body metrics in units
    hip_y = feet_y - 210
    sh_y = feet_y - 486
    neck_y = feet_y - 500
    head_r = 124
    head_cy = neck_y - head_r - 8

    sit = p['sit']
    if sit > 0:
        hip_y = lerp(hip_y, feet_y - 120, sit)
        sh_y = lerp(sh_y, feet_y - 300, sit)
        neck_y = lerp(neck_y, feet_y - 345, sit)
        head_cy = neck_y - head_r - 8

    lean = p['lean']
    sx, sy = p['squash']

    def body_pt(x, y):
        """apply lean around the hips, then squash"""
        dx, dy = x - cx, y - hip_y
        a = math.radians(lean)
        rx = dx * math.cos(a) - dy * math.sin(a)
        ry = dx * math.sin(a) + dy * math.cos(a)
        return (cx + rx * sx, hip_y + ry * sy)

    # ---------------- legs
    hip_l = (cx - 44, hip_y)
    hip_r = (cx + 44, hip_y)
    if sit > 0:
        knee_l = (cx - 70, hip_y + 40 * (1 - sit) + 60 * sit)
        knee_r = (cx + 70, hip_y + 40 * (1 - sit) + 60 * sit)
        foot_l = (cx - 96, feet_y)
        foot_r = (cx + 96, feet_y)
    else:
        knee_l = (cx - 56, hip_y + 118)
        knee_r = (cx + 56, hip_y + 118)
        foot_l = (cx - 54, feet_y - 8)
        foot_r = (cx + 54, feet_y - 8)

    for hip, knee, foot in ((body_pt(*hip_l), body_pt(*knee_l), body_pt(*foot_l)),
                            (body_pt(*hip_r), body_pt(*knee_r), body_pt(*foot_r))):
        capsule(d, hip, knee, 26, PANTS, 5)
        capsule(d, knee, foot, 24, PANTS, 5)
        # shoe
        blob(d, foot[0], foot[1] + 6, 40, 21, SHOE, 5)

    # ---------------- torso
    ty0 = body_pt(cx, neck_y)[1]
    ty1 = body_pt(cx, hip_y)[1]
    torso = [
        body_pt(cx - 94, sh_y + 4), body_pt(cx + 94, sh_y + 4),
        body_pt(cx + 86, hip_y - 6), body_pt(cx - 86, hip_y - 6),
    ]
    d.polygon([(x + 6, y + 6) for x, y in torso], fill=OUT)
    d.polygon(torso, fill=p['shirt'])
    # shirt shading down the left
    d.polygon([body_pt(cx - 92, sh_y + 8), body_pt(cx - 34, sh_y + 8),
               body_pt(cx - 30, hip_y - 8), body_pt(cx - 84, hip_y - 8)], fill=SHIRT_S)

    # ---------------- arms
    shoulder_l = body_pt(cx - 78, sh_y + 26)
    shoulder_r = body_pt(cx + 78, sh_y + 26)
    for shoulder, (a1, a2), side in ((shoulder_l, p['arm_l'], -1),
                                     (shoulder_r, p['arm_r'], 1)):
        assert side in (-1, 1)
        A1 = math.radians(180 - a1 if side < 0 else a1)
        # angle measured from straight down, positive = outward
        ux = math.sin(math.radians(a1 * (1 if side > 0 else -1)))
        uy = math.cos(math.radians(a1 * (1 if side > 0 else -1)))
        elbow = (shoulder[0] + ux * 118, shoulder[1] + uy * 118)
        vx = math.sin(math.radians((a1 + a2) * (1 if side > 0 else -1)))
        vy = math.cos(math.radians((a1 + a2) * (1 if side > 0 else -1)))
        hand = (elbow[0] + vx * 106, elbow[1] + vy * 106)
        capsule(d, shoulder, elbow, 23, p['shirt'], 5)
        capsule(d, elbow, hand, 20, SKIN, 5)
        blob(d, hand[0], hand[1], 23, 23, SKIN, 5)

    # ---------------- neck (short, mostly hidden by the jaw and collar)
    nk = [(cx - 30, neck_y - 22), (cx + 30, neck_y - 22),
          (cx + 30, neck_y + 34), (cx - 30, neck_y + 34)]
    d.polygon([(x + 5, y + 5) for x, y in nk], fill=OUT)
    d.polygon(nk, fill=SKIN_S)
    d.polygon([(cx - 30, neck_y - 22), (cx - 8, neck_y - 22),
               (cx - 8, neck_y + 34), (cx - 30, neck_y + 34)], fill=SKIN)

    # ---------------- head (drawn on its own layer so it can tilt)
    HL = 420
    head = Image.new('RGBA', (HL, HL), (0, 0, 0, 0))
    hd = ImageDraw.Draw(head)
    hc = HL / 2
    R = head_r

    # ears — tucked against the head, level with the jaw
    blob(hd, hc - R * 0.97, hc + R * 0.04, 21, 29, SKIN, 5)
    blob(hd, hc + R * 0.97, hc + R * 0.04, 21, 29, SKIN, 5)

    # head shape: slightly wider at the jaw
    hd.ellipse([hc - R - 5, hc - R * 1.06 - 5, hc + R + 5, hc + R * 1.10 + 5], fill=OUT)
    hd.ellipse([hc - R, hc - R * 1.06, hc + R, hc + R * 1.10], fill=SKIN)
    # a soft crescent of shade down the left cheek, inside the outline
    sh = Image.new('RGBA', (HL, HL), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.ellipse([hc - R * 0.99, hc - R * 1.03, hc + R * 0.99, hc + R * 1.06], fill=SKIN_S + (255,))
    sd.ellipse([hc - R * 0.72, hc - R * 1.02, hc + R * 1.30, hc + R * 1.06], fill=(0, 0, 0, 0))
    head.alpha_composite(sh)
    hd = ImageDraw.Draw(head)
    hd.ellipse([hc - R, hc - R * 1.04, hc + R, hc + R * 1.08], fill=None, outline=OUT, width=6)

    # face
    ex, ey = hc, hc + R * 0.02
    draw_brows(hd, ex, ey, R * 0.44, R * 0.40, p['brow'])
    draw_eyes(hd, ex, ey, R * 0.44, R * 0.29, p['eyes'], p['look'])
    draw_mouth(hd, ex, hc + R * 0.50, R * 0.34, p['mouth'], p['open_amt'])

    # the cap: crown + brim, always slightly to his right
    cap_col = p['cap']
    brim_dir = 1
    CAP_BOT = hc - R * 0.52
    cap = Image.new('RGBA', (HL, HL), (0, 0, 0, 0))
    cd = ImageDraw.Draw(cap)
    # dome: wider than the skull so it sits over it, with a real crown
    dw = R * 1.13
    cd.ellipse([hc - dw - 6, hc - R * 1.30 - 6, hc + dw + 6, CAP_BOT + 30],
               fill=OUT)
    cd.ellipse([hc - dw, hc - R * 1.24, hc + dw, CAP_BOT + 24], fill=cap_col)
    # cut the dome flat at the bottom edge
    cd.rectangle([hc - dw - 8, CAP_BOT + 4, hc + dw + 8, CAP_BOT + 40], fill=(0, 0, 0, 0))
    cd.rectangle([hc - dw - 8, CAP_BOT + 4, hc + dw + 8, CAP_BOT + 40], fill=OUT)
    cd.rectangle([hc - dw + 2, CAP_BOT + 2, hc + dw - 2, CAP_BOT + 34], fill=cap_col)
    # brim: a short, thick tongue, angled down to his right
    brim = [(hc - R * 0.16, CAP_BOT - R * 0.02), (hc + R * 1.40, CAP_BOT + R * 0.10),
            (hc + R * 1.34, CAP_BOT + R * 0.34), (hc - R * 0.16, CAP_BOT + R * 0.26)]
    cd.polygon([(x + 5, y + 5) for x, y in brim], fill=OUT)
    cd.polygon(brim, fill=cap_col)
    # shade under the brim
    cd.polygon([(hc - R * 0.16, CAP_BOT + R * 0.22), (hc + R * 1.34, CAP_BOT + R * 0.30),
                (hc + R * 1.32, CAP_BOT + R * 0.36), (hc - R * 0.16, CAP_BOT + R * 0.28)],
               fill=(0, 0, 0, 60))
    # crown seam + button
    cd.line([(hc, hc - R * 1.22), (hc, CAP_BOT)], fill=(0, 0, 0, 45), width=4)
    cd.ellipse([hc - 14, hc - R * 1.26 - 14, hc + 14, hc - R * 1.26 + 14], fill=OUT)
    cd.ellipse([hc - 10, hc - R * 1.26 - 10, hc + 10, hc - R * 1.26 + 10], fill=cap_col)

    if p['no_cap']:
        # a faint hairline where the cap sits, so a bare head still reads
        pass
    else:
        head.alpha_composite(cap)

    head = head.rotate(-p['tilt'], resample=Image.BICUBIC, center=(hc, hc))
    img.alpha_composite(head, (int(cx - hc + p['head_dx']), int(head_cy - hc + p['head_dy'])))

    return img


# a cheap cache: holds repeat exact poses a lot
@lru_cache(maxsize=900)
def _cached(key):
    return draw_xandy(eval(key)) if False else None


def char_layer(pose, size=None):
    """draw at supersample, return a downscaled RGBA sprite"""
    im = draw_xandy(pose)
    if size:
        im = im.resize(size, Image.LANCZOS)
    return im


def place(base, sprite, x, y, scale=1.0, flip=False):
    """paste a sprite by its feet at (x, y) in base pixels"""
    s = sprite
    if scale != 1.0:
        s = s.resize((int(s.width * scale), int(s.height * scale)), Image.LANCZOS)
    if flip:
        s = s.transpose(Image.FLIP_LEFT_RIGHT)
    base.alpha_composite(s, (int(x - s.width / 2), int(y - s.height + 60 * scale)))
    return base
