import type { PortfolioStopId } from './portfolio-tour';

type Point = readonly [number, number, number];
export type HouseFraming = 'landscape' | 'square' | 'portrait';
export const HOUSE_ROUTE_FPS = 24;

/** Seek inside the frame so forward and reverse scrubbing select the same picture. */
export function houseFrameTime(progress: number, duration: number) {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  const lastFrame = Math.max(0, Math.round(duration * HOUSE_ROUTE_FPS) - 1);
  const bounded = Math.min(1, Math.max(0, progress));
  // Reuse the already decoded close-up throughout the inspection hold. Seeking
  // between identical source frames can flicker as the decoder changes keyframes.
  const at =
    bounded >= inspectionHold.start && bounded <= inspectionHold.end
      ? inspectionHold.start
      : bounded;
  const frame = Math.round(at * lastFrame);
  return Math.min(duration, (frame + 0.5) / HOUSE_ROUTE_FPS);
}

// The camera settles on the populated end of the rail after the escutcheon clears.
const breakerDetail = {
  position: [0.337, 1.664, 5.505],
  target: [0.014, 1.534, 5.382],
  fov: { landscape: 23, square: 29, portrait: 44 },
  boardOpen: 1,
} as const;

// Camera positions use the existing room's metre-based layout and exhibit locations.
// The same route drives the baked footage and the homepage's scroll chapters.
export const houseScrollStops: ReadonlyArray<{
  selector: string;
  location: string;
  exhibit?: PortfolioStopId;
  sectionProgress?: number;
  holdUntilNext?: boolean;
  project?: boolean;
  boardOpen?: number;
  fov?: Record<HouseFraming, number>;
  position: Point;
  target: Point;
}> = [
  {
    selector: '#immersive-hero',
    location: 'Switchboard',
    exhibit: 'wired-home',
    position: [0.5, 1.42, 6.63],
    target: [0, 1.5, 5.35],
  },
  {
    selector: '#switchboard-view',
    sectionProgress: 0,
    location: 'Switchboard',
    position: [0.63, 1.5, 5.48],
    target: [0.015, 1.53, 5.35],
    fov: { landscape: 46, square: 55, portrait: 65 },
  },
  {
    selector: '#switchboard-view',
    sectionProgress: 0.3,
    location: 'Inside the switchboard',
    position: [0.6, 1.53, 5.455],
    target: [0.015, 1.515, 5.35],
    fov: { landscape: 41, square: 43, portrait: 62 },
    boardOpen: 1,
  },
  {
    selector: '#switchboard-view',
    sectionProgress: 0.6,
    holdUntilNext: true,
    location: 'Inside the switchboard',
    ...breakerDetail,
  },
  {
    selector: '#switchboard-view',
    sectionProgress: 0.82,
    location: 'Inside the switchboard',
    ...breakerDetail,
  },
  {
    selector: '#selected-work',
    location: 'Kitchen',
    boardOpen: 1,
    position: [1.2, 1.46, 3.5],
    target: [3.3, 1.1, 0.4],
  },
  {
    selector: '[aria-labelledby="home-electrician-management-app"]',
    location: 'Dining table',
    exhibit: 'electrician-management-app',
    project: true,
    position: [5.5, 1.45, 3.9],
    target: [6.5, 0.82, 2.6],
  },
  {
    selector: '[aria-labelledby="home-perri-electrics"]',
    location: 'Lounge TV',
    exhibit: 'gallery',
    project: true,
    position: [4.45, 1.5, 5.68],
    target: [2.9, 1.2, 6.85],
  },
  {
    selector: '[aria-labelledby="home-zegamame-pokedex"]',
    location: 'Coffee table',
    exhibit: 'zegamame-pokedex',
    project: true,
    position: [4.05, 1.36, 5.58],
    target: [3.01, 0.54, 5.607],
  },
  {
    selector: '[aria-labelledby="home-contact-title"]',
    location: 'Lounge',
    exhibit: 'intro',
    position: [5.25, 1.55, 4.15],
    target: [3.45, 1.2, 6.85],
  },
];

const closedArrival = 0.9;
const openingStart = 0.1;

/** The camera and both covers stay still across the first board waypoint. */
export function atClosedBoardPose(progress: number) {
  const position = progress * (houseScrollStops.length - 1);
  return position >= closedArrival && position <= 1 + openingStart;
}

