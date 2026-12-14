import type { FeaturedProject } from './portfolio-projects';
import type { PortfolioStopId } from './portfolio-tour';

type Point = readonly [number, number, number];
export type HouseFraming = 'portrait' | 'square' | 'landscape';
type View = { position: Point; target: Point; fov: number };
type BoardPose = {
  /** 0 closed, 1 folded back. */
  door: number;
  /** 0 fitted, 1 lifted off beside the enclosure. */
  cover: number;
};

export type HouseStop = {
  id: string;
  /** Page section whose arrival this picture belongs to. */
  selector: string;
  sectionProgress?: number;
  location: string;
  exhibit?: PortfolioStopId;
  projectSlug?: FeaturedProject['slug'];
  /** Pass through this view at speed instead of settling on it. */
  flow?: boolean;
  /** Radians the camera raises its gaze mid-move, so it crosses the room and not the floor. */
  glance?: Partial<Record<HouseFraming, number>>;
  /** Rendered frames between the previous stop and this one. */
  frames: number;
  board: BoardPose;
  /** Phones come first: each framing has its own camera, not a crop of another. */
  view: Record<HouseFraming, View>;
};

export const HOUSE_ROUTE_FPS = 24;

const CLOSED: BoardPose = { door: 0, cover: 0 };
const OPEN: BoardPose = { door: 1, cover: 1 };

/** The project on the page and the destination inside the house can differ. */
function projectChapter(projectSlug: FeaturedProject['slug'], exhibit: PortfolioStopId) {
  return { projectSlug, exhibit, selector: `[aria-labelledby="home-${projectSlug}"]` };
}

/**
 * One continuous camera move through the house, in the room's metres. The Cycles film,
 * the homepage scroll and the walkthrough's entry cameras all read these stops.
 * The board wall is x = 0, the kitchen is z = 0 and the window is x = 8.4.
 */
