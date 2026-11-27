"""Genera ilustraciones de trazo (SVG) de los hongos del catálogo de Micomar.

Estilo guía de campo: contorno en tinta #2C2E2A, cuerpos rellenos en crema #F5F1E4,
lienzo 240x240, trazo redondeado. Salida: assets/hongos/<slug>.svg
Uso: python tools/gen_hongos.py
"""
import math
import random
from pathlib import Path

INK = "#2C2E2A"
CREAM = "#F5F1E4"
OUT = Path(__file__).resolve().parent.parent / "assets" / "hongos"


def f(x):
    return f"{x:.1f}".rstrip("0").rstrip(".")


def pts(points):
    return " ".join(f"{f(x)} {f(y)}" for x, y in points)


def body(d, w=2.6):
    return f'<path d="{d}" fill="{CREAM}" stroke="{INK}" stroke-width="{w}" stroke-linejoin="round"/>'


def line(d, w=1.6, opacity=None):
    op = f' stroke-opacity="{opacity}"' if opacity else ""
    return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"{op}/>'


def circle(cx, cy, r, w=1.5, fill="none"):
    return f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="{fill}" stroke="{INK}" stroke-width="{w}"/>'


def svg(title, parts):
    inner = "\n  ".join(parts)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" role="img">\n'
        f"  <title>{title}</title>\n  {inner}\n</svg>\n"
    )


def blob_path(cx, cy, rx, ry, rnd, n=9, k=0.12):
    p = []
    for i in range(n):
        a = i / n * math.tau
        r = 1 + rnd.uniform(-k, k)
        p.append((cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r))
    d = f"M{f((p[0][0]+p[-1][0])/2)} {f((p[0][1]+p[-1][1])/2)}"
    for i in range(n):
        a, b = p[i], p[(i + 1) % n]
        d += f" Q{f(a[0])} {f(a[1])} {f((a[0]+b[0])/2)} {f((a[1]+b[1])/2)}"
    return d + "Z"


def pits(cx, cy, r, spacing, rnd, size=0.32, keep=0.82):
    """Alvéolos (hoyuelos) en una esfera: grilla hexagonal con perspectiva hacia el borde."""
    out = []
    row = 0
    y = -r
    while y <= r:
        off = spacing / 2 if row % 2 else 0
        x = -r + off
        while x <= r:
            dist = math.hypot(x, y) / r
            if dist < keep:
                squash = math.sqrt(max(0.15, 1 - dist ** 2))
                jx, jy = rnd.uniform(-1.2, 1.2), rnd.uniform(-1.2, 1.2)
                rr = spacing * size * (0.8 + 0.4 * rnd.random())
                ang = math.degrees(math.atan2(y, x))
                out.append(
                    f'<ellipse cx="{f(cx+x+jx)}" cy="{f(cy+y+jy)}" rx="{f(rr*squash)}" ry="{f(rr)}" '
                    f'transform="rotate({f(ang)} {f(cx+x+jx)} {f(cy+y+jy)})" fill="none" stroke="{INK}" stroke-width="1.3"/>'
                )
            x += spacing
        y += spacing * 0.87
        row += 1
    return out


def litter(y, rnd, x0=34, x1=206):
    """Suelo de bosque: línea ondulada con hojitas y hierba."""
    parts = []
    d = f"M{x0} {y}"
    steps = 8
    for i in range(1, steps + 1):
        x = x0 + (x1 - x0) * i / steps
        d += f" Q{f(x - (x1-x0)/steps/2)} {f(y + rnd.uniform(-3, 3))} {f(x)} {f(y + rnd.uniform(-1.5, 1.5))}"
    parts.append(line(d, 2))
    for _ in range(5):
        x = rnd.uniform(x0 + 6, x1 - 6)
        h = rnd.uniform(6, 12)
        parts.append(line(f"M{f(x)} {y} q{f(rnd.uniform(-3,3))} {f(-h/2)} {f(rnd.uniform(-2,4))} {f(-h)}", 1.4))
    for _ in range(2):
        x = rnd.uniform(x0 + 10, x1 - 30)
        parts.append(body(f"M{f(x)} {y+5} q10 -9 22 -2 q-10 8 -22 2Z", 1.4))
        parts.append(line(f"M{f(x+2)} {y+4} l18 -2", 1))
    return parts


