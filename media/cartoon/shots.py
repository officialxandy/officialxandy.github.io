#!/usr/bin/env python3
"""TAKE 47 — the shots. each returns a composited RGB frame at local time t"""
import math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
from toon import *
from world import *
import numpy as np

# ---------------------------------------------------------------- cached art
_cache = {}
def cached(key, fn):
    if key not in _cache:
        _cache[key] = fn()
    return _cache[key]


def cam(base, sprite, cx, cy, scale=1.0, flip=False):
    """place the character with his feet at (cx, cy)"""
    place(base, sprite, cx, cy, scale, flip)
    return base


# ================================================================ CH 1 · THE EXPERT
def ch_open(t):
    """midnight, a phone, and forty-seven minutes of advice"""
    img = room_base().convert('RGBA')
    # the only light is the phone
    room = lamp_light(img.convert('RGB'), CW * 0.62, CH * 0.52, CW * 0.85, 1.0, (150, 196, 255))
    room = darkness(room, 0.42)
    img = room.convert('RGBA')
    d = ImageDraw.Draw(img)

    # the video playing on his phone, floating in the middle of frame
    vs = Image.new('RGB', (520, 720), (30, 26, 26))
    vd = ImageDraw.Draw(vs)
    # a badly-lit man: silhouette + one blown-out ring light
    vd.ellipse([160, 120, 360, 320], fill=(210, 170, 140))
    vd.ellipse([250, 210, 280, 240], fill=(40, 30, 28))
    vd.ellipse([300, 210, 330, 240], fill=(40, 30, 28))
    vd.ellipse([240, 260, 350, 300], fill=(140, 60, 50))
    vd.polygon([(120, 720), (400, 720), (330, 330), (190, 330)], fill=(60, 44, 60))
    vd.ellipse([-90, 60, 170, 460], outline=(255, 250, 235), width=14)
    vd.ellipse([-70, 80, 150, 440], outline=(255, 250, 235), width=5)

    p = seg(t, 0.4, 1.4)
    if p > 0:
        s = ease_out(p)
        w = int(520 * (0.86 + 0.14 * s))
        h = int(720 * (0.86 + 0.14 * s))
        v = vs.resize((w, h), Image.LANCZOS)
        # the phone housing
        hw, hh = w + 40, h + 40
        ph = Image.new('RGBA', (hw + 30, hh + 30), (0, 0, 0, 0))
        pd = ImageDraw.Draw(ph)
        pd.rounded_rectangle([15, 15, 15 + hw, 15 + hh], radius=34, fill=OUT + (255,))
        pd.rounded_rectangle([26, 26, 4 + hw, 4 + hh], radius=26, fill=(240, 238, 232, 255))
        ph.paste(v, (35, 35))
        ph.alpha_composite(ph)
        gl = Image.new('RGBA', (hw + 30, hh + 30), (0, 0, 0, 0))
        img.alpha_composite(ph, (int(CW * 0.56 - ph.width / 2), int(CH * 0.40 - ph.height / 2)))

    # the caption inside the video, in the video's own frame
    if t > 1.5:
        cp = ease_back(seg(t, 1.5, 1.9))
        if cp > 0:
            cx = CW * 0.56
            cy = CH * 0.40 + 720 * 0.5 - 120
            f = sans(max(6, int(84 * cp)), 800, 84)
            tw = f.getlength('CONSISTENCY!!')
            dd = ImageDraw.Draw(img)
            dd.rounded_rectangle([cx - tw / 2 - 24, cy - 62, cx + tw / 2 + 24, cy + 46],
                                 radius=14, fill=(206, 58, 46, 255))
            dd.text((cx, cy - 8), 'CONSISTENCY!!', font=f, fill=(255, 252, 246), anchor='ms')

    # Xandy, seated on the floor, watching
    sp = cached('x_seat', lambda: char_layer({'sit': 1.0, 'eyes': 'half', 'brow': -0.15,
                                              'mouth': 'flat', 'arm_l': (34, 16),
                                              'arm_r': (30, 12)}))
    if t > 0.9:
        p2 = ease_out(seg(t, 0.9, 1.6))
        cam(img, sp, CW * 0.26, CH * 0.86 + (1 - p2) * 90, 1.0)

    # his eye twitch
    if 2.4 < t < 5.0:
        phase = (t - 2.4) % 1.5
        if phase < 0.10:
            sp2 = cached('x_seat_twitch', lambda: char_layer({'sit': 1.0, 'eyes': 'squint',
                                                              'brow': -0.55, 'mouth': 'flat',
                                                              'arm_l': (34, 16), 'arm_r': (30, 12)}))
            cam(img, sp2, CW * 0.26, CH * 0.86, 1.0)

    # he looks at us — dead eyes — near the end
    if t > 5.6:
        sp3 = cached('x_seat_dead', lambda: char_layer({'sit': 1.0, 'eyes': 'dead', 'brow': -0.2,
                                                        'mouth': 'flat', 'tilt': -4,
                                                        'arm_l': (34, 16), 'arm_r': (30, 12)}))
        cam(img, sp3, CW * 0.26, CH * 0.86, 1.0)

    img = grain_soft(img.convert('RGB')).convert('RGBA')
    return img


