# Renders the 8 short animated toy clips for the Zeekaboo home page "Watch & discover" section.
# Usage: python3 make_clips.py OUTDIR [name ...]
import cairocffi as cairo, math, subprocess, sys, os, random

W, H, FPS, SEC = 540, 960, 24, 6
N = FPS * SEC
C = dict(pink=(0.969, 0.271, 0.478), pinkd=(0.839, 0.176, 0.376), teal=(0.18, 0.77, 0.71), teald=(0.055, 0.5, 0.475),
         gold=(1, 0.722, 0.11), lav=(0.447, 0.329, 0.769), berry=(0.54, 0.09, 0.28), ink=(0.165, 0.086, 0.314),
         cream=(1, 0.957, 0.84), white=(1, 1, 1), sky=(0.82, 0.93, 0.98), green=(0.46, 0.78, 0.4), orange=(1, 0.55, 0.2),
         blue=(0.3, 0.55, 0.95), brown=(0.66, 0.45, 0.3), brownl=(0.85, 0.66, 0.48))

def rgb(c, a=1):
    return (*c, a)
def ease_out(t): t = max(0, min(1, t)); return 1 - (1 - t) ** 3
def ease_io(t): t = max(0, min(1, t)); return t * t * (3 - 2 * t)
def bounce(t):
    t = max(0, min(1, t))
    if t < 1 / 2.75: return 7.5625 * t * t
    if t < 2 / 2.75: t -= 1.5 / 2.75; return 7.5625 * t * t + .75
    if t < 2.5 / 2.75: t -= 2.25 / 2.75; return 7.5625 * t * t + .9375
    t -= 2.625 / 2.75; return 7.5625 * t * t + .984375

def rrect(cr, x, y, w, h, r):
    cr.new_sub_path(); cr.arc(x + w - r, y + r, r, -math.pi / 2, 0); cr.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    cr.arc(x + r, y + h - r, r, math.pi / 2, math.pi); cr.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); cr.close_path()
def fill(cr, c, a=1): cr.set_source_rgba(*rgb(c, a)); cr.fill()
def circle(cr, x, y, r, c, a=1): cr.new_path(); cr.arc(x, y, r, 0, 2 * math.pi); fill(cr, c, a)
def bg(cr, top, bot):
    g = cairo.LinearGradient(0, 0, 0, H); g.add_color_stop_rgb(0, *top); g.add_color_stop_rgb(1, *bot); cr.set_source(g); cr.paint()
def dots(cr, c, a=.18, seed=1):
    rnd = random.Random(seed)
    for _ in range(26): circle(cr, rnd.uniform(0, W), rnd.uniform(0, H * .6), rnd.uniform(3, 7), c, a)
def shadow(cr, x, y, w, a=.15): cr.save(); cr.translate(x, y); cr.scale(1, .22); circle(cr, 0, 0, w / 2, C['ink'], a); cr.restore()
def text(cr, s, x, y, size, c, bold=True, center=True):
    cr.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    cr.set_font_size(size); xb, yb, ew, eh, _, _ = cr.text_extents(s)
    cr.move_to(x - (ew / 2 + xb if center else 0), y - (eh / 2 + yb)); cr.set_source_rgba(*rgb(c)); cr.show_text(s)
def star(cr, x, y, r, c, a=1, rot=0):
    cr.new_path()
    for i in range(10):
        rr = r if i % 2 == 0 else r * .45; t = rot - math.pi / 2 + i * math.pi / 5
        (cr.move_to if i == 0 else cr.line_to)(x + rr * math.cos(t), y + rr * math.sin(t))
    cr.close_path(); fill(cr, c, a)
def sparkles(cr, t, cx, cy, n=6, R=170, c=C['gold']):
    for i in range(n):
        ph = (t * 1.3 + i / n) % 1; a = math.sin(ph * math.pi)
        ang = i * 2 * math.pi / n + t
        star(cr, cx + R * math.cos(ang), cy + R * math.sin(ang) * .8, 8 + 10 * a, c, a)
def heart(cr, x, y, s, c, a=1):
    cr.new_path(); cr.move_to(x, y + s * .35)
    cr.curve_to(x - s * 1.1, y - s * .35, x - s * .45, y - s * 1.05, x, y - s * .45)
    cr.curve_to(x + s * .45, y - s * 1.05, x + s * 1.1, y - s * .35, x, y + s * .35); fill(cr, c, a)

