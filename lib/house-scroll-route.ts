import type { PortfolioStopId } from './portfolio-tour';

type Point = readonly [number, number, number];

// Camera positions use the existing room's metre-based layout and exhibit locations.
// The same route drives the baked footage and the homepage's scroll chapters.
export const houseScrollStops: ReadonlyArray<{
  selector: string;
  location: string;
  exhibit?: PortfolioStopId;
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
    selector: '#selected-work',
    location: 'Kitchen',
    position: [1.2, 1.46, 3.5],
    target: [3.3, 1.1, 0.4],
  },
  {
    selector: '[aria-labelledby="home-electrician-management-app"]',
    location: 'Dining table',
    exhibit: 'electrician-management-app',
    position: [5.5, 1.45, 3.9],
    target: [6.5, 0.82, 2.6],
  },
  {
    selector: '[aria-labelledby="home-perri-electrics"]',
    location: 'Lounge TV',
    exhibit: 'gallery',
    position: [4.45, 1.5, 5.68],
    target: [2.9, 1.2, 6.85],
  },
  {
    selector: '[aria-labelledby="home-zegamame-pokedex"]',
    location: 'Coffee table',
    exhibit: 'zegamame-pokedex',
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

function curve(a: number, b: number, c: number, d: number, t: number) {
  return (
    0.5 *
    (2 * b +
      (-a + c) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (-a + 3 * b - 3 * c + d) * t * t * t)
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

export function sampleHouseRoute(progress: number) {
  const scaled = Math.max(0, Math.min(1, progress)) * (houseScrollStops.length - 1);
  const segment = Math.min(houseScrollStops.length - 2, Math.floor(scaled));
  const t = scaled - segment;
  const points = [-1, 0, 1, 2].map(
    (offset) =>
      houseScrollStops[Math.max(0, Math.min(houseScrollStops.length - 1, segment + offset))]
  );
  const sample = (key: 'position' | 'target'): [number, number, number] =>
    [0, 1, 2].map((axis) =>
      curve(
        points[0][key][axis],
        points[1][key][axis],
        points[2][key][axis],
        points[3][key][axis],
        t
      )
    ) as [number, number, number];
  const position = sample('position');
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
  return { position, target, fov: 68 };
}
