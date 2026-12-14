"""Dimensions of the house switchboard, in millimetres from the centre of the tub.

x runs right, y up and z out of the wall, viewed from the open door. The device
numbers come from the same profiles as circuit-data.ts and din.ts, so the modelled
terminals, levers and hit targets stay together.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BOARD_DIR = ROOT / 'components/effects/switchboard'
DIN = json.loads((BOARD_DIR / 'din-profile.json').read_text())
BOX = json.loads((BOARD_DIR / 'enclosure-profile.json').read_text())
PROFILE = json.loads((BOARD_DIR / 'circuit-profile.json').read_text())

UNIT = 18 / .17  # one browser board unit
PITCH = 18.0
BACK = -.36 * UNIT
FRONT = .64 * UNIT
REAR = (-.12 + .03) * UNIT          # rail face of every device
SHOULDER = REAR + DIN['shoulderDepth']
NOSE = REAR + DIN['noseDepth']
CLAMP = SHOULDER - DIN['clampBehindShoulder']
COVER_BACK = SHOULDER + .3
HALF = DIN['height'] / 2
TERMINAL = DIN['terminalOffset']

MAIN_X = -len(PROFILE['poles']) * PITCH / 2
CABLES = PROFILE['cables']
SHEATH = {key: (c['width'], c['thickness']) for key, c in CABLES.items()}
KIND = {'submain': 'submain'}
SIDE = {'left': -1, 'right': 1}
LOOMS = {-1: [], 1: []}

# Keep the schedule, printed strip and cable tags in the same order as the web controls.
CIRCUITS = []
for pole in PROFILE['poles']:
    ident, rating = pole['id'], pole['rating']
    if 'lane' not in pole:
        CIRCUITS.append((ident, 'Spare', ('SPARE',), rating, '', False))
        continue
    kind = KIND[ident] = pole['kind']
    label = pole['lane'].upper().split('-')
    if kind == 'light':
        label[-1] = 'LIGHTS'
    CIRCUITS.append((ident, pole['name'], tuple(label), rating, CABLES[kind]['area'], True))
    LOOMS[SIDE[pole['side']]].append(ident)
LOOMS[1].reverse()

CATALOGUE = {'main': 'MX9MS163', 'C10': 'MX9R3110', 'C16': 'MX9R3116', 'C20': 'MX9R3120', 'C32': 'MX9R3132'}


def pole_x(index):
    return MAIN_X + PITCH * (index + 1)


# Entries across the top, left to right, opposite the drilled holes in the wall frame.
ENTRIES = list(KIND)
ENTRY_Z = PROFILE['entryDepth'] + BACK
CORE = {'submain': (6.6, 4.9), 'cooking': (4.5, 3.3), 'power': (3.4, 2.8), 'light': (2.8, 2.3)}


def entry_x(circuit):
    return (ENTRIES.index(circuit) - (len(ENTRIES) - 1) / 2) * PROFILE['entryPitch']


# Links: y and z of the bar centre, then the first port and pitch along x.
BAR_Y, BAR_Z = 111.2, -11.0
NEUTRAL_BAR = dict(x0=-114.3, x1=-63.5, ports=5, first=-108.0, pitch=9.6)
EARTH_BAR = dict(x0=-54.0, x1=117.5, ports=17, first=-48.5, pitch=10.0)


def port_x(bar, index):
    return bar['first'] + bar['pitch'] * index


# Printed atlas: name -> (x, y, width, height) in pixels at 1x, with the physical size in
# millimetres that each rectangle covers.
SHEET = (2048, 1344)
PRINTS = {
    'face-main': ((0, 0, 400, 512), (16.7, 21.4)),
    'face-C10': ((408, 0, 400, 512), (16.7, 21.4)),
    'face-C16': ((816, 0, 400, 512), (16.7, 21.4)),
    'face-C20': ((1224, 0, 400, 512), (16.7, 21.4)),
    'face-C32': ((1632, 0, 400, 512), (16.7, 21.4)),
    'strip': ((0, 520, 2048, 136), (234, 15.5)),
    'schedule': ((0, 664, 896, 608), (190, 128.9)),
    'main-plate': ((904, 664, 384, 96), (40, 10)),
    'on': ((1296, 664, 224, 64), (9.4, 2.7)),
    'off': ((1528, 664, 224, 64), (9.4, 2.7)),
    'neutral-mark': ((1760, 664, 64, 64), (2.5, 2.5)),
    'caution': ((1560, 736, 150, 192), (8.2, 10.5)),
    'earth': ((1904, 736, 128, 128), (1, 1)),
    'test-key': ((1904, 872, 128, 128), (4.9, 4.9)),
    'rcd-note': ((904, 768, 640, 160), (70, 17.5)),
    'tags': ((904, 936, 640, 64), (80, 8)),
    'door-logo': ((904, 1008, 640, 104), (73, 11.9)),
    'maxbar': ((0, 1280, 2048, 56), (230, 6.3)),
}


def uv_rect(name):
    (x, y, w, h), _ = PRINTS[name]
    return x / SHEET[0], 1 - (y + h) / SHEET[1], (x + w) / SHEET[0], 1 - y / SHEET[1]