# ---------------- scenes: f(cr, t) with t in seconds ----------------
def blocks(cr, t):
    bg(cr, (1, .95, .97), (1, .88, .92)); dots(cr, C['pink'])
    floor = 760; cr.rectangle(0, floor, W, H - floor); fill(cr, (1, .82, .87))
    s = 112; layout = [(-1, 0, 'pink', 'A'), (0, 0, 'teal', 'B'), (1, 0, 'gold', 'C'), (-.5, 1, 'lav', '1'), (.5, 1, 'orange', '2'), (0, 2, 'blue', '3')]
    for i, (col, row, c, lab) in enumerate(layout):
        t0 = .25 + i * .62; p = bounce((t - t0) / .7)
        if t < t0: continue
        x = W / 2 + col * (s + 6) - s / 2; yT = floor - (row + 1) * s - row * 4; y = -s - 40 + (yT + s + 40) * p
        wob = math.sin(t * 6) * 2 if t > 4.6 else 0
        cr.save(); cr.translate(x + s / 2, y + s / 2); cr.rotate(math.radians(wob * (row + 1) * .4)); cr.translate(-s / 2, -s / 2)
        rrect(cr, 4, 8, s, s, 18); fill(cr, C['ink'], .12)
        rrect(cr, 0, 0, s, s, 18); fill(cr, C[c])
        rrect(cr, 12, 12, s - 24, s - 24, 12); fill(cr, C['white'], .9)
        text(cr, lab, s / 2, s / 2, 54, C[c]); cr.restore()
    if t > 4.3: sparkles(cr, t, W / 2, floor - 220, 7, 210)

def car(cr, t):
    bg(cr, (.80, .93, 1), (.93, .97, 1))
    for i in range(3):  # clouds
        x = (W + 200) - ((t * 40 + i * 260) % (W + 400)); y = 140 + i * 70
        for dx, r in ((0, 34), (36, 44), (78, 32)): circle(cr, x + dx, y, r, C['white'], .95)
    cr.rectangle(0, 560, W, 400); fill(cr, (.62, .85, .5))
    for i in range(5):  # trees
        x = (W + 100) - ((t * 110 + i * 150) % (W + 200)); cr.rectangle(x - 7, 520, 14, 44); fill(cr, C['brown'])
        circle(cr, x, 500, 42, (.33, .66, .35))
    cr.rectangle(0, 640, W, 200); fill(cr, (.36, .36, .42))
    for i in range(8):
        x = (W + 80) - ((t * 330 + i * 110) % (W + 160)); rrect(cr, x, 734, 60, 10, 5); fill(cr, C['white'], .9)
    bob = math.sin(t * 14) * 3; x0 = 105; y0 = 600 + bob
    shadow(cr, x0 + 165, 752, 300, .25)
    cr.save(); cr.translate(x0, y0)
    rrect(cr, 0, 60, 330, 90, 34); fill(cr, (.9, .2, .3))
    cr.new_path(); cr.move_to(70, 64); cr.curve_to(95, 0, 220, 0, 250, 64); cr.close_path(); fill(cr, (.9, .2, .3))
    cr.new_path(); cr.move_to(95, 62); cr.curve_to(110, 22, 150, 20, 158, 20); cr.line_to(158, 62); cr.close_path(); fill(cr, C['sky'])
    cr.new_path(); cr.move_to(172, 62); cr.line_to(172, 20); cr.curve_to(195, 22, 222, 30, 232, 62); cr.close_path(); fill(cr, C['sky'])
    circle(cr, 318, 96, 10, C['gold']); rrect(cr, 120, 92, 36, 8, 4); fill(cr, C['white'], .7)
    for wx in (75, 255):
        circle(cr, wx, 152, 38, C['ink']); circle(cr, wx, 152, 20, (.8, .8, .85))
        for k in range(4):
            a = -t * 18 + k * math.pi / 2; cr.new_path(); cr.move_to(wx, 152); cr.line_to(wx + 18 * math.cos(a), 152 + 18 * math.sin(a))
            cr.set_source_rgba(*rgb(C['ink'])); cr.set_line_width(4); cr.stroke()
    cr.restore()
    for i in range(3):  # speed lines
        x = x0 - 40 - ((t * 300 + i * 30) % 90); cr.new_path(); cr.move_to(x, 660 + i * 26 + bob); cr.line_to(x - 50, 660 + i * 26 + bob)
        cr.set_source_rgba(*rgb(C['white'], .8)); cr.set_line_width(5); cr.set_line_cap(cairo.LINE_CAP_ROUND); cr.stroke()