def bark_trunk(x0, x1, rnd, y0=0, y1=240):
    parts = [body(f"M{x0} {y0} C{x0+4} {y0+80} {x0-4} {y1-80} {x0} {y1} L{x1} {y1} C{x1-3} {y1-90} {x1+4} {y0+90} {x1} {y0}Z", 2.4)]
    for _ in range(9):
        x = rnd.uniform(x0 + 5, x1 - 5)
        y = rnd.uniform(y0 + 8, y1 - 40)
        parts.append(line(f"M{f(x)} {f(y)} q{f(rnd.uniform(-3,3))} 14 {f(rnd.uniform(-2,2))} {f(rnd.uniform(22,36))}", 1.3))
    return parts


# ---------------------------------------------------------------- especies

def digueñe():
    rnd = random.Random(11)
    p = []
    # rama de roble (Nothofagus obliqua) con agalla
    p.append(body("M4 74 C60 64 140 52 236 28 L236 52 C150 76 70 88 4 98Z", 2.4))
    for x in (30, 70, 110, 170, 205):
        y = 85 - (x / 236) * 34
        p.append(line(f"M{x} {f(y-6)} q8 2 14 -1", 1.2))
    p.append(body(blob_path(122, 92, 30, 22, rnd, 11, 0.2), 2.4))
    for _ in range(6):
        a = rnd.uniform(0, math.tau)
        p.append(circle(122 + math.cos(a) * 15, 92 + math.sin(a) * 10, rnd.uniform(2, 3.5), 1.3))
    # esferas
    balls = [(92, 150, 36), (160, 140, 30), (128, 200, 22)]
    for cx, cy, r in balls:
        p.append(line(f"M{f(cx + (122-cx)*0.2)} {f(cy - r + 2)} Q{f((cx+122)/2)} {f((cy+92)/2)} 122 104", 3))
    for cx, cy, r in balls:
        p.append(body(f"M{cx-r} {cy} a{r} {r} 0 1 0 {2*r} 0 a{r} {r} 0 1 0 {-2*r} 0Z", 2.6))
        p += pits(cx, cy, r, r / 3.1, rnd)
    return "Digüeñe (Cyttaria espinosae)", p


def pinatra():
    rnd = random.Random(23)
    p = []
    # rama delgada de lenga/coigüe con hojas pequeñas aserradas
    p.append(body("M6 60 C80 70 150 66 234 40 L234 52 C150 80 80 82 6 72Z", 2.2))
    for x, y in ((40, 62), (92, 64), (196, 46), (222, 38)):
        p.append(line(f"M{x} {y} l3 -8", 1.4))
        p.append(body(f"M{x+3} {y-8} q2 -16 16 -20 q2 14 -16 20Z", 1.6))
        p.append(line(f"M{x+3} {y-8} l13 -16", 1))
    for cx, cy, r in ((70, 118, 20), (104, 128, 24), (140, 116, 19), (168, 140, 22), (122, 176, 18)):
        p.append(line(f"M{cx} {cy-r+2} Q{cx} {f((cy+70)/2)} {f((cx+120)/2)} 72", 2.4))
    for cx, cy, r in ((70, 118, 20), (104, 128, 24), (140, 116, 19), (168, 140, 22), (122, 176, 18)):
        p.append(body(blob_path(cx, cy, r, r * 1.08, rnd, 10, 0.06), 2.4))
        p += pits(cx, cy, r, r / 2.3, rnd, 0.36, 0.78)
    return "Pinatra (Cyttaria hariotii)", p