# ================================================================ CH 2 · THE PLAN
def ch_plan(t):
    img = room_base().convert('RGBA')
    room = lamp_light(img.convert('RGB'), CW * 0.5, CH * 0.42, CW * 0.9, 1.0, LAMP)
    img = room.convert('RGBA')

    # he presents the phone like a trophy
    p = ease_out(seg(t, 0.0, 0.5))
    sp = cached('x_present', lambda: char_layer({'eyes': 'wide', 'brow': 0.85, 'mouth': 'grin',
                                                 'open_amt': 0.5, 'arm_l': (150, 26),
                                                 'arm_r': (28, 10), 'tilt': 5}))
    cam(img, sp, CW * 0.5, CH * 0.95 + (1 - p) * 40, 1.26)

    # 3% battery
    if t > 0.6:
        draw_phone(img, CW * 0.5 + 210, CH * 0.60, w=170, angle=14, screen='battery')
        if t > 1.5:
            callout(img, '3%', CW * 0.5 + 210 + 88, CH * 0.60 - 120,
                    CW * 0.5 + 300, CH * 0.52, 0.8)

    # the phone dies: screen goes dark, the room loses its light
    if t > 2.6:
        k = ease_io(seg(t, 2.6, 3.3))
        img = Image.blend(img.convert('RGB'), darkness(img.convert('RGB'), 0.72), k).convert('RGBA')
        sp2 = cached('x_dead_phone', lambda: char_layer({'eyes': 'wide', 'brow': 1.0, 'mouth': 'o',
                                                         'open_amt': 0.3, 'arm_l': (150, 26),
                                                         'arm_r': (28, 10), 'tilt': 5}))
        cam(img, sp2, CW * 0.5, CH * 0.95, 1.26)

    # "...the idea does not need a battery."  — a beat of him thinking
    if t > 4.6:
        sp3 = cached('x_think', lambda: char_layer({'eyes': 'half', 'brow': -0.1, 'mouth': 'flat',
                                                    'look': (0.5, -0.3), 'arm_l': (44, 30),
                                                    'arm_r': (30, 10), 'tilt': -4}))
        cam(img, sp3, CW * 0.5, CH * 0.95, 1.26)

    # title card slams in
    if t > 8.4:
        k = ease_back(seg(t, 8.4, 8.9))
        lay = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rectangle([0, CH * 0.38, CW, CH * 0.63], fill=(14, 22, 22, 255))
        f1 = sans(max(6, int(200 * k)), 800, 80)
        f2 = sans(max(6, int(40 * k)), 600, 88)
        d.text((CW / 2, CH * 0.47), 'TAKE 47', font=f1, fill=(246, 242, 232), anchor='mm')
        d.text((CW / 2, CH * 0.565), 'in which nothing goes according to plan',
               font=f2, fill=(150, 176, 160), anchor='mm')
        img.alpha_composite(lay)

    return grain_soft(img.convert('RGB')).convert('RGBA')