export const houseScrollStops: readonly HouseStop[] = [
  {
    id: 'last-light',
    selector: '#immersive-hero',
    location: 'Switchboard',
    exhibit: 'wired-home',
    frames: 0,
    board: CLOSED,
    view: {
      portrait: { position: [1.23, 1.43, 5.81], target: [0, 1.24, 5.33], fov: 48 },
      square: { position: [1.12, 1.44, 5.92], target: [0, 1.31, 5.41], fov: 45 },
      landscape: { position: [1.01, 1.45, 5.97], target: [0, 1.46, 5.7], fov: 38 },
    },
  },
  {
    id: 'closed-board',
    selector: '#switchboard-view',
    sectionProgress: 0,
    location: 'Switchboard',
    frames: 30,
    board: CLOSED,
    view: {
      portrait: { position: [1.06, 1.49, 5.49], target: [0, 1.45, 5.345], fov: 52 },
      square: { position: [0.72, 1.49, 5.46], target: [0, 1.485, 5.345], fov: 46 },
      landscape: { position: [0.74, 1.49, 5.5], target: [0, 1.49, 5.345], fov: 40 },
    },
  },
  {
    id: 'open-board',
    selector: '#switchboard-view',
    sectionProgress: 0.34,
    location: 'Inside the switchboard',
    frames: 54,
    board: OPEN,
    view: {
      portrait: { position: [0.98, 1.51, 5.39], target: [0, 1.45, 5.348], fov: 50 },
      square: { position: [0.58, 1.5, 5.39], target: [0, 1.49, 5.348], fov: 44 },
      landscape: { position: [0.6, 1.5, 5.4], target: [0, 1.495, 5.348], fov: 38 },
    },
  },
  {
    id: 'breakers',
    selector: '#switchboard-view',
    sectionProgress: 0.6,
    location: 'Inside the switchboard',
    flow: true,
    frames: 36,
    board: OPEN,
    view: {
      portrait: { position: [0.262, 1.565, 5.245], target: [0.005, 1.496, 5.312], fov: 44 },
      square: { position: [0.25, 1.562, 5.25], target: [0.005, 1.498, 5.315], fov: 34 },
      landscape: { position: [0.25, 1.56, 5.25], target: [0.005, 1.5, 5.32], fov: 28 },
    },
  },
  {
    id: 'main-switch',
    selector: '#switchboard-view',
    sectionProgress: 0.86,
    location: 'Inside the switchboard',
    frames: 42,
    board: OPEN,
    view: {
      portrait: { position: [0.25, 1.555, 5.49], target: [0.005, 1.492, 5.437], fov: 40 },
      square: { position: [0.24, 1.55, 5.49], target: [0.005, 1.494, 5.43], fov: 32 },
      landscape: { position: [0.24, 1.55, 5.49], target: [0.005, 1.495, 5.415], fov: 26 },
    },
  },
  {
    id: 'lit-house',
    selector: '#selected-work',
    location: 'Kitchen',
    frames: 64,
    board: OPEN,
    view: {
      portrait: { position: [0.95, 1.52, 6.2], target: [3.45, 0.42, 1.1], fov: 72 },
      square: { position: [0.8, 1.5, 6.2], target: [3.5, 1.06, 1.3], fov: 62 },
      landscape: { position: [0.62, 1.5, 6.3], target: [3.3, 1.02, 1.6], fov: 54 },
    },
  },
  {
    id: 'dining',
    glance: { portrait: 0.3, square: 0.16, landscape: 0.1 },
    ...projectChapter('electrician-management-app', 'electrician-management-app'),
    location: 'Dining table',
    frames: 46,
    board: OPEN,
    view: {
      portrait: { position: [6.04, 1.42, 3.2], target: [6.44, 0.55, 2.7], fov: 48 },
      square: { position: [6.02, 1.22, 3.06], target: [6.5, 0.69, 2.575], fov: 40 },
      landscape: { position: [5.98, 1.2, 3.12], target: [6.42, 0.735, 2.69], fov: 38 },
    },
  },
  {
    id: 'lounge-tv',
    glance: { portrait: 0.3, square: 0.26, landscape: 0.26 },
    ...projectChapter('perri-electrics', 'gallery'),
    location: 'Lounge TV',
    frames: 48,
    board: OPEN,
    view: {
      portrait: { position: [3.08, 1.28, 3.98], target: [2.92, 0.42, 6.86], fov: 62 },
      square: { position: [3.2, 1.16, 4.75], target: [2.93, 0.82, 6.86], fov: 50 },
      landscape: { position: [3.34, 1.14, 4.75], target: [3.3, 0.9, 6.86], fov: 42 },
    },
  },
  {
    id: 'coffee-table',
    ...projectChapter('zegamame-pokedex', 'zegamame-pokedex'),
    location: 'Coffee table',
    frames: 34,
    board: OPEN,
    view: {
      portrait: { position: [3.38, 1.03, 5.03], target: [3.02, 0.24, 5.55], fov: 48 },
      square: { position: [3.38, 0.88, 5.1], target: [3.0, 0.365, 5.62], fov: 38 },
      landscape: { position: [3.4, 0.84, 5.12], target: [3.1, 0.4, 5.72], fov: 36 },
    },
  },
  {
    id: 'evening',
    glance: { portrait: 0.12, square: 0.06, landscape: 0.04 },
    selector: '[aria-labelledby="home-contact-title"]',
    location: 'Lounge',
    exhibit: 'intro',
    frames: 46,
    board: OPEN,
    view: {
      portrait: { position: [7.35, 1.5, 1.15], target: [0.9, 0.72, 5.75], fov: 60 },
      square: { position: [6.6, 1.5, 0.95], target: [0.9, 0.95, 5.45], fov: 56 },
      landscape: { position: [6.25, 1.5, 0.95], target: [0.9, 0.98, 5.35], fov: 50 },
    },
  },
];

/** Only stories with a filmed stop appear in the scroll sequence, in camera order. */
export function filmProjects(projects: readonly FeaturedProject[]) {
  return houseScrollStops.flatMap((stop) => {
    if (!stop.projectSlug) return [];
    const project = projects.find(({ slug }) => slug === stop.projectSlug);
    if (!project)
      throw new Error(`Missing project for the ${stop.id} film stop: ${stop.projectSlug}`);
    return [{ stop, project }];
  });
}

const segments = houseScrollStops.length - 1;
/** First frame belonging to each stop. */
export const houseStopFrames: readonly number[] = houseScrollStops.reduce<number[]>(
  (starts, stop, index) => [...starts, (starts[index - 1] ?? 0) + stop.frames],
  []
);
export const HOUSE_FRAME_COUNT = houseStopFrames[segments] + 1;

// The camera settles on the closed door before it opens, and the same decoded picture
// is kept across that pause so forward and reverse scrubs cannot flicker.
const closedArrival = 0.9;
const openingStart = 0.08;

export function atClosedBoardPose(progress: number) {
  const position = progress * segments;
  return position >= closedArrival && position <= 1 + openingStart;
}

function paced(segment: number, phase: number) {
  if (segment === 0) return Math.min(1, phase / closedArrival);
  if (segment === 1) return Math.max(0, (phase - openingStart) / (1 - openingStart));
  return phase;
}

/** Page progress treats every chapter equally; the film spends more frames on longer moves. */
export function houseFrameAt(progress: number) {
  const scaled = Math.max(0, Math.min(1, progress)) * segments;
  const segment = Math.min(segments - 1, Math.floor(scaled));
  const start = houseStopFrames[segment];
  return Math.round(
    start + (houseStopFrames[segment + 1] - start) * paced(segment, scaled - segment)
  );
}

