"""Typeset every printed surface on the switchboard: `python prints.py`.

Writes a 2x sheet for path-traced close-ups and a 1x sheet for the browser model.
"""
import json
from pathlib import Path
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from layout import CABLES, CATALOGUE, CIRCUITS, ENTRIES, PRINTS, ROOT, SHEET, uv_rect  # noqa: E402

S = 4  # supersampled, then reduced for both sheets
FONTS = Path('C:/Windows/Fonts')
INK, GREY, RED, GREEN, BLUE = '#25282a', '#505456', '#c4161c', '#409d58', '#1d5fa8'


def font(size, weight='SemiBold', family='bahnschrift.ttf'):
    f = ImageFont.truetype(str(FONTS / family), round(size * S))
    if family == 'bahnschrift.ttf':
        f.set_variation_by_name(weight)
    return f


class Area:
    """Draw in 1x pixels relative to one rectangle of the sheet."""

    def __init__(self, name, fill=None):
        (self.x, self.y, self.w, self.h), _ = PRINTS[name]
        self.image = Image.new('RGBA', (self.w * S, self.h * S), fill or (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.image)

    def text(self, x, y, value, size, fill=INK, anchor='lm', weight='SemiBold', family='bahnschrift.ttf', fit=None):
        f = font(size, weight, family)
        while fit and f.getlength(value) > fit * S:
            size *= .95
            f = font(size, weight, family)
        self.d.text((x * S, y * S), value, font=f, fill=fill, anchor=anchor)

    def rect(self, x, y, w, h, fill=None, outline=None, width=1., radius=0):
        self.d.rounded_rectangle([x * S, y * S, (x + w) * S, (y + h) * S], radius * S, fill, outline, round(width * S))

    def line(self, points, fill=INK, width=2.):
        self.d.line([(x * S, y * S) for x, y in points], fill, round(width * S), joint='curve')

    def place(self, sheet):
        sheet.paste(self.image, (self.x * S, self.y * S))


def wordmark(area, x, y, height, fill, width=None):
    """The maker's name as it is moulded and printed on the equipment: two bars, then heavy
    condensed italics. Returns the width used."""
    pad = round(height * S)
    f = ImageFont.truetype(str(FONTS / 'bahnschrift.ttf'), round(height * 1.36 * S))
    f.set_variation_by_name('Bold Condensed')
    left, top, right, bottom = f.getbbox('CLIPSAL')
    bars = height * .62 * S
    flat = Image.new('L', (round(right - left + bars + pad * 2), round(height * S)), 0)
    d = ImageDraw.Draw(flat)
    letters = Image.new('L', (right - left + 4, bottom - top + 2), 0)
    ImageDraw.Draw(letters).text((-left, -top), 'CLIPSAL', font=f, fill=255, stroke_width=round(height * .018 * S), stroke_fill=255)
    letters = letters.resize((letters.width, flat.height), Image.LANCZOS)
    flat.paste(letters, (round(pad / 2 + bars), 0))
    for i in range(2):
        x0 = pad / 2 + i * height * .29 * S
        d.rectangle([x0, 0, x0 + height * .19 * S, flat.height], 255)
    slant = .2
    flat = flat.transform(flat.size, Image.AFFINE, (1, slant, -slant * flat.height / 2, 0, 1, 0), Image.BICUBIC)
    ink = Image.new('RGBA', flat.size, fill)
    ink.putalpha(flat)
    box = flat.getbbox()
    ink = ink.crop(box)
    if width:
        ink = ink.resize((round(width * S), ink.height), Image.LANCZOS)
    area.image.alpha_composite(ink, (round(x * S), round(y * S)))
    return ink.width / S


def approval(area, x, y, size, fill):
    """Regulatory compliance mark: an open triangle around a tick."""
    area.line([(x, y + size), (x + size * .58, y), (x + size * 1.16, y + size), (x, y + size)], fill, 2.6)
    area.line([(x + size * .36, y + size * .62), (x + size * .54, y + size * .82), (x + size * .84, y + size * .46)], fill, 2.6)


def icon(area, x, y, size, kind):
    """White pictograms on the green tiles beside the rating."""
    if kind != 'press':  # The test key is already moulded in green.
        area.rect(x, y, size, size, GREEN, radius=size * .14)
    u = size / 100
    p = lambda pts: [(x + a * u, y + b * u) for a, b in pts]
    w = 5.2 * u
    if kind == 'protect':
        # A person held between two hands.
        area.d.ellipse([(x + 43 * u) * S, (y + 9 * u) * S, (x + 57 * u) * S, (y + 23 * u) * S], outline='white', width=round(w * S))
        area.line(p([(45, 61), (45, 47), (40, 43), (40, 32), (60, 32),
                     (60, 43), (55, 47), (55, 61)]), 'white', w)
        for side in (-1, 1):
            hand = [(50 + side * a, b) for a, b in ((7, 88), (7, 72), (23, 54), (28, 56),
                    (28, 40), (32, 36), (37, 39), (37, 66), (20, 82), (20, 88), (7, 88))]
            area.line(p(hand), 'white', w)
            area.line(p([(50 + side * 28, 56), (50 + side * 17, 70)]), 'white', w)
    elif kind == 'press':
        # Fingertip within the curved outline of a button.
        area.line(p([(86, 48), (86, 31), (70, 21), (49, 15), (32, 16), (19, 25),
                     (16, 41), (22, 63), (33, 81), (44, 87), (58, 77)]), 'white', w)
        area.line(p([(58, 77), (45, 64), (46, 58), (35, 46), (31, 40),
                     (37, 33), (57, 51), (63, 43), (69, 45), (86, 62)]), 'white', w)
    else:
        # Isolator: ring with the break of a switch.
        area.d.ellipse([(x + 20 * u) * S, (y + 20 * u) * S, (x + 80 * u) * S, (y + 80 * u) * S], outline='white', width=round(w * S))
        area.line(p([(50, 34), (50, 66)]), 'white', w * 1.2)


def device(rating):
    """The printed front of a MAX9 module."""
    main = rating == 'main'
    a = Area('face-' + rating)
    a.rect(6, 22, 388, 98, GREEN)
    wordmark(a, 22, 39, 64, '#ffffff', 356)
    a.text(12, 152, 'MAX9', 44, INK, weight='Bold')
    a.rect(12, 180, 236, 2.6, GREY)
    a.text(12, 207, 'Main Switch' if main else 'RCBO', 40, INK, weight='Regular', fit=236)
    a.text(12, 248, CATALOGUE[rating], 34, GREY, weight='Regular', fit=236)
    if main:
        approval(a, 12, 276, 36, GREY)
        a.text(70, 296, '230V~', 32, GREY, weight='Regular')
        a.text(10, 352, '63A', 62, INK, weight='Bold')
        a.text(12, 404, 'AS/NZS 60947.3', 25, GREY, weight='Regular')
        icon(a, 268, 134, 116, 'switch')
    else:
        a.rect(12, 274, 92, 38, outline=GREY, width=2.4)
        a.text(58, 294, '6000', 29, GREY, 'mm', weight='Regular')
        a.rect(112, 274, 34, 38, outline=GREY, width=2.4)
        a.text(129, 294, '3', 29, GREY, 'mm', weight='Regular')
        approval(a, 166, 274, 36, GREY)
        a.text(10, 352, rating, 62, INK, weight='Bold')
        a.text(12, 406, '30mA', 40, INK, weight='SemiBold')
        # Type A mark beside the sensitivity.
        a.rect(138, 386, 62, 39, outline=GREY, width=2.5, radius=3)
        a.line([(144, 398), (151, 392), (160, 392), (175, 403), (183, 403), (193, 397)], GREY, 2.5)
        a.line([(144, 417), (150, 410), (157, 410), (163, 417), (173, 417),
                (180, 410), (187, 410), (193, 417)], GREY, 2.5)
        a.text(208, 405, 'A', 33, GREY, weight='Regular')
        icon(a, 264, 130, 118, 'protect')
    return a


def caution():
    """Small yellow flash on the left shoulder of the slim modules."""
    a = Area('caution')
    a.rect(1, 1, 148, 190, '#f2b929', radius=4)
    a.line([(75, 23), (132, 119), (18, 119), (75, 23), (80, 31)], INK, 6)
    a.d.polygon([(x * S, y * S) for x, y in
                 [(77, 48), (90, 48), (75, 75), (89, 70), (64, 108), (71, 83), (60, 87)]], fill=INK)
    return a


def legend():
    """A printed card behind a clear carrier. The main switch is picked out in red."""
    a = Area('strip', '#f3f2ee')
    cell = a.w / (len(CIRCUITS) + 1)
    for i, label in enumerate([('MAIN', ('SWITCH',))] + [(str(n + 1), c[2]) for n, c in enumerate(CIRCUITS)]):
        x = i * cell
        head, lines = label
        if i == 0:
            a.rect(x, 0, cell, a.h, '#a5211c')
        elif i > 1:
            a.line([(x, 14), (x, a.h - 14)], '#b9bab6', 1.6)
        ink = '#ffffff' if i == 0 else ('#9a9c99' if lines == ('SPARE',) else INK)
        a.text(x + cell / 2, 36 if i else 50, head, 46 if i else 37, ink, 'mm', weight='Bold', fit=cell - 18)
        top = 88 if len(lines) == 1 or not i else 78
        for j, line in enumerate(lines):
            a.text(x + cell / 2, top + j * 27, line, 26 if i else 34, ink, 'mm', fit=cell - 18)
    return a


def schedule():
    """The circuit schedule in the door, typed with the installer's handwritten additions."""
    a = Area('schedule', '#f6f3ea')
    a.text(36, 44, 'CIRCUIT SCHEDULE', 34, INK, weight='Bold')
    a.text(860, 44, 'DB-1', 34, INK, 'rm', weight='Bold')
    cols = [(36, 'No.'), (106, 'Circuit'), (452, 'Protection'), (650, 'Cable'), (782, 'Tested')]
    a.rect(28, 74, 840, 32, '#dcdad1')
    for x, title in cols:
        a.text(x, 91, title, 20, INK)
    pen = '#23386e'
    for n, (ident, name, _, rating, size, used) in enumerate(CIRCUITS):
        y = 125 + n * 32
        a.line([(28, y + 16), (868, y + 16)], '#c3c1b8', 1.4)
        a.text(46, y, str(n + 1), 21, INK)
        a.text(106, y, name, 22, INK if used else '#8b8c88', weight='Regular')
        a.text(452, y, f'{rating} RCBO 30 mA', 20, INK if used else '#8b8c88', weight='Regular')
        if used:
            a.text(650, y, f'{size} mm²', 20, INK, weight='Regular')
            a.text(800 + (n % 3) * 4, y - 1, '✓', 25, pen, family='seguisym.ttf')
    a.text(36, 536, 'Main switch 63 A', 21, INK, weight='Regular')
    a.text(36, 568, f"Sub-main {CABLES['submain']['area']} mm²", 21, INK, weight='Regular')
    a.text(452, 536, 'Installed by', 21, INK, weight='Regular')
    a.text(582, 534, 'R. Oakley', 34, pen, family='segoepr.ttf')
    a.text(452, 574, 'Licence A61270   REC 29212', 21, INK, weight='Regular')
    return a


def engraved(name, value, fill, size, ink='#f4f3ee'):
    a = Area(name, fill)
    a.text(a.w / 2, a.h / 2 + 1, value, size, ink, 'mm', weight='Bold', fit=a.w * .86)
    return a


def sheet():
    out = Image.new('RGBA', (SHEET[0] * S, SHEET[1] * S), (0, 0, 0, 0))
    areas = [device(r) for r in ('main', 'C10', 'C16', 'C20', 'C32')] + [legend(), schedule()]
    areas.append(engraved('main-plate', 'MAIN SWITCH', '#a5211c', 52))
    areas.append(caution())
    key = Area('test-key')
    icon(key, 0, 0, 128, 'press')
    areas.append(key)
    logo = Area('door-logo')
    wordmark(logo, 106, 20, 64, '#7c8284', 400)
    areas.append(logo)
    bar = Area('maxbar', '#f1f1ed')
    bar.rect(0, 0, bar.w, 40, GREEN)
    wordmark(bar, 26, 8, 25, '#ffffff', 140)
    bar.text(196, 21, 'MAXBAR   1P+N   100A   230V~   AS/NZS 61439', 20, '#ffffff')
    for i in range(13):
        bar.text(26 + i * 2048 * 18 / 230, 49, 'L1', 11, GREY, 'mm')
    areas.append(bar)
    note = Area('rcd-note', '#f6f4ee')
    note.rect(6, 6, note.w - 12, note.h - 12, outline=INK, width=3, radius=6)
    note.text(note.w / 2, 48, 'RCD PROTECTION FITTED', 37, INK, 'mm', weight='Bold')
    note.text(note.w / 2, 90, 'Press TEST regularly. If the device does not trip,', 22.5, INK, 'mm', weight='Regular')
    note.text(note.w / 2, 120, 'contact a licensed electrician.', 22.5, INK, 'mm', weight='Regular')
    areas.append(note)
    for name, fill, value in (('on', RED, 'I.ON'), ('off', GREEN, 'O.OFF')):
        a = Area(name, fill)
        a.text(a.w / 2, a.h / 2 + 1, value, 51, '#f4f4f0' if name == 'on' else '#123821', 'mm', weight='SemiBold')
        areas.append(a)
    earth = Area('earth', '#2c7a3b')
    earth.rect(0, 0, 40, 128, '#d9c232')
    areas.append(earth)
    mark = Area('neutral-mark')
    mark.text(32, 34, 'N', 62, BLUE, 'mm', weight='Bold')
    areas.append(mark)
    tags = Area('tags', '#f4f2ea')
    for i, ident in enumerate(ENTRIES):
        index = next((n for n, c in enumerate(CIRCUITS) if c[0] == ident), None)
        value = 'SUB' if index is None else str(index + 1)
        tags.text((i + .5) * tags.w / len(ENTRIES), 34, value, 46, INK, 'mm', weight='Bold', fit=74)
    areas.append(tags)
    for a in areas:
        a.place(out)
    return out


if __name__ == '__main__':
    full = sheet()
    cache = ROOT / '.cache/switchboard'
    cache.mkdir(parents=True, exist_ok=True)
    film = full.resize((SHEET[0] * 2, SHEET[1] * 2), Image.LANCZOS)
    film.save(cache / 'prints-film.png')
    web = film.resize(SHEET, Image.LANCZOS).filter(ImageFilter.UnsharpMask(.8, 60, 0))
    web.save(cache / 'prints-web.png')
    preview = Image.new('RGB', SHEET, '#d7d8d4')
    preview.paste(web, mask=web.getchannel('A'))
    preview.save(cache / 'prints-preview.jpg', quality=92)
    web.save(ROOT / 'public/models/learning-room/optimized/house/board-prints.webp', quality=88, method=6, exact=True)
    # The browser builds its printed planes from the same rectangles.
    (ROOT / 'components/effects/switchboard/board-prints.json').write_text(json.dumps(
        {name: dict(uv=[round(v, 6) for v in uv_rect(name)], size=size) for name, (_, size) in PRINTS.items()}, indent=2) + '\n')
    print('Wrote switchboard prints to', cache)