# ================================================================ CH 3 · LIGHTING
def ch_light(t):
    img = room_base().convert('RGBA')
    base = img.convert('RGB')

    # the torch beam: a rotating cone of light on the wall/face
    swing = math.sin(t * 0.9) * 26 - 8 if t > 1.6 else 0
    beam_x = CW * 0.52 + math.sin(math.radians(swing)) * 520
    lit = torch_spot(base, beam_x, CH * 0.40, CW * 0.62, 1.0)
    lit = darkness(lit, 0.30)
    img = lit.convert('RGBA')

    # the pile of books and the torch on top
    wob = math.sin(t * 1.6) * 5
    draw_books(img, CW * 0.74, CH * 0.735, n=5, wobble=wob)
    torch_ang = swing * 0.5
    if t > 3.6:
        # it tips over
        k = ease_io(seg(t, 3.6, 4.2))
        torch_ang = lerp(swing * 0.5, 96, k)
    draw_torch(img, CW * 0.74, CH * 0.735 - 170, angle=torch_ang, on=(t < 4.0), size=1.15)

    # Xandy, glowing with confidence
    mood = 'noble'
    if t > 3.4:
        mood = 'blink'
    if t > 4.2:
        mood = 'dark'
    poses = {
        'noble': {'eyes': 'open', 'brow': 0.5, 'mouth': 'smile', 'arm_l': (22, 8), 'arm_r': (22, 8),
                  'tilt': 2},
        'blink': {'eyes': 'wide', 'brow': 0.9, 'mouth': 'o', 'open_amt': 0.2,
                  'arm_l': (30, 14), 'arm_r': (30, 14), 'tilt': -2},
        'dark': {'eyes': 'dead', 'brow': -0.3, 'mouth': 'flat', 'arm_l': (18, 4),
                 'arm_r': (18, 4), 'tilt': 0},
    }
    sp = cached('x_light_' + mood, lambda: char_layer(poses[mood], None))
    sc = 1.28
    cam(img, sp, CW * 0.42, CH * 0.94, sc)

    # when the torch falls, his face is only a silhouette with two floating eyes
    if t > 4.2:
        k = ease_io(seg(t, 4.2, 4.6))
        sil = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
        cam(sil, cached('x_silh', lambda: char_layer({'eyes': 'open', 'brow': 0.0, 'mouth': 'flat'},
                                                     None)), CW * 0.42, CH * 0.94, 1.28)
        # flatten the sprite to near-black but keep the eye whites
        arr = np.array(sil)
        lum = arr[:, :, :3].mean(axis=2)
        dark_mask = (lum < 240) & (arr[:, :, 3] > 8)
        arr[:, :, :3][dark_mask] = (14, 20, 20)
        sil = Image.fromarray(arr)
        img = Image.alpha_composite(img, Image.composite(sil, Image.new('RGBA', (CW, CH), (0, 0, 0, 0)),
                                                         sil.split()[3].point(lambda v: int(v * k))))

    # a small clatter
    if 4.0 < t < 4.5:
        d = ImageDraw.Draw(img)
        cx, cy = CW * 0.86, CH * 0.72
        for i, a in enumerate([-30, 10, 55, 100]):
            r1, r2 = 30 + i * 8, 62 + i * 8
            aa = math.radians(a)
            d.line([(cx + math.cos(aa) * r1, cy + math.sin(aa) * r1),
                    (cx + math.cos(aa) * r2, cy + math.sin(aa) * r2)],
                   fill=(248, 244, 232), width=7)

    return grain_soft(img.convert('RGB')).convert('RGBA')


