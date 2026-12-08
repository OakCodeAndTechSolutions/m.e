import {
  BAR_PORTS,
  CIRCUITS,
  LINK_TILT,
  ROOM_CIRCUIT_IDS,
  earthBarTerminal,
  mainTerminal,
  moduleBottomNeutralTerminal,
  moduleBottomTerminal,
  moduleNeutralTerminal,
  moduleTopTerminal,
  neutralBarTerminal,
  rcboX,
  type Vec3,
} from '../circuit-data';
import { BOARD_METRES_PER_UNIT, DIN, MM } from '../din';
import { BOARD_CABLE_ENTRIES, CABLE_SIZE, boardCableEntry, type CableKind } from './board-cables';

// Between the rear tray and the DIN rail, clear of the rail brackets at each end.
const DRESS_PLANE = -0.252;

export const COMB_FEED = {
  active: [rcboX(0) - 0.09, DIN.height / 2 + 0.074, moduleTopTerminal(rcboX(0))[2] + 0.04] as Vec3,
  neutral: [
    rcboX(0) + 0.03,
    DIN.height / 2 + 0.073,
    moduleNeutralTerminal(rcboX(0))[2] - 0.047,
  ] as Vec3,
};
export const ENCLOSURE_BOND: Vec3 = [1.07, 0.82, -0.275];

type Core = {
  kind: 'active' | 'neutral' | 'earth';
  diameter: number;
  points: Vec3[];
};

type Loom = {
  circuitId: string;
  kind: CableKind;
  jacket: Vec3[];
  cores: Core[];
};

function wire(kind: Core['kind'], diameterMm: number, points: Vec3[]): Core {
  return { kind, diameter: diameterMm * MM, points };
}

/** One flat sheath across the enclosure entry, then a short kick toward the back. */
function jacket(circuitId: string, drop: number): Vec3[] {
  const [x, y, z] = boardCableEntry(circuitId);
  return [
    [x, y - 0.001, z],
    [x, y - 0.106, z],
    [x, y - drop + 0.1, DRESS_PLANE],
    [x, y - drop, DRESS_PLANE],
  ];
}

function insideTerminal(at: Vec3, side: 1 | -1): Vec3 {
  return [at[0], at[1] - side * 2.5 * MM, at[2]];
}

function belowLink(at: Vec3, mm: number): Vec3 {
  return [at[0], at[1] - Math.sin(LINK_TILT) * mm * MM, at[2] + Math.cos(LINK_TILT) * mm * MM];
}

/** Cores emerge side by side across the long axis of the flat jacket. */
function breakout(end: Vec3, kind: CableKind, lane: -1 | 0 | 1): Vec3 {
  return [
    end[0] + lane * (CABLE_SIZE[kind].w / BOARD_METRES_PER_UNIT) * 0.27,
    end[1] + 0.018,
    end[2],
  ];
}

function submain(): Loom {
  const sleeve = jacket('submain', 0.34);
  const cut = sleeve.at(-1)!;
  const line = mainTerminal(1);
  const neutral = neutralBarTerminal(0);
  const earth = earthBarTerminal(0);
  return {
    circuitId: 'submain',
    kind: 'submain',
    jacket: sleeve,
    cores: [
      wire('active', 6.1, [
        breakout(cut, 'submain', -1),
        [-1.105, 1.1, DRESS_PLANE],
        [-1.105, 0.79, 0.06],
        [line[0], 0.62, line[2]],
        insideTerminal(line, 1),
      ]),
      wire('neutral', 6.1, [
        breakout(cut, 'submain', 0),
        [cut[0], 1.2, DRESS_PLANE],
        [neutral[0] - 0.09, 0.86, DRESS_PLANE],
        [neutral[0], 0.83, -0.095],
        belowLink(neutral, 9),
        neutral,
      ]),
      wire('earth', 4.5, [
        breakout(cut, 'submain', 1),
        [cut[0] + 0.07, 1.24, DRESS_PLANE],
        [earth[0] - 0.14, 0.82, DRESS_PLANE],
        [earth[0] - 0.025, 0.79, -0.095],
        belowLink(earth, 9),
        earth,
      ]),
    ],
  };
}

const CORE_DIAMETER = {
  light: [2.65, 2.15],
  power: [3.3, 2.65],
  cooking: [4.45, 3.1],
} as const;

// Millimetres from the centreline and below the device. The outer pairs sweep
// furthest under the row, leaving the shorter inner pairs room to turn.
const SIDE_RUNS: Record<string, readonly [lane: number, drop: number]> = {
  'hot-plates': [-129, 21],
  'wall-oven': [-138, 30],
  'power-1': [-145, 42],
  'power-2': [148, 46],
  'light-1': [141.7, 33],
  'light-2': [136, 25],
  fridge: [129.6, 17],
};