def abc(cr, t):
    bg(cr, (.92, .98, .97), (.83, .95, .93)); dots(cr, C['teal'], seed=3)
    s = 130
    for i, (lab, c) in enumerate((('A', 'pink'), ('B', 'gold'), ('C', 'teal'))):
        t0 = .2 + i * .45; p = ease_out((t - t0) / .55)
        if t < t0: continue
        x = W / 2 + (i - 1) * (s + 14); y = 300 + math.sin(t * 3 + i) * 8
        sc = .3 + .7 * p + (math.sin((t - t0) * 9) * .06 * (1 - p))
        cr.save(); cr.translate(x, y); cr.scale(sc, sc); cr.rotate((1 - p) * -1.2)
        rrect(cr, -s / 2 + 4, -s / 2 + 8, s, s, 20); fill(cr, C['ink'], .12)
        rrect(cr, -s / 2, -s / 2, s, s, 20); fill(cr, C[c]); rrect(cr, -s / 2 + 12, -s / 2 + 12, s - 24, s - 24, 13); fill(cr, C['white'])
        text(cr, lab, 0, 0, 74, C[c]); cr.restore()
    # abacus
    y0 = 560; cr.save()
    rrect(cr, 50, y0, W - 100, 290, 22); fill(cr, C['brownl']); rrect(cr, 68, y0 + 18, W - 136, 254, 14); fill(cr, (1, .97, .9))
    cols = ('pink', 'gold', 'teal')
    for r in range(3):
        yy = y0 + 70 + r * 75; cr.new_path(); cr.move_to(70, yy); cr.line_to(W - 70, yy); cr.set_source_rgba(*rgb(C['brown'])); cr.set_line_width(6); cr.stroke()
        n = r + 1
        for k in range(5):
            moved = k < n and t > 1.9 + r * .9 + k * .25
            p = ease_io((t - (1.9 + r * .9 + k * .25)) / .35) if moved else 0
            x = (W - 150 - (4 - k) * 46) + ((110 + k * 46) - (W - 150 - (4 - k) * 46)) * p
            cr.save(); cr.translate(x, yy); cr.scale(1, .8); circle(cr, 0, 0, 22, C[cols[r]]); cr.restore()
        if t > 2.3 + r * .9 + n * .25: text(cr, str(n), W - 96, yy, 38, C['ink'])
    cr.restore()

def teddy(cr, t):
    bg(cr, (1, .96, .88), (1, .9, .75)); dots(cr, C['gold'], seed=5)
    for i in range(6):
        ph = (t * .35 + i / 6) % 1; heart(cr, 90 + i * 75 + math.sin(t * 2 + i) * 14, 820 - ph * 760, 22 + 8 * (i % 2), C['pink'], math.sin(ph * math.pi))
    by = math.sin(t * 4) * 10 * (1 + .2 * math.sin(t)); cx = W / 2; cy = 470 + by
    shadow(cr, cx, 790, 300 - by * 2, .18)
    br, lt, mz = C['brown'], C['brownl'], (.96, .86, .74)
    circle(cr, cx - 95, cy + 290, 58, br); circle(cr, cx + 95, cy + 290, 58, br); circle(cr, cx - 95, cy + 298, 32, lt); circle(cr, cx + 95, cy + 298, 32, lt)
    cr.save(); cr.translate(cx, cy + 180); cr.scale(1, 1.08); circle(cr, 0, 0, 140, br); circle(cr, 0, 20, 84, lt); cr.restore()
    circle(cr, cx - 140, cy + 160, 46, br)
    wave = math.sin(t * 7) * .35 + .8
    cr.save(); cr.translate(cx + 120, cy + 150); cr.rotate(wave); rrect(cr, -30, -120, 60, 140, 30); fill(cr, br); circle(cr, 0, -100, 30, lt); cr.restore()
    circle(cr, cx - 92, cy - 92, 50, br); circle(cr, cx + 92, cy - 92, 50, br); circle(cr, cx - 92, cy - 92, 26, lt); circle(cr, cx + 92, cy - 92, 26, lt)
    circle(cr, cx, cy, 128, br)
    cr.save(); cr.translate(cx, cy + 46); cr.scale(1.25, 1); circle(cr, 0, 0, 52, mz); cr.restore()
    blink = 1 if (t % 2.2) > .12 else .1
    for ex in (-45, 45): cr.save(); cr.translate(cx + ex, cy - 14); cr.scale(1, blink); circle(cr, 0, 0, 13, C['ink']); cr.restore()
    cr.save(); cr.translate(cx, cy + 26); cr.scale(1.3, 1); circle(cr, 0, 0, 16, C['ink']); cr.restore()
    cr.new_path(); cr.arc(cx, cy + 50, 22, .2, math.pi - .2); cr.set_source_rgba(*rgb(C['ink'])); cr.set_line_width(5); cr.stroke()
    circle(cr, cx - 82, cy + 40, 16, C['pink'], .4); circle(cr, cx + 82, cy + 40, 16, C['pink'], .4)
    # bow
    cr.new_path(); cr.move_to(cx, cy + 118); cr.line_to(cx - 52, cy + 92); cr.line_to(cx - 52, cy + 144); cr.close_path(); fill(cr, C['pink'])
    cr.new_path(); cr.move_to(cx, cy + 118); cr.line_to(cx + 52, cy + 92); cr.line_to(cx + 52, cy + 144); cr.close_path(); fill(cr, C['pink'])
    circle(cr, cx, cy + 118, 14, C['pinkd'])