# ================================================================ CH 4 · SOUND
def ch_sound(t):
    img = room_base().convert('RGBA')
    base = img.convert('RGB')
    lit = lamp_light(base, CW * 0.44, CH * 0.46, CW * 0.85, 1.0, LAMP)
    img = lit.convert('RGBA')

    # the shake: everything vibrates once the generator starts
    gen_on = t > 1.5
    amp = 0.0
    if gen_on:
        amp = min(1.0, (t - 1.5) / 0.5) * (10 if t < 6.0 else 7)

    # door on the left, wall on the right, a cup on a stool
    d = ImageDraw.Draw(img)
    d.rectangle([CW * 0.02, CH * 0.30, CW * 0.30, CH * 0.72], fill=(58, 46, 40))
    d.rectangle([CW * 0.02, CH * 0.30, CW * 0.30, CH * 0.72], outline=OUT, width=7)
    d.ellipse([CW * 0.26, CH * 0.47, CW * 0.285, CH * 0.52], fill=(206, 176, 96))
    d.rectangle([CW * 0.66, CH * 0.56, CW * 0.94, CH * 0.60], fill=(70, 56, 48))     # stool top
    d.rectangle([CW * 0.70, CH * 0.60, CW * 0.72, CH * 0.74], fill=(52, 42, 36))
    d.rectangle([CW * 0.88, CH * 0.60, CW * 0.90, CH * 0.74], fill=(52, 42, 36))

    # the cup slides and falls
    cup_x = CW * 0.80
    cup_y = CH * 0.555
    if gen_on:
        k = ease_io(seg(t, 3.2, 4.2))
        cup_x = lerp(CW * 0.80, CW * 0.99, k)
        cup_y = CH * 0.555 + k * k * 240
    dd = ImageDraw.Draw(img)
    dd.rounded_rectangle([cup_x - 34, cup_y, cup_x + 34, cup_y + 66], radius=8, fill=(226, 220, 208), outline=OUT, width=6)

    # him, crouched by the door with a finger up
    pose = {'eyes': 'wide', 'brow': 0.75, 'mouth': 'open', 'open_amt': 0.25,
            'arm_l': (26, 10), 'arm_r': (128, -42), 'tilt': -3}
    if t > 3.4:
        pose = {'eyes': 'dead', 'brow': -0.15, 'mouth': 'flat', 'arm_l': (20, 6),
                'arm_r': (120, -36), 'tilt': 2}
    if t > 6.2:
        # the defeated groove
        bob = math.sin(t * 7.2) * 8
        pose = {'eyes': 'shut', 'brow': 0.1, 'mouth': 'smile', 'arm_l': (28, 12),
                'arm_r': (116, -30), 'tilt': 4 + bob * 0.4}
    sp = cached('x_sound_' + str(hash(str(sorted(pose.items())))), lambda: char_layer(pose, None))
    cam(img, sp, CW * 0.46, CH * 0.93, 1.22)

    # sound waves from the wall
    if gen_on:
        d2 = ImageDraw.Draw(img)
        ph = (t * 3.0) % 1.0
        for i in range(3):
            rr = 60 + ((ph + i / 3) % 1.0) * 300
            alpha = int(150 * (1 - ((ph + i / 3) % 1.0)))
            d2.arc([CW * 0.42 - rr, CH * 0.30 - rr * 0.55, CW * 0.42 + rr, CH * 0.30 + rr * 0.55],
                   start=200, end=340, fill=(210, 226, 210), width=8)

    # the whole frame shakes
    if amp > 0.5:
        dx = int(math.sin(t * 41) * amp)
        dy = int(math.cos(t * 37) * amp * 0.6)
        shaken = Image.new('RGBA', (CW, CH), (0, 0, 0, 255))
        shaken.paste(img, (dx, dy))
        img = shaken

    # the cup hitting the floor
    if 4.2 < t < 4.7:
        d3 = ImageDraw.Draw(img)
        for a in (-70, -35, 0, 35, 70):
            aa = math.radians(a - 90)
            d3.line([(CW * 0.99 + math.cos(aa) * 30, CH * 0.72 + math.sin(aa) * 30),
                     (CW * 0.99 + math.cos(aa) * 70, CH * 0.72 + math.sin(aa) * 70)],
                    fill=(244, 240, 228), width=6)

    return grain_soft(img.convert('RGB')).convert('RGBA')


