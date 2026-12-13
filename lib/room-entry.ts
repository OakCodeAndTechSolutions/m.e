import { houseScrollStops, type HouseFraming } from './house-scroll-route';
import type { PortfolioStopId } from './portfolio-tour';

/** Width over height of each film framing, and the widest screen that uses it. */
const FRAMINGS: { framing: HouseFraming; aspect: number; upTo: number }[] = [
  { framing: 'portrait', aspect: 1 / 2, upTo: 3 / 4 },
  { framing: 'square', aspect: 1, upTo: 7 / 5 },
  { framing: 'landscape', aspect: 16 / 9, upTo: Infinity },
];

/** The film picture a visitor is looking at when they step into the room. */
export function entryFilmStop(stop?: PortfolioStopId) {
  if (stop === 'wired-home') return 'closed-board';
  return houseScrollStops.find(({ exhibit }) => stop && exhibit === stop)?.id ?? 'lit-house';
}

/**
 * That picture's camera, allowing for the sides or the top and bottom that `object-fit: cover`
 * trims on this screen, so the live room lines up with the still it replaces.
 */
export function entryFilmView(stop: PortfolioStopId | undefined, aspect: number) {
  const { framing, aspect: film } = FRAMINGS.find(({ upTo }) => aspect <= upTo)!;
  const { position, target, fov } = houseScrollStops.find(({ id }) => id === entryFilmStop(stop))!
    .view[framing];
  const half = Math.tan((fov * Math.PI) / 360) * Math.min(1, film / aspect);
  return { position, target, fov: (Math.atan(half) * 360) / Math.PI };
}