def morchella():
    rnd = random.Random(5)
    p = []
    p += litter(214, rnd)
    p.append(body("M98 214 C102 196 100 172 102 152 L138 152 C140 172 138 196 142 214Z", 2.6))
    for _ in range(6):
        x = rnd.uniform(106, 134); y = rnd.uniform(160, 206)
        p.append(line(f"M{f(x)} {f(y)} q1.5 4 0 8", 1.2))
    tip, base = 26, 154

    def half(t):
        return 30 * (t ** 0.62) * (1 - 0.22 * t ** 4) + 0.5

    cap = []
    n = 24
    for i in range(n + 1):
        t = i / n
        cap.append((120 + half(t), tip + (base - tip) * t))
    left = [(240 - x, y) for x, y in reversed(cap)]
    d = f"M{f(cap[0][0])} {f(cap[0][1])} " + " ".join(f"L{f(x)} {f(y)}" for x, y in cap[1:] + left) + "Z"
    p.append(body(d, 2.6))
    cols = 7
    ridges = []
    for j in range(cols + 1):
        u = -1 + 2 * j / cols
        pts_ = []
        for i in range(n + 1):
            t = i / n
            pts_.append((120 + u * half(t) * 0.94 + rnd.uniform(-0.6, 0.6), tip + (base - tip) * t))
        ridges.append(pts_)
        if 0 < j < cols:
            p.append(line("M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts_[2:]), 1.8))
    for j in range(cols):
        t = 0.12
        while t < 0.95:
            t += rnd.uniform(0.12, 0.2)
            if t >= 0.97:
                break
            i = int(t * n)
            a, b = ridges[j][i], ridges[j + 1][i]
            sag = rnd.uniform(-3, 3)
            p.append(line(f"M{f(a[0])} {f(a[1])} Q{f((a[0]+b[0])/2)} {f((a[1]+b[1])/2 + sag)} {f(b[0])} {f(b[1])}", 1.6))
    return "Morchella (Morchella sp.)", p


def changle():
    rnd = random.Random(9)
    segs = []

    def grow(x, y, ang, length, width, depth):
        x2 = x + math.cos(ang) * length
        y2 = y + math.sin(ang) * length
        cx = (x + x2) / 2 + rnd.uniform(-5, 5)
        cy = (y + y2) / 2
        segs.append((f"M{f(x)} {f(y)} Q{f(cx)} {f(cy)} {f(x2)} {f(y2)}", width))
        if depth == 0:
            return
        k = 3 if depth >= 3 and rnd.random() < 0.5 else 2
        spread = 0.34 if k == 2 else 0.46
        for i in range(k):
            a = ang + (-spread + 2 * spread * i / (k - 1)) + rnd.uniform(-0.08, 0.08)
            a = a * 0.8 + (-math.pi / 2) * 0.2
            grow(x2, y2, a, length * rnd.uniform(0.76, 0.9), width * 0.64, depth - 1)

    grow(120, 212, -math.pi / 2, 34, 28, 5)
    p = []
    rnd2 = random.Random(2)
    p += litter(214, rnd2)
    p.append("<g>")
    for d, w in segs:
        p.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{f(w + 5)}" stroke-linecap="round"/>')
    for d, w in segs:
        p.append(f'<path d="{d}" fill="none" stroke="{CREAM}" stroke-width="{f(w)}" stroke-linecap="round"/>')
    p.append("</g>")
    for _ in range(5):
        y = rnd.uniform(178, 206)
        p.append(line(f"M{f(rnd.uniform(108,116))} {f(y)} q4 3 8 0", 1.2))
    return "Changle (Ramaria flava)", p


def lengua_de_vaca():
    rnd = random.Random(31)
    p = bark_trunk(8, 66, rnd)
    d = "M64 84 C104 62 178 64 208 104 C226 132 196 162 150 162 C118 162 92 150 64 140Z"
    p.append(body(d, 2.8))
    for _ in range(26):
        x = rnd.uniform(84, 196); y = rnd.uniform(84, 130)
        if (x - 140) ** 2 / 70 ** 2 + (y - 108) ** 2 / 34 ** 2 < 1:
            p.append(line(f"M{f(x)} {f(y)} q2 -3 4 0", 1.2))
    p.append(line("M70 136 C100 150 130 156 160 154 C190 152 210 136 212 118", 1.8))
    for i in range(16):
        t = i / 15
        x = 82 + t * 118
        y = 146 + math.sin(t * math.pi) * 10 - t * 18
        p.append(circle(x, y, 1.4, 1.1))
    for x, y in ((132, 168), (160, 172), (184, 166)):
        p.append(body(f"M{x} {y} q-4 7 0 10 q4 -3 0 -10Z", 1.4))
    return "Lengua de vaca (Fistulina antarctica)", p


def loyo():
    rnd = random.Random(41)
    p = litter(214, rnd)
    p.append(body("M92 120 C84 158 78 192 90 214 L150 214 C162 192 156 158 148 120Z", 2.6))
    for i in range(7):
        y = 130 + i * 12
        p.append(line(f"M{96 - i*1.2} {y} l10 -6 l10 6 l10 -6 l10 6 l10 -6", 1.1, 0.8))
    p.append(body("M28 116 C28 58 212 58 212 116 C212 126 196 130 120 130 C44 130 28 126 28 116Z", 2.8))
    p.append(line("M34 120 C80 128 160 128 206 120", 1.6))
    for i in range(22):
        x = 40 + i * 7.8
        p.append(circle(x, 124 + rnd.uniform(-1, 1), 1.3, 1))
    p.append(line("M62 84 C86 70 120 66 150 70", 1.4, 0.7))
    p.append(line("M70 94 C92 84 118 82 140 84", 1.2, 0.5))
    return "Loyo (Boletus loyo)", p


def gargal():
    rnd = random.Random(53)
    p = []
    p.append(body("M0 196 C60 186 180 186 240 196 L240 240 L0 240Z", 2.4))
    for x in (20, 70, 150, 210):
        p.append(line(f"M{x} 206 q14 4 28 0", 1.2))
    base = (120, 196)
    caps = [(-150, 58), (-120, 70), (-95, 62), (-60, 72), (-30, 58), (-135, 44), (-80, 50), (-45, 46)]
    caps.sort(key=lambda c: -c[1])
    for ang_deg, L in caps:
        a = math.radians(ang_deg)
        tip = (base[0] + math.cos(a) * L * 1.5, base[1] + math.sin(a) * L * 1.5)
        nx, ny = -math.sin(a), math.cos(a)
        wdt = L * 0.62
        l1 = (tip[0] + nx * wdt, tip[1] + ny * wdt)
        l2 = (tip[0] - nx * wdt, tip[1] - ny * wdt)
        mid = (base[0] + math.cos(a) * L * 0.5, base[1] + math.sin(a) * L * 0.5)
        far = (tip[0] + math.cos(a) * L * 0.35, tip[1] + math.sin(a) * L * 0.35)
        wav = rnd.uniform(4, 8)
        d = (f"M{f(base[0])} {f(base[1])} Q{f(mid[0]+nx*8)} {f(mid[1]+ny*8)} {f(l1[0])} {f(l1[1])} "
             f"Q{f((l1[0]+far[0])/2 + math.cos(a)*wav)} {f((l1[1]+far[1])/2 + math.sin(a)*wav)} {f(far[0])} {f(far[1])} "
             f"Q{f((l2[0]+far[0])/2 + math.cos(a)*wav)} {f((l2[1]+far[1])/2 + math.sin(a)*wav)} {f(l2[0])} {f(l2[1])} "
             f"Q{f(mid[0]-nx*8)} {f(mid[1]-ny*8)} {f(base[0])} {f(base[1])}Z")
        p.append(body(d, 2.2))
        for s in (-0.45, 0.0, 0.45):
            ex = (far[0] + (l1[0] - far[0]) * max(s, 0) + (l2[0] - far[0]) * max(-s, 0)) * 0.9 + base[0] * 0.1
            ey = (far[1] + (l1[1] - far[1]) * max(s, 0) + (l2[1] - far[1]) * max(-s, 0)) * 0.9 + base[1] * 0.1
            p.append(line(f"M{f(mid[0])} {f(mid[1])} L{f(ex)} {f(ey)}", 1.1, 0.7))
    return "Gargal (Grifola gargal)", p


def hongo_de_pino():
    rnd = random.Random(61)
    p = litter(214, rnd)
    for _ in range(6):
        x = rnd.uniform(40, 200); a = rnd.uniform(-0.6, 0.6)
        p.append(line(f"M{f(x)} 212 l{f(math.cos(a)*22)} {f(-6+math.sin(a)*6)} M{f(x)} 212 l{f(math.cos(a+0.3)*20)} {f(-9+math.sin(a)*6)}", 1.2))
    p.append(body("M100 126 C98 160 96 190 98 214 L142 214 C144 190 142 160 140 126Z", 2.6))
    p.append(body("M96 146 C104 156 136 156 144 146 L142 160 C134 166 106 166 98 160Z", 2))
    for _ in range(14):
        p.append(circle(rnd.uniform(104, 136), rnd.uniform(128, 144), 1.1, 1))
    p.append(body("M38 120 C38 70 202 70 202 120 C202 130 186 134 120 134 C54 134 38 130 38 120Z", 2.8))
    p.append(line("M44 124 C80 131 160 131 196 124", 1.5))
    for i in range(20):
        p.append(circle(50 + i * 7.2, 128, 1.2, 1))
    p.append(line("M70 92 C90 82 112 80 128 82", 2.2, 0.55))
    p.append(line("M150 86 C160 88 168 92 174 98", 2.2, 0.55))
    return "Hongo de pino (Suillus luteus)", p


def amanita():
    rnd = random.Random(71)
    p = litter(214, rnd)
    p.append(body("M104 120 C102 160 100 186 96 198 C90 214 150 214 144 198 C140 186 138 160 136 120Z", 2.6))
    for k in range(3):
        y = 196 + k * 5
        p.append(line(f"M{96 + k*3} {y} Q120 {y+6} {144 - k*3} {y}", 1.4))
    p.append(body("M98 142 C106 150 134 150 142 142 C146 152 142 160 136 162 C128 156 112 156 104 162 C98 160 94 152 98 142Z", 2))
    p.append(body("M32 116 C32 56 208 56 208 116 C208 124 192 128 120 128 C48 128 32 124 32 116Z", 2.8))
    for i in range(17):
        x = 42 + i * 9.5
        p.append(line(f"M{f(x)} 120 L{f(120 + (x-120)*0.4)} 128", 1.1, 0.8))
    for _ in range(16):
        a = rnd.uniform(math.pi * 1.08, math.pi * 1.92)
        r = rnd.uniform(0.25, 0.9)
        x = 120 + math.cos(a) * 80 * r
        y = 112 + math.sin(a) * 48 * r
        s = rnd.uniform(3, 5)
        p.append(body(f"M{f(x-s)} {f(y)} l{f(s*0.7)} {f(-s*0.8)} l{f(s*0.9)} {f(s*0.2)} l{f(s*0.3)} {f(s*0.9)} l{f(-s*1.1)} {f(s*0.4)}Z", 1.3))
    return "Amanita roja (Amanita muscaria)", p


def lactario():
    rnd = random.Random(83)
    p = litter(214, rnd)
    p.append(body("M104 140 C102 170 100 196 102 214 L138 214 C140 196 138 170 136 140Z", 2.6))
    for _ in range(4):
        p.append(body(blob_path(rnd.uniform(110, 130), rnd.uniform(160, 204), 3.5, 2.5, rnd, 7, 0.2), 1.1))
    p.append(body("M30 96 C40 78 200 78 210 96 C206 114 160 140 120 140 C80 140 34 114 30 96Z", 2.8))
    p.append(body("M52 94 C70 104 170 104 188 94 C176 86 64 86 52 94Z", 1.8))
    for k, s in enumerate((0.78, 0.56, 0.34)):
        p.append(f'<ellipse cx="120" cy="94" rx="{f(68*s)}" ry="{f(8*s)}" fill="none" stroke="{INK}" stroke-width="1.3" stroke-dasharray="{6-k} 4"/>')
    for i in range(15):
        x = 44 + i * 10.8
        p.append(line(f"M{f(x)} {f(104 + abs(x-120)*-0.12 + 10)} Q{f(120 + (x-120)*0.5)} 126 {f(120 + (x-120)*0.15)} 138", 1, 0.8))
    p.append(body("M150 140 q-5 9 0 13 q5 -4 0 -13Z", 1.5))
    return "Lactario (Lactarius deliciosus)", p


def hongo_ostra():
    rnd = random.Random(97)
    p = bark_trunk(178, 234, rnd)
    shelves = [(178, 64, 118, 0.9), (178, 182, 108, 0.8), (178, 124, 136, 1.0)]
    for ax, ay, L, sc in shelves:
        top, bot = ay - 46 * sc, ay + 40 * sc
        d = (f"M{ax} {ay-9} C{ax-24} {ay-14} {ax-44} {f(top)} {ax-L*0.55} {f(top)} "
             f"C{ax-L*0.85} {f(top-2)} {ax-L-4} {f(ay-18*sc)} {ax-L} {ay} "
             f"Q{ax-L+4} {f(ay+14*sc)} {ax-L*0.78} {f(ay+20*sc)} Q{ax-L*0.72} {f(bot)} {ax-L*0.5} {f(bot-4)} "
             f"C{ax-40} {f(bot-8)} {ax-20} {ay+14} {ax} {ay+9}Z")
        p.append(body(d, 2.6))
        for i in range(11):
            t = (i + 0.5) / 11
            ang = math.pi + (-0.62 + 1.24 * t)
            ex = ax + math.cos(ang) * L * 0.9
            ey = ay + math.sin(ang) * 44 * sc * 0.95
            p.append(line(f"M{ax-6} {ay} L{f(ex)} {f(ey)}", 1, 0.7))
        p.append(line(f"M{ax-L*0.55} {f(top+6)} C{ax-L*0.8} {f(top+8)} {ax-L+6} {f(ay-12*sc)} {ax-L+6} {ay-2}", 1.2, 0.6))
    return "Hongo ostra (Pleurotus ostreatus)", p


def cortinario():
    rnd = random.Random(101)
    p = litter(214, rnd)
    p.append(body("M106 118 C102 150 96 186 100 214 L142 214 C146 186 140 150 134 118Z", 2.6))
    p.append(body("M42 112 C42 62 198 62 198 112 C198 120 184 124 120 124 C56 124 42 120 42 112Z", 2.8))
    p.append(line("M60 84 C82 72 110 68 132 70", 2.2, 0.55))
    for i in range(14):
        x = 52 + i * 10.5
        side = -1 if x < 120 else 1
        tx = 120 + side * rnd.uniform(14, 20)
        ty = rnd.uniform(132, 150)
        p.append(line(f"M{f(x)} 122 Q{f((x+tx)/2)} {f(ty+4)} {f(tx)} {f(ty)}", 0.9, 0.7))
    for _ in range(3):
        y = rnd.uniform(150, 176)
        p.append(line(f"M106 {f(y)} q14 -5 28 0", 1.1, 0.7))
    return "Cortinario (Cortinarius magellanicus)", p


SPECIES = {
    "digueñe": digueñe, "pinatra": pinatra, "morchella": morchella, "changle": changle,
    "lengua-de-vaca": lengua_de_vaca, "loyo": loyo, "gargal": gargal, "hongo-de-pino": hongo_de_pino,
    "amanita-roja": amanita, "lactario": lactario, "hongo-ostra": hongo_ostra, "cortinario": cortinario,
}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for slug, fn in SPECIES.items():
        title, parts = fn()
        (OUT / f"{slug.replace('ñ','n')}.svg").write_text(svg(title, parts), encoding="utf-8")
        print(slug, len(svg(title, parts)))