# ================================================================ CH 5 · TALENT
def ch_talent(t):
    img = room_base().convert('RGBA')
    base = img.convert('RGB')
    lit = lamp_light(base, CW * 0.5, CH * 0.40, CW * 0.78, 1.0, LAMP)
    img = lit.convert('RGBA')

    # the phone faces him, so we see its back, lens up
    draw_books(img, CW * 0.50, CH * 0.70, n=4)
    draw_phone_to_camera(img, CW * 0.50, CH * 0.52, w=210, rec=True)

    # does the cap exist this frame?
    bare = 5.0 <= t < 6.1          # it has fallen off
    backwards = t >= 6.1           # and comes back the wrong way round

    pose = {'eyes': 'open', 'brow': 0.3, 'mouth': 'smile', 'arm_l': (24, 10), 'arm_r': (24, 10)}
    if 1.4 < t < 2.0:      # the clap
        pose.update({'eyes': 'shut', 'brow': 0.5, 'mouth': 'grin', 'open_amt': 0.4,
                     'arm_l': (62, -30), 'arm_r': (62, -30)})
    elif 2.0 < t < 5.0:    # speaking, pleased with himself
        pose.update({'brow': 0.25, 'mouth': 'open', 'open_amt': 0.35})
    elif 5.0 < t < 6.1:    # the cap goes
        pose.update({'eyes': 'wide', 'brow': 0.95, 'mouth': 'o', 'open_amt': 0.2})
    elif t >= 6.1:
        pose.update({'eyes': 'dead', 'brow': -0.15, 'mouth': 'flat'})
    pose['no_cap'] = bare or backwards

    sp = cached('x_tal2_' + str(hash(str(sorted(pose.items())))), lambda: char_layer(pose, None))
    cam(img, sp, CW * 0.50, CH * 0.94, 1.30)

    # the cap: perched, then falling, then backwards
    if not backwards:
        if 5.0 <= t < 6.1:
            k = ease_io(seg(t, 5.0, 6.05))
            cap = cap_sprite(1.15)
            ang = -k * 210
            cx = CW * 0.50 + k * 150
            cy = CH * 0.255 + (k ** 2) * CH * 0.44
            cap = cap.rotate(ang, resample=Image.BICUBIC, expand=True)
            img.alpha_composite(cap, (int(cx - cap.width / 2), int(cy - cap.height / 2)))
            if t > 6.0:     # a little bounce puff where it lands
                d = ImageDraw.Draw(img)
                for a in (-60, -20, 20, 60):
                    aa = math.radians(a - 90)
                    d.line([(cx + math.cos(aa) * 34, cy + math.sin(aa) * 34),
                            (cx + math.cos(aa) * 66, cy + math.sin(aa) * 66)],
                           fill=(246, 242, 230), width=6)
        else:
            # sitting on his head — the rig already draws it
            pass
    else:
        # slapped on backwards: the brim points the other way
        cap = cap_sprite(1.24, backwards=True)
        img.alpha_composite(cap, (int(CW * 0.50 - cap.width / 2), int(CH * 0.245)))

    # the take counter stacking up behind him
    if t > 6.6:
        labels = ['20', '21', '27', '31', '38', '44', '46']
        for i, lab in enumerate(labels):
            appear = 6.6 + i * 0.26
            if t < appear:
                continue
            k = ease_back(seg(t, appear, appear + 0.22))
            x = CW * 0.08 + (i % 4) * CW * 0.23
            y = CH * 0.13 + (i // 4) * CH * 0.11
            lay = Image.new('RGBA', (170, 92), (0, 0, 0, 0))
            ld = ImageDraw.Draw(lay)
            ld.rounded_rectangle([0, 0, 168, 90], radius=12, fill=(18, 28, 28, 225))
            ld.rectangle([0, 0, 168, 90], outline=(120, 148, 130, 200), width=2)
            ld.text((84, 45), 'TAKE ' + lab, font=sans(max(6, int(32 * k)), 800, 86),
                    fill=(238, 234, 224), anchor='mm')
            img.alpha_composite(lay, (int(x), int(y)))

    return grain_soft(img.convert('RGB')).convert('RGBA')


# ================================================================ CH 6 · HONEST
def ch_honest(t):
    img = room_base().convert('RGBA')
    base = img.convert('RGB')
    # the light dims right down — this is the quiet scene
    lit = lamp_light(base, CW * 0.50, CH * 0.36, CW * 0.62, 1.0, (255, 206, 140))
    img = darkness(lit, 0.34).convert('RGBA')

    # he sits on the floor, cap over his eyes
    cover = t < 2.6
    pose = {'sit': 1.0, 'eyes': 'shut' if cover else 'open', 'brow': -0.35 if cover else 0.15,
            'mouth': 'flat' if cover else 'smile',
            'arm_l': (40, 34), 'arm_r': (40, 34), 'tilt': -8 if cover else 0}
    sp = cached('x_honest_' + str(cover), lambda: char_layer(pose, None))
    cam(img, sp, CW * 0.50, CH * 0.94, 1.22)

    # the cap over the eyes
    if cover:
        d = ImageDraw.Draw(img)
        cx, cy = CW * 0.50, CH * 0.545
        d.pieslice([cx - 128, cy - 30, cx + 128, cy + 120], start=180, end=360, fill=CAP)
        d.pieslice([cx - 132, cy - 34, cx + 132, cy + 124], start=180, end=360, outline=OUT, width=6)
        d.polygon([(cx - 10, cy + 20), (cx + 150, cy + 34), (cx + 146, cy + 58), (cx - 10, cy + 46)],
                  fill=CAP)

    # he lifts the cap
    if 2.4 < t < 3.0:
        k = ease_io(seg(t, 2.4, 3.0))
        d = ImageDraw.Draw(img)
        cx = CW * 0.50
        cy = CH * 0.545 - k * 150
        d.pieslice([cx - 128, cy - 30, cx + 128, cy + 120], start=180, end=360, fill=CAP)
        d.pieslice([cx - 132, cy - 34, cx + 132, cy + 124], start=180, end=360, outline=OUT, width=6)

    # the phone in his hands, turned over, showing the marker
    if t > 4.0:
        k = ease_out(seg(t, 4.0, 4.6))
        draw_phone(img, CW * 0.50 + 190, CH * 0.70, w=170, angle=lerp(0, -8, k), screen=None)
        # hand-written
        d = ImageDraw.Draw(img)
        d.text((CW * 0.50 + 190, CH * 0.70), 'TAKE 47', font=sans(max(6, int(34 * k)), 700, 88),
               fill=(40, 44, 44), anchor='mm')

    # a single warm glow behind him, like a thought landing
    if t > 3.0:
        k = ease_out(seg(t, 3.0, 3.8))
        img = img.convert('RGB')
        img = lamp_light(img, CW * 0.50, CH * 0.44, CW * 0.55 * k, 1.0, (255, 214, 150))
        img = img.convert('RGBA')

    return grain_soft(img.convert('RGB')).convert('RGBA')


# ================================================================ CH 7 · TAKE 47
def ch_final(t):
    img = room_base().convert('RGBA')
    base = img.convert('RGB')
    lit = lamp_light(base, CW * 0.5, CH * 0.42, CW * 0.8, 1.0, LAMP)
    img = lit.convert('RGBA')

    draw_books(img, CW * 0.50, CH * 0.70, n=5)
    draw_phone_to_camera(img, CW * 0.50, CH * 0.51, w=205, rec=True)

    # a run of obstacles, one after another, and he keeps going
    hop = 0.0
    if 1.2 < t < 1.5:
        hop = -26 * math.sin(seg(t, 1.2, 1.5) * math.pi)
    pose = {'eyes': 'open', 'brow': 0.35, 'mouth': 'open', 'open_amt': 0.35,
            'arm_l': (26, 10), 'arm_r': (26, 10), 'head_dy': hop}
    if 2.2 < t < 2.7:
        pose.update({'eyes': 'wide', 'brow': 0.95})            # lamp flicker
    if 2.8 < t < 3.4:
        pose.update({'eyes': 'dead', 'brow': -0.2, 'mouth': 'flat'})   # generator
    if 3.4 < t < 4.0:
        pose.update({'eyes': 'shut', 'brow': 0.2})             # cap slips
    sp = cached('x_final_' + str(hash(str(sorted(pose.items())))), lambda: char_layer(pose, None))
    cam(img, sp, CW * 0.50, CH * 0.94, 1.30)

    # the lamp flicker
    if 2.2 < t < 2.7:
        k = 0.5 + 0.5 * math.sin(t * 55)
        img = Image.blend(img.convert('RGB'), darkness(img.convert('RGB'), 0.5), k * 0.6).convert('RGBA')

    # the compound singing, drifting in
    if 3.0 < t < 6.0:
        d = ImageDraw.Draw(img)
        for i in range(3):
            ph = (t * 1.6 + i * 0.33) % 1.0
            rr = 40 + ph * 240
            d.arc([CW * 0.92 - rr, CH * 0.14 - rr * 0.6, CW * 0.92 + rr, CH * 0.14 + rr * 0.6],
                  start=140, end=250, fill=(190, 206, 190), width=7)

    # "BUT IT WAS POSTED." — a stamp
    if t > 6.4:
        k = ease_back(seg(t, 6.4, 6.85))
        lay = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        cx, cy = CW * 0.50, CH * 0.24
        sc = k
        d.rounded_rectangle([cx - 330 * sc, cy - 84 * sc, cx + 330 * sc, cy + 84 * sc],
                            radius=10, outline=(214, 68, 52, 255), width=int(9 * sc))
        d.text((cx, cy), 'POSTED', font=sans(max(6, int(120 * sc)), 800, 80), fill=(214, 68, 52), anchor='mm')
        img.alpha_composite(lay)

    return grain_soft(img.convert('RGB')).convert('RGBA')


# ================================================================ CH 8 · CODA
def ch_coda(t):
    # he is flat on the floor, phone on his chest, still playing
    img = room_base().convert('RGBA')
    base = img.convert('RGB')
    lit = lamp_light(base, CW * 0.50, CH * 0.66, CW * 0.52, 1.0, (150, 196, 255))
    img = darkness(lit, 0.48).convert('RGBA')

    # lying down: the rig's "sit" plus a 90-degree roll reads as flat on the floor
    sp = cached('x_sleep', lambda: char_layer({'sit': 1.0, 'eyes': 'shut', 'brow': 0.25,
                                               'mouth': 'smile', 'arm_l': (40, 36),
                                               'arm_r': (40, 36), 'tilt': 6}))
    sp = sp.rotate(-84, resample=Image.BICUBIC, expand=True)
    sc = 0.92
    sp = sp.resize((int(sp.width * sc), int(sp.height * sc)), Image.LANCZOS)
    img.alpha_composite(sp, (int(CW * 0.50 - sp.width / 2), int(CH * 0.79 - sp.height / 2)))

    # the phone resting on him, screen toward us, still looping
    draw_phone(img, CW * 0.50, CH * 0.70, w=138, angle=-6, screen='view')

    # one view
    if t > 0.9:
        k = ease_out(seg(t, 0.9, 1.4))
        d = ImageDraw.Draw(img)
        d.text((CW * 0.50, CH * 0.50), '1 view',
               font=sans(max(6, int(64 * k)), 800, 86), fill=(206, 220, 228), anchor='mm')

    # a Z, drifting up
    if t > 1.6:
        for i in range(2):
            ph = ((t - 1.6) * 0.5 + i * 0.5) % 1.0
            zx = CW * 0.70 + ph * CW * 0.16
            zy = CH * 0.52 - ph * CH * 0.16
            d = ImageDraw.Draw(img)
            f = sans(int(40 + ph * 40), 800, 86)
            d.text((zx, zy), 'Z', font=f, fill=(150, 172, 180, int(220 * (1 - ph))), anchor='mm')

    # the message from his mother
    if t > 3.2:
        k = ease_back(seg(t, 3.2, 3.62))
        bub = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
        bd = ImageDraw.Draw(bub)
        w, h = int(660 * k), int(196 * k)
        x0, y0 = CW * 0.5 - w / 2, CH * 0.20
        bd.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=26, fill=(252, 250, 246, 255),
                             outline=OUT + (255,), width=7)
        bd.polygon([(x0 + 120, y0 + h - 5), (x0 + 200, y0 + h - 5), (x0 + 150, y0 + h + 62)],
                   fill=OUT + (255,))
        bd.polygon([(x0 + 130, y0 + h - 2), (x0 + 190, y0 + h - 2), (x0 + 152, y0 + h + 50)],
                   fill=(252, 250, 246, 255))
        if k > 0.65:
            bd.text((x0 + w / 2, y0 + h * 0.30), 'MUM',
                    font=sans(32, 800, 80), fill=(158, 126, 104), anchor='mm')
            bd.text((x0 + w / 2, y0 + h * 0.63), 'What are you wearing?',
                    font=sans(max(6, int(54 * k)), 700, 86), fill=OUT, anchor='mm')
        img.alpha_composite(bub)

    return grain_soft(img.convert('RGB')).convert('RGBA')


def endcard(t):
    """the very last beat: title, then the follow line"""
    img = Image.new('RGBA', (CW, CH), DARK + (255,))
    d = ImageDraw.Draw(img)
    k = ease_out(seg(t, 0.0, 0.55))
    f1 = sans(max(8, int(168 * max(0.2, k))), 800, 78)
    d.text((CW / 2, CH * 0.43), 'TAKE 47', font=f1, fill=(246, 242, 232), anchor='mm')
    if t > 0.45:
        k2 = ease_out(seg(t, 0.45, 1.0))
        d.text((CW / 2, CH * 0.52), 'follow for take forty-eight',
               font=sans(44, 600, 86), fill=tuple(int(150 * k2) for _ in range(3)), anchor='mm')
    d.line([(CW * 0.42, CH * 0.575), (CW * 0.58, CH * 0.575)], fill=(70, 92, 80), width=3)
    return grain_soft(img.convert('RGB')).convert('RGBA')
