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

MAIN_X = -108.0
# id, schedule description, short label lines, rating, conductor size, in service
CIRCUITS = [
    ('hot-plates', 'Induction cooktop', ('INDUCTION',), 'C32', '6.0', True),
    ('wall-oven', 'Oven', ('OVEN',), 'C16', '2.5', True),
    ('heat-bank', 'Spare', ('SPARE',), 'C20', '', False),
    ('power-1', 'Kitchen power', ('KITCHEN', 'POWER'), 'C20', '2.5', True),
    ('power-2', 'Lounge power', ('LOUNGE', 'POWER'), 'C20', '2.5', True),
    ('power-3', 'Spare', ('SPARE',), 'C16', '', False),
    ('power-4', 'Spare', ('SPARE',), 'C16', '', False),
    ('light-1', 'Kitchen lighting', ('KITCHEN', 'LIGHTS'), 'C10', '1.5', True),
    ('light-2', 'Lounge lighting', ('LOUNGE', 'LIGHTS'), 'C10', '1.5', True),
    ('light-3', 'Spare', ('SPARE',), 'C10', '', False),
    ('fridge', 'Refrigerator', ('FRIDGE',), 'C16', '2.5', True),
    ('ac', 'Spare', ('SPARE',), 'C20', '', False),
]


CATALOGUE = {'main': 'MX9MS163', 'C10': 'MX9R3110', 'C16': 'MX9R3116', 'C20': 'MX9R3120', 'C32': 'MX9R3132'}


def pole_x(index):
    return MAIN_X + PITCH * (index + 1)


# Entries across the top, left to right, opposite the drilled holes in the wall frame.
ENTRIES = ['submain', 'hot-plates', 'wall-oven', 'power-1', 'power-2', 'light-1', 'light-2', 'fridge']
ENTRY_Z = 45 + BACK
SHEATH = {'submain': (20.5, 9.8), 'cooking': (13.8, 6.8), 'power': (10.5, 5.8), 'light': (9, 5.2)}
KIND = {'submain': 'submain', 'hot-plates': 'cooking', 'wall-oven': 'power', 'power-1': 'power',
        'power-2': 'power', 'light-1': 'light', 'light-2': 'light', 'fridge': 'power'}
CORE = {'submain': (6.6, 4.9), 'cooking': (4.5, 3.3), 'power': (3.4, 2.8), 'light': (2.8, 2.3)}


def entry_x(circuit):
    return -112 + 32 * ENTRIES.index(circuit)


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
    'paddle-green': ((1560, 736, 336, 96), (13.2, 3.77)),
    'paddle-red': ((1560, 840, 336, 96), (13.2, 3.77)),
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
