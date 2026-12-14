import { describe, expect, it } from 'vitest';
import {
  HOUSE_FRAME_COUNT,
  HOUSE_ROUTE_FPS,
  atClosedBoardPose,
  filmProjects,
  houseFilmPosition,
  houseFilmSource,
  houseFrameAt,
  houseFrameSeconds,
  houseProgressThroughHolds,
  houseScrollStops,
  houseStillSource,
  houseStopFrames,
  sampleHouseFrame,
  type HouseFraming,
} from './house-scroll-route';
import { featuredProjects } from './portfolio-projects';

const framings: HouseFraming[] = ['portrait', 'square', 'landscape'];
const segments = houseScrollStops.length - 1;

describe('the house film route', () => {
  it('matches each scene to its project even if the catalogue changes order or grows', () => {
    const added = { ...featuredProjects[0], slug: 'another-case-study' };
    const scenes = filmProjects([added, ...featuredProjects].reverse());
    expect(scenes.map(({ project, stop }) => [stop.id, project.slug, stop.exhibit])).toEqual([
      ['dining', 'electrician-management-app', 'electrician-management-app'],
      ['lounge-tv', 'perri-electrics', 'gallery'],
      ['coffee-table', 'zegamame-pokedex', 'zegamame-pokedex'],
    ]);
    for (const { project, stop } of scenes) {
      expect(stop.selector).toBe(`[aria-labelledby="home-${project.slug}"]`);
    }
    expect(() =>
      filmProjects(featuredProjects.filter((p) => p.slug !== 'perri-electrics'))
    ).toThrow(/lounge-tv.*perri-electrics/);
  });

  it('shows each chapter’s rendered stop exactly when the page reaches it', () => {
    houseScrollStops.forEach((_, index) => {
      expect(houseFrameAt(index / segments)).toBe(houseStopFrames[index]);
      expect(houseFilmPosition(houseStopFrames[index])).toBe(index);
    });
    expect(houseStopFrames.at(-1)).toBe(HOUSE_FRAME_COUNT - 1);
    expect(houseFrameAt(-1)).toBe(0);
    expect(houseFrameAt(2)).toBe(HOUSE_FRAME_COUNT - 1);
  });

  it('seeks to the centre of a rendered frame, including at both ends', () => {
    const duration = HOUSE_FRAME_COUNT / HOUSE_ROUTE_FPS;
    for (const frame of [0, 124, HOUSE_FRAME_COUNT - 1]) {
      expect(houseFrameSeconds(frame, duration) * HOUSE_ROUTE_FPS).toBeCloseTo(frame + 0.5);
    }
    // A gliding camera lies between frames and still selects one whole picture.
    expect(houseFrameSeconds(41.4, duration) * HOUSE_ROUTE_FPS).toBeCloseTo(41.5);
    expect(houseFrameSeconds(9000, duration)).toBe(duration);
  });

  it('keeps one picture while the board is closed, from either direction', () => {
    const held = houseFrameAt(1 / segments);
    for (const position of [0.9, 0.97, 1, 1.05, 1.08]) {
      expect(atClosedBoardPose(position / segments)).toBe(true);
      expect(houseFrameAt(position / segments)).toBe(held);
    }
    expect(atClosedBoardPose(0.85 / segments)).toBe(false);
    expect(houseFrameAt(1.2 / segments)).toBeGreaterThan(held);
  });

  it('rests while a chapter is read and travels between chapters', () => {
    const holds = [
      { arrive: 0, depart: 0 },
      { arrive: 800, depart: 800 },
      { arrive: 2000, depart: 2600 },
      { arrive: 3400, depart: 4000 },
    ];
    expect(houseProgressThroughHolds(-20, holds)).toBe(0);
    expect(houseProgressThroughHolds(400, holds)).toBeCloseTo(0.5 / 3);
    expect(houseProgressThroughHolds(800, holds)).toBeCloseTo(1 / 3);
    for (const scroll of [2000, 2300, 2600])
      expect(houseProgressThroughHolds(scroll, holds)).toBeCloseTo(2 / 3);
    expect(houseProgressThroughHolds(3000, holds)).toBeCloseTo(2.5 / 3);
    expect(houseProgressThroughHolds(9000, holds)).toBe(1);
    let previous = 0;
    for (let scroll = 0; scroll <= 4200; scroll += 25) {
      const progress = houseProgressThroughHolds(scroll, holds);
      expect(progress).toBeGreaterThanOrEqual(previous);
      previous = progress;
    }
  });

  it('arrives at every stop on the camera set for that framing', () => {
    for (const framing of framings) {
      houseScrollStops.forEach((stop, index) => {
        const view = stop.view[framing];
        const pose = sampleHouseFrame(houseStopFrames[index], framing);
        pose.position.forEach((value, axis) => expect(value).toBeCloseTo(view.position[axis]));
        const direction = view.target.map((value, axis) => value - view.position[axis]);
        const length = Math.hypot(...direction);
        pose.target.forEach((value, axis) =>
          expect(value - pose.position[axis]).toBeCloseTo(direction[axis] / length)
        );
        expect(pose.fov).toBeCloseTo(view.fov);
      });
    }
  });

  it('opens the board before the camera moves in on it', () => {
    const at = (id: string) =>
      houseStopFrames[houseScrollStops.findIndex((stop) => stop.id === id)];
    expect(sampleHouseFrame(at('closed-board')).board).toEqual({ door: 0, cover: 0 });
    const opening = sampleHouseFrame((at('closed-board') + at('open-board')) / 2).board;
    expect(opening.door).toBeGreaterThan(0);
    expect(opening.door).toBeLessThan(1);
    expect(sampleHouseFrame(at('open-board')).board).toEqual({ door: 1, cover: 1 });
    for (const framing of framings) {
      const whole = sampleHouseFrame(at('open-board'), framing);
      const detail = sampleHouseFrame(at('main-switch'), framing);
      expect(detail.position[0]).toBeLessThan(whole.position[0]);
      expect(detail.board).toEqual({ door: 1, cover: 1 });
    }
  });

  it('never jumps or whips between neighbouring frames', () => {
    for (const framing of framings) {
      let previous = sampleHouseFrame(0, framing);
      for (let frame = 1; frame < HOUSE_FRAME_COUNT; frame++) {
        const pose = sampleHouseFrame(frame, framing);
        const direction = pose.target.map((value, axis) => value - pose.position[axis]);
        expect(Math.hypot(...direction)).toBeCloseTo(1);
        expect(
          Math.hypot(...pose.position.map((value, axis) => value - previous.position[axis]))
        ).toBeLessThan(0.25);
        const before = previous.target.map((value, axis) => value - previous.position[axis]);
        expect(
          direction.reduce((dot, value, axis) => dot + value * before[axis], 0)
        ).toBeGreaterThan(0.99);
        previous = pose;
      }
    }
  });

  it('names the film and the matching still for each framing', () => {
    expect(houseFilmSource('portrait')).toMatch(/^\/videos\/house-film-portrait\.mp4\?v=\d+$/);
    expect(houseStillSource('square', 'dining')).toBe('/images/house-film/square-dining.webp');
  });
});