/** Sample a hand-formed bend, retaining the straight tangents at both ends. */
function bend(start: Vec3, first: Vec3, second: Vec3, end: Vec3): Vec3[] {
  return Array.from({ length: 7 }, (_, index) => {
    const t = (index + 1) / 7;
    const s = 1 - t;
    const axis = (i: number) =>
      s ** 3 * start[i] + 3 * s * s * t * first[i] + 3 * s * t * t * second[i] + t ** 3 * end[i];
    return [axis(0), axis(1), axis(2)];
  });
}

function outgoing(): Loom[] {
  return CIRCUITS.filter((c) => ROOM_CIRCUIT_IDS.has(c.id)).map((c, i) => {
    const entry = BOARD_CABLE_ENTRIES.find((e) => e.circuitId === c.id);
    if (!entry || entry.kind === 'submain') throw new Error('Missing outgoing jacket for ' + c.id);
    const { kind } = entry;
    const sleeve = jacket(c.id, 0.295 + (i % 2) * 0.018);
    const cut = sleeve.at(-1)!;
    const x = rcboX(c.index);
    const [diameter, earthDiameter] = CORE_DIAMETER[kind];
    const earth = earthBarTerminal(i + 1);

    const [laneMm, dropMm] = SIDE_RUNS[c.id];
    const tail = (core: 'active' | 'neutral', at: Vec3, order: -1 | 1): Core => {
      const start = breakout(cut, kind, order);
      const [tx, ty, tz] = at;
      const side = Math.sign(laneMm);
      const lane = (laneMm - order * diameter * 0.52) * MM;
      const low = ty - (dropMm - side * order * diameter * 0.52) * MM;
      const sweep = tx - lane;
      const descent: Vec3 = [lane, ty + 0.04, DRESS_PLANE];
      const mid: Vec3 = [lane + sweep * 0.55, low, (DRESS_PLANE + tz) / 2];
      const upturn: Vec3 = [tx, ty - 0.048, tz];
      return wire(core, diameter, [
        start,
        [start[0] + side * 0.035, cut[1] - 0.073, DRESS_PLANE],
        [lane, 0.89, DRESS_PLANE],
        descent,
        ...bend(descent, [lane, low, DRESS_PLANE], [lane + sweep * 0.22, low, mid[2] - 0.07], mid),
        ...bend(mid, [lane + sweep * 0.88, low, mid[2] + 0.07], [tx, low, tz], upturn),
        insideTerminal(at, -1),
      ]);
    };

    return {
      circuitId: c.id,
      kind,
      jacket: sleeve,
      cores: [
        tail('active', moduleBottomTerminal(x), 1),
        tail('neutral', moduleBottomNeutralTerminal(x), -1),
        wire('earth', earthDiameter, [
          breakout(cut, kind, 0),
          [cut[0], cut[1] - 0.06, DRESS_PLANE],
          [earth[0] + (cut[0] - earth[0]) * 0.32, 0.92, DRESS_PLANE],
          [earth[0], 0.845 - (i % 3) * 0.017, -0.12],
          belowLink(earth, 8),
          earth,
        ]),
      ],
    };
  });
}

/** All jacket ends, terminal points and distinct conductor runs for the cutaway. */
export function buildWirePaths() {
  const source = submain();
  const circuits = outgoing();
  const mainOut = mainTerminal(-1);
  const neutral = neutralBarTerminal(1);
  const bond = earthBarTerminal(BAR_PORTS.earth - 1);
  const activeFeed = COMB_FEED.active;
  const neutralFeed = COMB_FEED.neutral;

  return {
    source,
    circuits,
    links: [
      wire('active', 6.1, [
        insideTerminal(mainOut, -1),
        [mainOut[0], mainOut[1] - 0.125, mainOut[2]],
        [-1.17, -0.62, 0.33],
        [-1.17, 0.35, 0.33],
        [-1.1, 0.57, 0.36],
        [activeFeed[0], activeFeed[1] + 0.075, activeFeed[2] + 0.045],
        activeFeed,
      ]),
      wire('neutral', 6.1, [
        neutral,
        belowLink(neutral, 11),
        [neutralFeed[0] + 0.14, 0.84, 0.17],
        [neutralFeed[0], 0.66, neutralFeed[2] + 0.065],
        neutralFeed,
      ]),
      wire('earth', 3.3, [bond, belowLink(bond, 10), [1.13, 0.875, -0.095], ENCLOSURE_BOND]),
    ],
  };
}