const holdIndex = houseScrollStops.findIndex((stop) => stop.holdUntilNext);
const inspectionHold = {
  start: holdIndex / (houseScrollStops.length - 1),
  end: (holdIndex + 1) / (houseScrollStops.length - 1),
};

function curve(
  a: number,
  b: number,
  c: number,
  d: number,
  t: number,
  startStill: boolean,
  endStill: boolean
) {
  const before = startStill ? 0 : (c - a) / 2;
  const after = endStill ? 0 : (d - b) / 2;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * b +
    (t3 - 2 * t2 + t) * before +
    (-2 * t3 + 3 * t2) * c +
    (t3 - t2) * after
  );
}

/** Map the actual document chapters to the matching camera stops in the rendered route. */
export function houseProgressAtScroll(scroll: number, anchors: readonly number[]) {
  if (anchors.length < 2 || scroll <= anchors[0]) return 0;
  for (let i = 1; i < anchors.length; i++) {
    if (scroll <= anchors[i]) {
      const span = anchors[i] - anchors[i - 1];
      const t = span > 0 ? (scroll - anchors[i - 1]) / span : 0;
      return (i - 1 + Math.max(0, Math.min(1, t))) / (anchors.length - 1);
    }
  }
  return 1;
}

export function sampleHouseRoute(progress: number, framing: HouseFraming = 'landscape') {
  const scaled = Math.max(0, Math.min(1, progress)) * (houseScrollStops.length - 1);
  const segment = Math.min(houseScrollStops.length - 2, Math.floor(scaled));
  // Let the camera settle on the closed door before it opens. Adjacent
  // presentation frames then share that pose on forward and reverse scrubs.
  const phase = scaled - segment;
  const t =
    segment === 0
      ? Math.min(1, phase / closedArrival)
      : segment === 1
        ? Math.max(0, (phase - openingStart) / (1 - openingStart))
        : phase;
  const points = [-1, 0, 1, 2].map(
    (offset) =>
      houseScrollStops[Math.max(0, Math.min(houseScrollStops.length - 1, segment + offset))]
  );
  const equalPosition = (a: number, b: number) =>
    points[a].position.every((value, axis) => value === points[b].position[axis]);
  const samePosition = equalPosition(1, 2);
  // Stop and restart with zero velocity beside the inspection hold, without changing the rest of the spline.
  const startStill = segment === 1 || samePosition || equalPosition(0, 1);
  const endStill = segment === 0 || samePosition || equalPosition(2, 3);
  const sample = (key: 'position' | 'target'): [number, number, number] =>
    [0, 1, 2].map((axis) =>
      curve(
        points[0][key][axis],
        points[1][key][axis],
        points[2][key][axis],
        points[3][key][axis],
        t,
        startStill,
        endStill
      )
    ) as [number, number, number];
  const position = samePosition
    ? ([...points[1].position] as [number, number, number])
    : sample('position');
  const direction = (index: number) => {
    const stop = houseScrollStops[index];
    const [x, y, z] = stop.target.map((value, axis) => value - stop.position[axis]);
    return { yaw: Math.atan2(x, z), pitch: Math.atan2(y, Math.hypot(x, z)) };
  };
  const a = direction(segment);
  const b = direction(segment + 1);
  const turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
  const eased = t * t * (3 - 2 * t);
  const yaw = a.yaw + turn * eased;
  const pitch = a.pitch + (b.pitch - a.pitch) * eased;
  // Interpolate viewing direction separately so crossing focal points cannot tip the camera at the floor.
  const target: [number, number, number] = [
    position[0] + Math.sin(yaw) * Math.cos(pitch),
    position[1] + Math.sin(pitch),
    position[2] + Math.cos(yaw) * Math.cos(pitch),
  ];
  const startFov = points[1].fov?.[framing] ?? 68;
  const endFov = points[2].fov?.[framing] ?? 68;
  const fov = startFov + (endFov - startFov) * eased;
  const boardOpen =
    (points[1].boardOpen ?? 0) + ((points[2].boardOpen ?? 0) - (points[1].boardOpen ?? 0)) * eased;
  return { position, target, fov, boardOpen };
}