def puzzle(cr, t):
    bg(cr, (.95, .93, 1), (.88, .84, .99)); dots(cr, C['lav'], seed=7)
    s = 190; ox = W / 2 - s; oy = 320
    pieces = [(0, 0, 'pink', (-420, -300)), (1, 0, 'gold', (420, -320)), (0, 1, 'teal', (-420, 420)), (1, 1, 'lav', (420, 440))]
    done = t > 3.3
    cr.save(); rrect(cr, ox - 14, oy - 14, 2 * s + 28, 2 * s + 28, 24); fill(cr, C['white'], .55); cr.restore()
    for i, (cx, cy, c, (dx, dy)) in enumerate(pieces):
        p = ease_out((t - (.3 + i * .6)) / .8)
        x = ox + cx * s + dx * (1 - p); y = oy + cy * s + dy * (1 - p)
        cr.save(); cr.translate(x, y); cr.rotate((1 - p) * (.6 if i % 2 else -.6))
        rrect(cr, 3, 3, s - 6, s - 6, 18); fill(cr, C[c])
        # tabs (knobs) on inner sides
        if cx == 0: circle(cr, s - 2, s / 2, 30, C[c])
        if cy == 0: circle(cr, s / 2, s - 2, 30, C[c])
        if cx == 1: circle(cr, 2, s / 2, 30, C[c], 0)
        # a picture part: sun / cloud / hill / star
        if (cx, cy) == (0, 0): circle(cr, s * .55, s * .55, 44, C['white'], .9)
        if (cx, cy) == (1, 0): star(cr, s * .45, s * .55, 46, C['white'], .9, t)
        if (cx, cy) == (0, 1): heart(cr, s * .55, s * .5, 46, C['white'], .9)
        if (cx, cy) == (1, 1): cr.rectangle(s * .25, s * .3, 80, 80); fill(cr, C['white'], .9)
        cr.restore()
    if done:
        a = min(1, (t - 3.3) / .4); sparkles(cr, t, W / 2, oy + s, 8, 260, C['gold'])
        text(cr, 'Well done!', W / 2, 200, 52, C['ink']) if a > .5 else None

def crayons(cr, t):
    bg(cr, (1, 1, 1), (.97, .96, 1))
    cr.rectangle(30, 120, W - 60, 560); fill(cr, (1, .99, .95));
    cols = ['pink', 'orange', 'gold', 'green', 'blue', 'lav']
    cx, cy = W / 2, 590
    tip = None
    for i, c in enumerate(cols):
        R = 230 - i * 30; t0 = .3 + i * .75; p = ease_io((t - t0) / .8)
        if p <= 0: continue
        cr.new_path(); cr.arc_negative(cx, cy, R, math.pi * 0 + 0.0001 - 0, -math.pi * 0) if False else None
        cr.new_path(); cr.arc(cx, cy, R, math.pi, math.pi + math.pi * p)
        cr.set_source_rgba(*rgb(C[c])); cr.set_line_width(26); cr.set_line_cap(cairo.LINE_CAP_ROUND); cr.stroke()
        if p < 1: tip = (cx + R * math.cos(math.pi + math.pi * p), cy + R * math.sin(math.pi + math.pi * p), c)
    if t > 5:
        for x, y in ((cx - 210, cy + 10), (cx + 210, cy + 10)):
            for dx, r in ((-40, 34), (0, 46), (40, 34)): circle(cr, x + dx, y, r, (.93, .95, 1))
    # crayon box
    bx = 70
    for i, c in enumerate(cols):
        x = bx + i * 70; y = 760
        if tip and tip[2] == c: continue
        rrect(cr, x, y, 50, 150, 8); fill(cr, C[c]); cr.new_path(); cr.move_to(x + 6, y); cr.line_to(x + 25, y - 34); cr.line_to(x + 44, y); fill(cr, C[c])
        cr.rectangle(x, y + 40, 50, 24); fill(cr, C['white'], .55)
    if tip:
        x, y, c = tip; cr.save(); cr.translate(x, y); cr.rotate(-.6)
        cr.new_path(); cr.move_to(0, 0); cr.line_to(-19, -34); cr.line_to(19, -34); fill(cr, C[c]); rrect(cr, -25, -184, 50, 150, 8); fill(cr, C[c])
        cr.rectangle(-25, -140, 50, 24); fill(cr, C['white'], .55); cr.restore()