function hermite(a: number, b: number, c: number, d: number, t: number, rest: boolean[]) {
  const before = rest[0] ? 0 : (c - a) / 2;
  const after = rest[1] ? 0 : (d - b) / 2;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * b +
    (t3 - 2 * t2 + t) * before +
    (-2 * t3 + 3 * t2) * c +
    (t3 - t2) * after
  );
}

/** The camera and mechanism at one rendered frame. */
export function sampleHouseFrame(frame: number, framing: HouseFraming = 'portrait') {
  const at = Math.max(0, Math.min(HOUSE_FRAME_COUNT - 1, frame));
  let segment = 0;
  while (segment < segments - 1 && at >= houseStopFrames[segment + 1]) segment++;
  const span = houseStopFrames[segment + 1] - houseStopFrames[segment];
  const t = (at - houseStopFrames[segment]) / span;
  const stops = [-1, 0, 1, 2].map(
    (offset) => houseScrollStops[Math.max(0, Math.min(segments, segment + offset))]
  );
  const views = stops.map((stop) => stop.view[framing]);
  const rest = [!stops[1].flow, !stops[2].flow];
  const blend = (pick: (index: number) => number) =>
    hermite(pick(0), pick(1), pick(2), pick(3), t, rest);

  const position = [0, 1, 2].map((axis) => blend((i) => views[i].position[axis])) as [
    number,
    number,
    number,
  ];
  // Interpolate the viewing direction, so crossing focal points cannot tip the camera at the floor.
  const angles = views.map(({ position: eye, target }) => {
    const [x, y, z] = target.map((value, axis) => value - eye[axis]);
    return { yaw: Math.atan2(x, z), pitch: Math.atan2(y, Math.hypot(x, z)) };
  });
  for (const i of [0, 2, 3]) {
    const turn = angles[i].yaw - angles[1].yaw;
    angles[i].yaw = angles[1].yaw + Math.atan2(Math.sin(turn), Math.cos(turn));
  }
  const yaw = blend((i) => angles[i].yaw);
  const pitch =
    blend((i) => angles[i].pitch) + (stops[2].glance?.[framing] ?? 0) * Math.sin(Math.PI * t) ** 2;
  const eased = t * t * (3 - 2 * t);
  const mix = (a: number, b: number) => a + (b - a) * eased;
  return {
    position,
    target: [
      position[0] + Math.sin(yaw) * Math.cos(pitch),
      position[1] + Math.sin(pitch),
      position[2] + Math.cos(yaw) * Math.cos(pitch),
    ] as [number, number, number],
    fov: blend((i) => views[i].fov),
    segment,
    phase: t,
    board: {
      door: mix(stops[1].board.door, stops[2].board.door),
      cover: mix(stops[1].board.cover, stops[2].board.cover),
    },
  };
}

/** Where the page holds one picture: it arrives at the stop and later leaves it. */
export type HouseHold = { arrive: number; depart: number };

/** Map the page's scroll to the route, with the camera resting while a chapter is being read. */
export function houseProgressThroughHolds(scroll: number, holds: readonly HouseHold[]) {
  if (holds.length < 2 || scroll <= holds[0].depart) return 0;
  const last = holds.length - 1;
  for (let i = 1; i <= last; i++) {
    if (scroll < holds[i].arrive) {
      const from = holds[i - 1].depart;
      return (i - 1 + (scroll - from) / (holds[i].arrive - from)) / last;
    }
    if (scroll <= holds[i].depart) return i / last;
  }
  return 1;
}

/** Stop index plus the camera's travel towards the next stop, as the film's lighting is timed. */
export function houseFilmPosition(frame: number) {
  const at = Math.max(0, Math.min(HOUSE_FRAME_COUNT - 1, frame));
  let segment = 0;
  while (segment < segments - 1 && at >= houseStopFrames[segment + 1]) segment++;
  const start = houseStopFrames[segment];
  return segment + (at - start) / (houseStopFrames[segment + 1] - start);
}

/** Seek inside the frame so forward and reverse scrubbing select the same picture. */
export function houseFrameSeconds(frame: number, duration: number) {
  return Math.min(Math.max(0, duration), (Math.round(frame) + 0.5) / HOUSE_ROUTE_FPS);
}

/** The same breakpoints select a film, its stills and the matching layout. */
export const houseFramingMedia = {
  portrait: '(max-aspect-ratio: 3/4)',
  square: '(max-aspect-ratio: 7/5)',
} as const;

export const houseFilmSource = (framing: HouseFraming) => `/videos/house-film-${framing}.mp4?v=3`;
export const houseStillSource = (framing: HouseFraming, stop: string) =>
  `/images/house-film/${framing}-${stop}.webp`;
