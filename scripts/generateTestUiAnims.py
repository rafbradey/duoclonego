"""
Programmatic High-Craft Animated Icon Generator for LASA-Quest /testUI Sandbox.
Renders 12 bespoke, bold, crisp, 2x-supersampled looping animations (144x144 RGBA WebP @ 30fps,
36 frames = 1.2s seamless loop) plus static first-frame PNG fallbacks for prefers-reduced-motion.

Design Language: Duolingo tactile boldness x Linear crisp dark-surface craft.
Zero muddy neon blur — sharp geometry, clean specular edges, rich layered shading.
"""

import math
import os
from pathlib import Path
from PIL import Image, ImageDraw

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "testui-anims"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SCALE = 2
SIZE = 144
CANVAS = SIZE * SCALE  # 288x288 supersampled canvas -> LANCZOS downsample to 144x144
FRAMES = 36
DURATION_MS = 33  # ~30fps smooth seamless loop


def rgba(hex_color, alpha=255):
    h = hex_color.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)


def lerp(a, b, t):
    return a + (b - a) * t


def ease_in_out(t):
    return 0.5 - 0.5 * math.cos(math.pi * t)


def rot_pts(pts, cx, cy, angle_rad):
    c, s = math.cos(angle_rad), math.sin(angle_rad)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in pts]


def draw_star(draw, cx, cy, outer_r, inner_r, points=4, angle=0.0, fill=(255, 255, 255, 255), outline=None, width=0):
    pts = []
    for i in range(points * 2):
        r = outer_r if i % 2 == 0 else inner_r
        a = angle + i * math.pi / points - math.pi / 2
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    draw.polygon(pts, fill=fill, outline=outline)
    if outline and width > 1:
        draw.line(pts + [pts[0]], fill=outline, width=width, joint="curve")


def draw_gear(draw, cx, cy, outer_r, inner_r, hole_r, teeth, angle, fill, lip_fill, stroke):
    pts = []
    step = (2 * math.pi) / teeth
    for i in range(teeth):
        a0 = angle + i * step
        a1 = a0 + step * 0.22
        a2 = a0 + step * 0.32
        a3 = a0 + step * 0.68
        a4 = a0 + step * 0.78
        pts.extend([
            (cx + inner_r * math.cos(a0), cy + inner_r * math.sin(a0)),
            (cx + inner_r * math.cos(a1), cy + inner_r * math.sin(a1)),
            (cx + outer_r * math.cos(a2), cy + outer_r * math.sin(a2)),
            (cx + outer_r * math.cos(a3), cy + outer_r * math.sin(a3)),
            (cx + inner_r * math.cos(a4), cy + inner_r * math.sin(a4)),
        ])
    # 3D bottom lip
    lip_pts = [(x, y + 8) for x, y in pts]
    draw.polygon(lip_pts, fill=lip_fill)
    draw.polygon(pts, fill=fill, outline=stroke)
    # Center ring
    draw.ellipse([cx - hole_r - 10, cy - hole_r - 10, cx + hole_r + 10, cy + hole_r + 10], fill=lip_fill)
    draw.ellipse([cx - hole_r, cy - hole_r, cx + hole_r, cy + hole_r], fill=rgba("#0B1022"), outline=stroke, width=4)


def draw_medallion_base(draw, bg_hex, rim_hex, lip_hex, cy_offset=0):
    cx, cy = CANVAS // 2, CANVAS // 2 + cy_offset
    r = 114
    # Crisp 3D bottom lip (no muddy blur)
    draw.ellipse([cx - r, cy - r + 12, cx + r, cy + r + 12], fill=rgba(lip_hex))
    # Main crisp disc
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=rgba(bg_hex), outline=rgba(rim_hex), width=6)
    # Top specular arc highlight
    draw.arc([cx - r + 12, cy - r + 10, cx + r - 12, cy + r - 10], start=208, end=332, fill=rgba("#FFFFFF", 56), width=5)