def train(cr, t):
    bg(cr, (.85, .94, 1), (.95, .98, 1))
    for i, (x, r, c) in enumerate(((60, 230, (.66, .86, .58)), (380, 260, (.56, .8, .5)), (700, 220, (.66, .86, .58)))):
        cr.new_path(); cr.arc(x - (t * 20) % 40, 700, r, math.pi, 2 * math.pi); fill(cr, c)
    cr.rectangle(0, 690, W, 270); fill(cr, (.56, .8, .5))
    for i in range(14):
        x = (i * 46 - t * 160) % (W + 46) - 23; rrect(cr, x, 784, 30, 14, 3); fill(cr, C['brown'])
    cr.rectangle(0, 778, W, 7); fill(cr, (.5, .5, .55)); cr.rectangle(0, 798, W, 7); fill(cr, (.5, .5, .55))
    X = W - ((t * 150) % (W + 1100)) + 300
    bob = math.sin(t * 16) * 2
    def wheels(x, n):
        for k in range(n):
            wx = x + k * 70; circle(cr, wx, 772 + bob, 24, C['ink']); circle(cr, wx, 772 + bob, 10, C['gold'])
            a = t * 10; cr.new_path(); cr.move_to(wx, 772 + bob); cr.line_to(wx + 17 * math.cos(a), 772 + bob + 17 * math.sin(a)); cr.set_source_rgba(*rgb(C['gold'])); cr.set_line_width(4); cr.stroke()
    # engine
    ex = X - 130
    rrect(cr, ex, 650 + bob, 220, 110, 16); fill(cr, (.9, .2, .3)); rrect(cr, ex + 120, 580 + bob, 100, 90, 12); fill(cr, (.9, .2, .3))
    rrect(cr, ex + 138, 598 + bob, 64, 44, 8); fill(cr, C['sky']); rrect(cr, ex + 20, 610 + bob, 44, 50, 6); fill(cr, C['ink'])
    rrect(cr, ex + 110, 570 + bob, 120, 18, 8); fill(cr, C['ink'])
    wheels(ex + 40, 3)
    for k in range(5):
        ph = (t * 1.4 + k / 5) % 1; circle(cr, ex + 42 - ph * 60, 590 - ph * 260, 18 + ph * 30, C['white'], .85 * (1 - ph))
    for j, c in enumerate(('gold', 'teal')):
        cx0 = ex + 240 + j * 220
        cr.rectangle(cx0 - 20, 735 + bob, 20, 8); fill(cr, C['ink'])
        rrect(cr, cx0, 660 + bob, 200, 100, 14); fill(cr, C[c])
        for b, bc in enumerate(('pink', 'lav', 'orange')):
            rrect(cr, cx0 + 18 + b * 60, 626 + bob - (b % 2) * 14, 48, 48 + (b % 2) * 14, 8); fill(cr, C[bc])
        wheels(cx0 + 40, 2)

