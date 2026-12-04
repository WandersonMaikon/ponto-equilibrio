"""Gera os ícones do Ponto Equilíbrio (BL-17): balança nivelada, branca, sobre o índigo do painel.
Uma geometria só (em 512 × 512) vira SVG e PNG, para os dois ficarem iguais.
Uso (na raiz do projeto, precisa de Python 3 + Pillow): python scripts/gerar-icones.py public/icons
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(sys.argv[1])
BG = '#4f46e5'      # accent-600
FG = '#ffffff'
RADIUS = 112        # canto do ícone "any" (o maskable é quadrado)

# Geometria (coordenadas em 512). Linhas: (x1, y1, x2, y2, espessura)
POST = (256, 158, 256, 368, 30)
BEAM = (132, 196, 380, 196, 30)
BASE = (180, 376, 332, 376, 30)
STRINGS = [(132, 196, 96, 292, 14), (132, 196, 168, 292, 14),
           (380, 196, 344, 292, 14), (380, 196, 416, 292, 14)]
KNOB = (256, 146, 22)                     # círculo (cx, cy, r)
BOWLS = [(132, 292, 50, 42), (380, 292, 50, 42)]  # meia elipse de baixo (cx, cy, rx, ry)


def svg(rounded: bool, scale: float = 1.0) -> str:
    """scale < 1 encolhe o desenho em volta do centro (área segura do maskable)."""
    t = f' transform="translate({256 * (1 - scale):.1f} {256 * (1 - scale):.1f}) scale({scale})"' if scale != 1 else ''
    rect = f'<rect width="512" height="512"{f" rx=\"{RADIUS}\"" if rounded else ""} fill="{BG}"/>'
    parts = []
    for x1, y1, x2, y2, w in [POST, BEAM, BASE, *STRINGS]:
        parts.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke-width="{w}"/>')
    cx, cy, r = KNOB
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{FG}" stroke="none"/>')
    for cx, cy, rx, ry in BOWLS:
        parts.append(f'<path d="M{cx - rx} {cy}A{rx} {ry} 0 0 0 {cx + rx} {cy}Z" fill="{FG}" stroke="none"/>')
    body = '\n    '.join(parts)
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">\n'
        f'  <title>Ponto Equilíbrio</title>\n  {rect}\n'
        f'  <g{t} stroke="{FG}" stroke-linecap="round" fill="none">\n    {body}\n  </g>\n</svg>\n'
    )


def png(size: int, rounded: bool, scale: float = 1.0) -> Image.Image:
    ss = 4  # supersampling para bordas suaves
    S = size * ss
    k = S / 512
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle((0, 0, S - 1, S - 1), radius=RADIUS * k, fill=BG)
    else:
        d.rectangle((0, 0, S, S), fill=BG)

    def P(x, y):  # aplica a escala em volta do centro e leva para pixels
        return ((256 + (x - 256) * scale) * k, (256 + (y - 256) * scale) * k)

    def line(x1, y1, x2, y2, w):
        w = w * scale * k
        d.line([P(x1, y1), P(x2, y2)], fill=FG, width=round(w))
        for x, y in ((x1, y1), (x2, y2)):  # pontas arredondadas
            px, py = P(x, y)
            d.ellipse((px - w / 2, py - w / 2, px + w / 2, py + w / 2), fill=FG)

    for spec in [POST, BEAM, BASE, *STRINGS]:
        line(*spec)
    cx, cy, r = KNOB
    px, py = P(cx, cy)
    rr = r * scale * k
    d.ellipse((px - rr, py - rr, px + rr, py + rr), fill=FG)
    for cx, cy, rx, ry in BOWLS:
        x0, y0 = P(cx - rx, cy - ry)
        x1, y1 = P(cx + rx, cy + ry)
        d.pieslice((x0, y0, x1, y1), 0, 180, fill=FG)
    return img.resize((size, size), Image.LANCZOS)


OUT.mkdir(parents=True, exist_ok=True)
MASK = 0.82  # maskable: desenho dentro do círculo seguro de 80%
(OUT / 'icon.svg').write_text(svg(rounded=True), encoding='utf-8')
(OUT / 'icon-maskable.svg').write_text(svg(rounded=False, scale=MASK), encoding='utf-8')
png(32, rounded=True).save(OUT / 'favicon-32.png', optimize=True)
png(192, rounded=True).save(OUT / 'icon-192.png', optimize=True)
png(512, rounded=True).save(OUT / 'icon-512.png', optimize=True)
png(512, rounded=False, scale=MASK).save(OUT / 'icon-maskable-512.png', optimize=True)
# iOS aplica a própria máscara e não aceita transparência: quadrado cheio.
png(180, rounded=False, scale=0.9).convert('RGB').save(OUT / 'apple-touch-icon.png', optimize=True)
print('ok', sorted(p.name for p in OUT.iterdir()))