# 1. Tall Man Rapid Reflex: Rotating indigo clockwork gear + striking golden lightning bolt
def frame_rapid_reflex(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#161E3A", "#384B84", "#080C1A")

    # Smooth continuous gear rotation (1 tooth = 45deg -> seamless over 36 frames)
    angle = t * (2 * math.pi / 8)
    draw_gear(d, cx, cy, 84, 66, 26, 8, angle, rgba("#283768"), rgba("#1A2447"), rgba("#5B73C2"))

    # Lightning bolt with springy strike pulse
    strike = math.sin(t * 2 * math.pi)
    scale_f = 1.0 + 0.08 * max(0.0, strike)
    dy = -4 * strike
    bolt = [
        (cx + 12, cy - 72),
        (cx - 40, cy + 4),
        (cx - 4, cy + 4),
        (cx - 22, cy + 74),
        (cx + 42, cy - 10),
        (cx + 6, cy - 10),
    ]
    bolt_s = [(cx + (x - cx) * scale_f, cy + dy + (y - cy) * scale_f) for x, y in bolt]
    bolt_lip = [(x, y + 8) for x, y in bolt_s]
    d.polygon(bolt_lip, fill=rgba("#B8760A"))
    d.polygon(bolt_s, fill=rgba("#FBBF24"))
    # Crisp inner highlight facet
    bolt_hi = [
        (cx + 8, cy - 58),
        (cx - 26, cy - 2),
        (cx - 2, cy - 2),
        (cx - 8, cy + 40),
        (cx + 22, cy - 8),
        (cx + 2, cy - 8),
    ]
    bolt_hi_s = [(cx + (x - cx) * scale_f, cy + dy + (y - cy) * scale_f) for x, y in bolt_hi]
    d.polygon(bolt_hi_s, fill=rgba("#FEF08A"))

    # Orbiting crisp sparks
    for idx in range(3):
        a = t * 2 * math.pi + idx * (2 * math.pi / 3)
        sx = cx + 92 * math.cos(a)
        sy = cy + 92 * math.sin(a)
        r = 7 + 4 * math.sin(t * 4 * math.pi + idx)
        draw_star(d, sx, sy, r, r * 0.4, 4, a, fill=rgba("#FDE047"))
    return img


# 2. Smart Weakness Repair: Bubbling emerald potion flask + sweeping magnifying glass
def frame_weakness_repair(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#11242B", "#266D66", "#071117")

    # Flask body (crisp clinical Erlenmeyer)
    fx, fy = cx - 14, cy + 8
    flask_lip = [(fx - 18, fy - 70), (fx + 18, fy - 70), (fx + 18, fy - 34), (fx + 62, fy + 48), (fx + 52, fy + 66), (fx - 52, fy + 66), (fx - 62, fy + 48), (fx - 18, fy - 34)]
    d.polygon([(x, y + 8) for x, y in flask_lip], fill=rgba("#0A161D"))
    d.polygon(flask_lip, fill=rgba("#183242"), outline=rgba("#5EEAD4"))
    d.line(flask_lip + [flask_lip[0]], fill=rgba("#7DD3FC"), width=5, joint="curve")

    # Animated sloshing emerald liquid inside flask
    slosh = 6 * math.sin(t * 2 * math.pi)
    liq = [
        (fx - 38, fy + 4 + slosh),
        (fx + 38, fy + 4 - slosh),
        (fx + 54, fy + 44),
        (fx + 46, fy + 58),
        (fx - 46, fy + 58),
        (fx - 54, fy + 44),
    ]
    d.polygon(liq, fill=rgba("#10B981"))
    d.polygon([(fx - 38, fy + 4 + slosh), (fx + 38, fy + 4 - slosh), (fx + 42, fy + 16 - slosh * 0.6), (fx - 42, fy + 16 + slosh * 0.6)], fill=rgba("#34D399"))

    # Rising bubbles inside flask
    for i in range(4):
        bt = (t + i * 0.25) % 1.0
        bx = fx - 18 + (i * 13) + 5 * math.sin(bt * 4 * math.pi + i)
        by = lerp(fy + 48, fy - 24, bt)
        br = lerp(9, 4, bt)
        alpha = int(255 * math.sin(bt * math.pi))
        d.ellipse([bx - br, by - br, bx + br, by + br], fill=rgba("#A7F3D0", alpha))

    # Flask rim collar
    d.rounded_rectangle([fx - 26, fy - 78, fx + 26, fy - 64], radius=7, fill=rgba("#38BDF8"), outline=rgba("#E0F2FE"), width=3)

    # Sweeping magnifying glass examining the flask
    mx = cx + 30 + 18 * math.cos(t * 2 * math.pi)
    my = cy - 6 + 14 * math.sin(t * 2 * math.pi)
    # Handle
    d.line([(mx + 22, my + 22), (mx + 50, my + 50)], fill=rgba("#B8820E"), width=18)
    d.line([(mx + 22, my + 22), (mx + 48, my + 48)], fill=rgba("#F5B82E"), width=12)
    # Lens rim + crisp glass
    d.ellipse([mx - 34, my - 34, mx + 34, my + 34], fill=rgba("#0F172A", 190), outline=rgba("#FBBF24"), width=10)
    d.arc([mx - 22, my - 22, mx + 22, my + 22], start=205, end=295, fill=rgba("#FFFFFF", 210), width=6)
    return img


# 3. Short Daily Review: 3D Flipping Calendar Card revealing crisp rising checkmark
def frame_daily_review(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#151D38", "#3B4F8A", "#080C1A")

    # Calendar card base with 3D lip
    w, h = 128, 130
    x0, y0 = cx - w // 2, cy - h // 2 + 4
    d.rounded_rectangle([x0, y0 + 10, x0 + w, y0 + h + 10], radius=22, fill=rgba("#090E1E"))
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=22, fill=rgba("#F1F5F9"), outline=rgba("#CBD5E1"), width=4)
    # Calendar top header bar
    d.rounded_rectangle([x0, y0, x0 + w, y0 + 40], radius=20, fill=rgba("#2BB696"))
    d.rectangle([x0, y0 + 22, x0 + w, y0 + 40], fill=rgba("#2BB696"))
    # Binding rings
    for rx in (cx - 32, cx + 32):
        d.rounded_rectangle([rx - 8, y0 - 14, rx + 8, y0 + 16], radius=7, fill=rgba("#1A7F68"))
        d.rounded_rectangle([rx - 6, y0 - 16, rx + 6, y0 + 12], radius=6, fill=rgba("#E2E8F0"))

    # Animated flipping lower sheet + checkmark pop
    flip_phase = (t * 1.0) % 1.0
    if flip_phase < 0.35:
        p = ease_in_out(flip_phase / 0.35)
        flap_h = int(lerp(82, 4, p))
        d.rounded_rectangle([x0 + 8, y0 + 44, x0 + w - 8, y0 + 44 + flap_h], radius=12, fill=rgba("#DCE6F5"), outline=rgba("#94A3B8"), width=3)
    else:
        p = min(1.0, (flip_phase - 0.35) / 0.25)
        # Spring overshoot for checkmark
        bounce = 1.0 + 0.16 * math.sin(p * math.pi)
        cr = int(32 * bounce)
        ccy = y0 + 86
        d.ellipse([cx - cr, ccy - cr, cx + cr, ccy + cr], fill=rgba("#10B981"))
        # Bold white checkmark
        s = bounce
        check_pts = [
            (cx - 15 * s, ccy + 1 * s),
            (cx - 4 * s, ccy + 13 * s),
            (cx + 17 * s, ccy - 11 * s),
        ]
        d.line(check_pts, fill=rgba("#FFFFFF"), width=10, joint="curve")

    # Accent sparkle top-right
    sp = 0.5 + 0.5 * math.sin(t * 2 * math.pi)
    draw_star(d, x0 + w + 2, y0 - 4, 14 * sp + 4, (14 * sp + 4) * 0.38, 4, t * math.pi, fill=rgba("#FBBF24"))
    return img


# 4. Sound-Alike Ear Training: 5-bar organic audio equalizer + acoustic rings
def frame_ear_training(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#15193A", "#524FA1", "#080A1D")

    # Expanding crisp acoustic rings
    for i in range(2):
        rt = (t + i * 0.5) % 1.0
        rr = lerp(52, 102, rt)
        alpha = int(170 * (1.0 - rt))
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=rgba("#38BDF8", alpha), width=5)

    # 5 bold rounded equalizer bars
    bar_colors = ["#38BDF8", "#60A5FA", "#2DD4BF", "#818CF8", "#A78BFA"]
    bar_lips = ["#0284C7", "#2563EB", "#0F766E", "#4F46E5", "#7C3AED"]
    phases = [0.0, 0.22, 0.45, 0.68, 0.9]
    bar_w = 18
    gap = 12
    total_w = 5 * bar_w + 4 * gap
    start_x = cx - total_w // 2

    for i in range(5):
        wave = 0.5 + 0.5 * math.sin(2 * math.pi * (t + phases[i]))
        center_weight = 1.0 if i == 2 else (0.82 if i in (1, 3) else 0.62)
        bh = int(lerp(30, 118 * center_weight, wave))
        bx = start_x + i * (bar_w + gap)
        by0 = cy - bh // 2
        by1 = cy + bh // 2
        d.rounded_rectangle([bx, by0 + 6, bx + bar_w, by1 + 6], radius=9, fill=rgba(bar_lips[i]))
        d.rounded_rectangle([bx, by0, bx + bar_w, by1], radius=9, fill=rgba(bar_colors[i]))
        d.rounded_rectangle([bx + 4, by0 + 4, bx + bar_w - 4, min(by1 - 4, by0 + 18)], radius=4, fill=rgba("#FFFFFF", 105))
    return img


# 5. Confusable Pairs Reference: Open field guide with turning page & Tall Man highlights
def frame_pairs_reference(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#151D38", "#355387", "#080D1B")

    # Hardcover backing
    d.rounded_rectangle([cx - 82, cy - 52, cx + 82, cy + 68], radius=16, fill=rgba("#1D4ED8"))
    d.rounded_rectangle([cx - 82, cy - 58, cx + 82, cy + 60], radius=16, fill=rgba("#3B82F6"), outline=rgba("#93C5FD"), width=4)

    # Left & right open pages
    d.rounded_rectangle([cx - 72, cy - 48, cx - 2, cy + 48], radius=8, fill=rgba("#F8FAFC"))
    d.rounded_rectangle([cx + 2, cy - 48, cx + 72, cy + 48], radius=8, fill=rgba("#E2E8F0"))
    # Spine shadow
    d.rectangle([cx - 4, cy - 48, cx + 4, cy + 48], fill=rgba("#94A3B8"))

    # Static text lines + Tall Man highlighted chips
    for row in range(3):
        ry = cy - 30 + row * 24
        d.rounded_rectangle([cx - 62, ry, cx - 34, ry + 10], radius=4, fill=rgba("#64748B"))
        d.rounded_rectangle([cx - 30, ry, cx - 10, ry + 10], radius=4, fill=rgba("#10B981"))
        d.rounded_rectangle([cx + 12, ry, cx + 40, ry + 10], radius=4, fill=rgba("#64748B"))
        d.rounded_rectangle([cx + 44, ry, cx + 64, ry + 10], radius=4, fill=rgba("#F59E0B"))

    # Smooth turning page sweeping right-to-left
    pt = ease_in_out(t)
    tip_x = lerp(cx + 70, cx - 70, pt)
    lift = 22 * math.sin(pt * math.pi)
    page_poly = [
        (cx, cy - 48),
        (tip_x, cy - 48 - lift),
        (tip_x, cy + 48 - lift),
        (cx, cy + 48),
    ]
    d.polygon(page_poly, fill=rgba("#FFFFFF", 235), outline=rgba("#60A5FA"))
    d.line(page_poly + [page_poly[0]], fill=rgba("#60A5FA"), width=3)
    return img


# 6. Daily Quests: Multi-tongue flickering solar flame with rising ember sparks
def frame_daily_quests(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#26191B", "#7C4A22", "#120B0D")

    sway = 10 * math.sin(t * 2 * math.pi)
    sway2 = 8 * math.cos(t * 4 * math.pi)
    # Outer flame
    outer = [
        (cx, cy + 72),
        (cx - 56, cy + 40),
        (cx - 60, cy - 10),
        (cx - 28, cy - 44),
        (cx + sway, cy - 86 - 6 * math.sin(t * 2 * math.pi)),
        (cx + 32, cy - 38),
        (cx + 60, cy - 6),
        (cx + 54, cy + 42),
    ]
    d.polygon([(x, y + 8) for x, y in outer], fill=rgba("#9A3412"))
    d.polygon(outer, fill=rgba("#F97316"))

    # Middle flame
    mid = [
        (cx, cy + 64),
        (cx - 38, cy + 36),
        (cx - 36, cy - 4),
        (cx - sway * 0.6 + sway2 * 0.4, cy - 52),
        (cx + 36, cy - 2),
        (cx + 38, cy + 36),
    ]
    d.polygon(mid, fill=rgba("#FBBF24"))

    # Inner bright core
    core = [
        (cx, cy + 52),
        (cx - 20, cy + 30),
        (cx + sway2 * 0.4, cy - 14),
        (cx + 20, cy + 30),
    ]
    d.polygon(core, fill=rgba("#FEF9C3"))

    # Rising crisp ember sparks
    for i in range(4):
        et = (t + i * 0.25) % 1.0
        ex = cx + (i - 1.5) * 26 + 8 * math.sin(et * 2 * math.pi + i)
        ey = lerp(cy + 16, cy - 88, et)
        er = lerp(8, 2, et)
        alpha = int(255 * math.sin(et * math.pi))
        d.ellipse([ex - er, ey - er, ex + er, ey + er], fill=rgba("#FDE047", alpha))
    return img


# 7. Progression Quests: Crisp pharmacy shield + orbiting golden star
def frame_progression_quests(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#112426", "#256E66", "#071113")

    bob = 4 * math.sin(t * 2 * math.pi)
    shield = [
        (cx, cy - 68 + bob),
        (cx + 58, cy - 46 + bob),
        (cx + 54, cy + 16 + bob),
        (cx, cy + 72 + bob),
        (cx - 54, cy + 16 + bob),
        (cx - 58, cy - 46 + bob),
    ]
    d.polygon([(x, y + 10) for x, y in shield], fill=rgba("#0B4F43"))
    d.polygon(shield, fill=rgba("#10B981"))
    d.line(shield + [shield[0]], fill=rgba("#6EE7B7"), width=6, joint="curve")

    # Inner crisp pharmacy cross
    d.rounded_rectangle([cx - 12, cy - 30 + bob, cx + 12, cy + 28 + bob], radius=6, fill=rgba("#ECFDF5"))
    d.rounded_rectangle([cx - 30, cy - 12 + bob, cx + 30, cy + 10 + bob], radius=6, fill=rgba("#ECFDF5"))

    # Orbiting star badge
    a = t * 2 * math.pi - math.pi / 2
    ox = cx + 76 * math.cos(a)
    oy = cy + 62 * math.sin(a)
    draw_star(d, ox, oy, 18, 8, 5, a, fill=rgba("#FBBF24"), outline=rgba("#FEF08A"), width=3)
    return img


# 8. Global Achievements: Gleaming golden trophy with specular sweep & laurel stars
def frame_global_achievements(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#231C30", "#6B5299", "#100C18")

    bob = 5 * math.sin(t * 2 * math.pi)
    # Handles
    d.arc([cx - 76, cy - 52 + bob, cx - 26, cy + 6 + bob], start=90, end=270, fill=rgba("#F59E0B"), width=12)
    d.arc([cx + 26, cy - 52 + bob, cx + 76, cy + 6 + bob], start=270, end=90, fill=rgba("#F59E0B"), width=12)

    # Pedestal & stem
    d.rounded_rectangle([cx - 12, cy + 16 + bob, cx + 12, cy + 50 + bob], radius=4, fill=rgba("#D97706"))
    d.rounded_rectangle([cx - 42, cy + 44 + bob, cx + 42, cy + 68 + bob], radius=10, fill=rgba("#92400E"))
    d.rounded_rectangle([cx - 38, cy + 40 + bob, cx + 38, cy + 60 + bob], radius=9, fill=rgba("#F59E0B"))

    # Cup body
    cup = [(cx - 50, cy - 62 + bob), (cx + 50, cy - 62 + bob), (cx + 38, cy + 6 + bob), (cx, cy + 28 + bob), (cx - 38, cy + 6 + bob)]
    d.polygon([(x, y + 6) for x, y in cup], fill=rgba("#B45309"))
    d.polygon(cup, fill=rgba("#FBBF24"), outline=rgba("#FDE68A"))
    d.line(cup + [cup[0]], fill=rgba("#FEF3C7"), width=4, joint="curve")

    # Diagonal specular sheen sweeping across cup
    sx = lerp(cx - 34, cx + 34, ease_in_out(t))
    d.line([(sx - 8, cy - 56 + bob), (sx + 10, cy + 6 + bob)], fill=rgba("#FFFFFF", 180), width=10)

    # Twinkling stars
    for i, (px, py) in enumerate([(cx - 74, cy - 60), (cx + 74, cy - 56), (cx + 68, cy + 36)]):
        sp = 0.45 + 0.55 * math.sin(t * 2 * math.pi + i * 2.1)
        draw_star(d, px, py, 14 * sp + 3, (14 * sp + 3) * 0.4, 4, t * math.pi, fill=rgba("#FEF08A"))
    return img


# 9. LASA Mastery Badges: Faceted cyan/indigo star medal with fluttering ribbons
def frame_lasa_badges(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#121E36", "#31689A", "#070D1B")

    wave = 7 * math.sin(t * 2 * math.pi)
    # Twin ribbons
    left_r = [(cx - 34, cy + 20), (cx - 54 + wave, cy + 84), (cx - 26 + wave, cy + 70), (cx - 8, cy + 86), (cx - 4, cy + 24)]
    right_r = [(cx + 34, cy + 20), (cx + 54 - wave, cy + 84), (cx + 26 - wave, cy + 70), (cx + 8, cy + 86), (cx + 4, cy + 24)]
    d.polygon(left_r, fill=rgba("#6366F1"))
    d.polygon(right_r, fill=rgba("#4F46E5"))

    # Faceted octagonal medal body
    rot = t * (2 * math.pi / 8)
    draw_star(d, cx, cy - 12 + 8, 66, 56, 8, rot, fill=rgba("#0E7490"))
    draw_star(d, cx, cy - 12, 66, 56, 8, rot, fill=rgba("#38BDF8"), outline=rgba("#BAE6FD"), width=4)
    d.ellipse([cx - 42, cy - 54, cx + 42, cy + 30], fill=rgba("#1E293B"), outline=rgba("#7DD3FC"), width=4)

    # Rotating inner star
    pulse = 1.0 + 0.08 * math.sin(t * 2 * math.pi)
    draw_star(d, cx, cy - 12, 28 * pulse, 12 * pulse, 5, -rot * 0.5, fill=rgba("#FDE047"))
    return img


# 10. Shop: Faceted floating diamond rotating over crisp storefront pedestal
def frame_shop(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#142038", "#355C8C", "#080D1B")

    # Crisp gold pedestal
    d.rounded_rectangle([cx - 54, cy + 44, cx + 54, cy + 68], radius=12, fill=rgba("#92400E"))
    d.rounded_rectangle([cx - 50, cy + 38, cx + 50, cy + 58], radius=10, fill=rgba("#F5B82E"))

    # Levitating faceted diamond
    bob = 8 * math.sin(t * 2 * math.pi)
    dy = cy - 12 + bob
    w = 56
    facet_shift = 22 * math.sin(t * 2 * math.pi)
    top_l, top_r = cx - 34, cx + 34
    gem = [(top_l, dy - 42), (top_r, dy - 42), (cx + w, dy - 8), (cx, dy + 46), (cx - w, dy - 8)]
    d.polygon([(x, y + 6) for x, y in gem], fill=rgba("#0369A1"))
    d.polygon(gem, fill=rgba("#38BDF8"))
    # Facets
    d.polygon([(top_l, dy - 42), (top_r, dy - 42), (cx + facet_shift, dy - 8), (cx - w, dy - 8)], fill=rgba("#7DD3FC"))
    d.polygon([(cx + facet_shift, dy - 8), (cx + w, dy - 8), (cx, dy + 46)], fill=rgba("#0284C7"))
    d.polygon([(cx - 18, dy - 42), (cx + 18, dy - 42), (cx + facet_shift, dy - 8)], fill=rgba("#E0F2FE"))
    d.line(gem + [gem[0]], fill=rgba("#BAE6FD"), width=4, joint="curve")

    # Gleam star
    sp = 0.5 + 0.5 * math.cos(t * 2 * math.pi)
    draw_star(d, cx + 44, dy - 38, 16 * sp + 4, (16 * sp + 4) * 0.35, 4, t * math.pi, fill=rgba("#FEF08A"))
    return img


# 11. Settings: Interlocking counter-rotating precision gears
def frame_settings(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#151D36", "#3E4E7E", "#080C1A")

    a1 = t * (2 * math.pi / 8)
    a2 = -t * (2 * math.pi / 6) + 0.35
    draw_gear(d, cx - 22, cy + 16, 56, 44, 16, 8, a1, rgba("#94A3B8"), rgba("#475569"), rgba("#E2E8F0"))
    draw_gear(d, cx + 38, cy - 28, 42, 32, 12, 6, a2, rgba("#2BB696"), rgba("#1A7F68"), rgba("#99F6E4"))
    return img


# 12. Profile / Mastery Crest: Rising radial mastery arc around crisp star core
def frame_profile(t):
    img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = CANVAS // 2, CANVAS // 2
    draw_medallion_base(d, "#132138", "#2E6A75", "#080D1B")

    # Background track ring
    r = 74
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=rgba("#1E3354"), width=14)
    # Animated sweeping arc
    start_deg = int(t * 360) - 90
    d.arc([cx - r, cy - r, cx + r, cy + r], start=start_deg, end=start_deg + 240, fill=rgba("#2BB696"), width=14)
    d.arc([cx - r, cy - r, cx + r, cy + r], start=start_deg + 190, end=start_deg + 240, fill=rgba("#FBBF24"), width=14)

    # Crisp stylized learner silhouette + mastery star
    pulse = 1.0 + 0.06 * math.sin(t * 2 * math.pi)
    hr = int(20 * pulse)
    d.ellipse([cx - hr, cy - 38 - hr, cx + hr, cy - 38 + hr], fill=rgba("#E2E8F0"))
    d.pieslice([cx - 42, cy - 6, cx + 42, cy + 68], start=180, end=360, fill=rgba("#38BDF8"))
    draw_star(d, cx + 38, cy - 42, 14 * pulse, 6 * pulse, 4, t * math.pi, fill=rgba("#FDE047"))
    return img


GENERATORS = {
    "rapid-reflex": frame_rapid_reflex,
    "weakness-repair": frame_weakness_repair,
    "daily-review": frame_daily_review,
    "ear-training": frame_ear_training,
    "pairs-reference": frame_pairs_reference,
    "daily-quests": frame_daily_quests,
    "progression-quests": frame_progression_quests,
    "global-achievements": frame_global_achievements,
    "lasa-badges": frame_lasa_badges,
    "shop": frame_shop,
    "settings": frame_settings,
    "profile": frame_profile,
}


def build_all():
    for name, fn in GENERATORS.items():
        frames = []
        for i in range(FRAMES):
            t = i / FRAMES
            hi = fn(t)
            lo = hi.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
            frames.append(lo)

        webp_path = OUT_DIR / f"{name}.webp"
        static_path = OUT_DIR / f"{name}-static.png"

        frames[0].save(
            webp_path,
            format="WEBP",
            save_all=True,
            append_images=frames[1:],
            duration=DURATION_MS,
            loop=0,
            quality=90,
            method=4,
        )
        frames[0].save(static_path, format="PNG", optimize=True)
        kb = webp_path.stat().st_size / 1024
        print(f"Generated {name}.webp ({kb:.1f} KB, {FRAMES} frames @ ~30fps) + {name}-static.png")


if __name__ == "__main__":
    build_all()
    print(f"All {len(GENERATORS)} animated icon assets written to {OUT_DIR}")