def teaparty(cr, t):
    bg(cr, (1, .94, .97), (1, .88, .93)); dots(cr, C['pink'], seed=9)
    # table
    cr.save(); cr.translate(W / 2, 760); cr.scale(1, .28); circle(cr, 0, 0, 260, (.98, .8, .87)); cr.restore()
    rrect(cr, W / 2 - 22, 770, 44, 170, 10); fill(cr, C['brownl'])
    cr.save(); cr.translate(W / 2, 745); cr.scale(1, .28); circle(cr, 0, 0, 255, C['white']); cr.restore()
    # cake
    cx = W / 2 + 150; rrect(cr, cx - 50, 640, 100, 70, 14); fill(cr, (1, .85, .6)); rrect(cr, cx - 54, 630, 108, 26, 12); fill(cr, C['pink'])
    circle(cr, cx, 618, 14, (.9, .15, .3))
    # cups
    def cup(x, fillp):
        rrect(cr, x - 46, 660, 92, 70, 20); fill(cr, C['teal']); cr.new_path(); cr.arc(x + 50, 690, 18, -1.4, 1.4); cr.set_source_rgba(*rgb(C['teal'])); cr.set_line_width(8); cr.stroke()
        if fillp > 0: cr.save(); cr.translate(x, 666); cr.scale(1, .3); circle(cr, 0, 0, 40 * fillp, (.75, .45, .25)); cr.restore()
        cr.save(); cr.translate(x, 735); cr.scale(1, .25); circle(cr, 0, 0, 66, C['teald']); cr.restore()
    pour = ease_io((t - .8) / .9) * (1 - ease_io((t - 3.2) / .8))
    cup(W / 2 - 150, ease_io((t - 1.4) / 1.6))
    # teapot
    px, py = W / 2 - 20, 520
    cr.save(); cr.translate(px, py); cr.rotate(-pour * .75)
    circle(cr, 0, 0, 92, C['lav']); rrect(cr, -60, -112, 120, 28, 12); fill(cr, (.36, .25, .65)); circle(cr, 0, -122, 16, C['gold'])
    cr.new_path(); cr.move_to(-80, -10); cr.curve_to(-150, -40, -150, -90, -180, -100); cr.line_to(-170, -78); cr.curve_to(-140, -60, -140, 10, -80, 30); cr.close_path(); fill(cr, C['lav'])
    cr.new_path(); cr.arc(92, 0, 44, -1.3, 1.3); cr.set_source_rgba(*rgb(C['lav'])); cr.set_line_width(16); cr.stroke()
    for k in range(3): circle(cr, -30 + k * 30, 10, 12, C['white'], .7)
    cr.restore()
    if pour > .6:
        sx = px + math.cos(math.pi + .75 * pour + .53) * 205; sy = py - math.sin(.75 * pour + .53) * 0 - 40
        cr.new_path(); cr.move_to(W / 2 - 165, 520); cr.curve_to(W / 2 - 170, 580, W / 2 - 155, 620, W / 2 - 150, 665)
        cr.set_source_rgba(.75, .45, .25, .9); cr.set_line_width(9); cr.stroke()
    for k in range(3):
        ph = (t * .6 + k / 3) % 1; x = W / 2 - 150 + math.sin(ph * 6 + k) * 14
        cr.new_path(); cr.move_to(x, 650 - ph * 140); cr.curve_to(x + 16, 630 - ph * 140, x - 16, 610 - ph * 140, x, 590 - ph * 140)
        cr.set_source_rgba(1, 1, 1, .8 * math.sin(ph * math.pi)); cr.set_line_width(6); cr.stroke()
    if t > 4.2: sparkles(cr, t, W / 2, 560, 6, 230, C['gold'])

SCENES = dict(blocks=blocks, car=car, abc=abc, teddy=teddy, puzzle=puzzle, crayons=crayons, train=train, teaparty=teaparty)

def render(name, out):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-movflags', '+faststart',
                           os.path.join(out, name + '.mp4')], stdin=subprocess.PIPE)
    poster_t = {'blocks': 5.2, 'car': 2, 'abc': 5, 'teddy': 1.2, 'puzzle': 4.6, 'crayons': 5.6, 'train': 3.6, 'teaparty': 4.8}[name]
    for i in range(N):
        t = i / FPS; cr = cairo.Context(surf); cr.set_antialias(cairo.ANTIALIAS_BEST)
        SCENES[name](cr, t); surf.flush(); ff.stdin.write(bytes(surf.get_data()))
        if abs(t - poster_t) < 1 / FPS / 2: surf.write_to_png(f'/tmp/poster_{name}.png')
    ff.stdin.close(); ff.wait()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'/tmp/poster_{name}.png', '-q:v', '5', os.path.join(out, name + '.jpg')], check=True)

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in (sys.argv[2:] or SCENES): render(n, out); print('ok', n, flush=True)
