import { describe, expect, it } from 'vitest';
import {
  HOUSE_ROUTE_FPS,
  houseFrameTime,
  houseProgressAtScroll,
  houseScrollStops,
  sampleHouseRoute,
} from './house-scroll-route';

describe('the house scroll route', () => {
  it('seeks to the centre of a captured frame, including at both ends', () => {
    const duration = 325 / HOUSE_ROUTE_FPS;
    for (const [progress, frame] of [
      [-1, 0],
      [0.5, 162],
      [2, 324],
    ]) {
      expect(houseFrameTime(progress, duration) * HOUSE_ROUTE_FPS).toBe(frame + 0.5);
    }
    expect(houseFrameTime(0.5, Number.NaN)).toBe(0);
    const held = houseFrameTime(3 / 9, duration);
    expect(houseFrameTime(3.5 / 9, duration)).toBe(held);
    expect(houseFrameTime(4 / 9, duration)).toBe(held);
    expect(houseFrameTime(4.2 / 9, duration)).toBeGreaterThan(held);
  });
  it('maps uneven page sections to their matching camera stops in either direction', () => {
    const anchors = [0, 800, 1250, 2800, 4100, 6000];
    for (let i = 0; i < anchors.length; i++) {
      expect(houseProgressAtScroll(anchors[i], anchors)).toBeCloseTo(i / 5);
    }
    expect(houseProgressAtScroll(4775, anchors)).toBeGreaterThan(
      houseProgressAtScroll(2900, anchors)
    );
    expect(houseProgressAtScroll(1025, anchors)).toBeCloseTo(0.3);
    expect(houseProgressAtScroll(-100, anchors)).toBe(0);
    expect(houseProgressAtScroll(9000, anchors)).toBe(1);
  });

  it('arrives at the real camera positions and looks toward each exhibit', () => {
    houseScrollStops.forEach((stop, i) => {
      const pose = sampleHouseRoute(i / (houseScrollStops.length - 1));
      pose.position.forEach((value, axis) => expect(value).toBeCloseTo(stop.position[axis]));
      const actual = pose.target.map((value, axis) => value - pose.position[axis]);
      const expected = stop.target.map((value, axis) => value - stop.position[axis]);
      const length = Math.hypot(...expected);
      actual.forEach((value, axis) => expect(value).toBeCloseTo(expected[axis] / length));
    });
  });

  it('reveals the full board, moves in on the breakers and holds the inspection view', () => {
    const intervals = houseScrollStops.length - 1;
    const closed = sampleHouseRoute(1 / intervals);
    for (const offset of [-2, 2]) {
      const besideClosed = sampleHouseRoute((1 + offset / 36) / intervals);
      expect(besideClosed.position).toEqual(closed.position);
      expect(besideClosed.fov).toBe(closed.fov);
      expect(besideClosed.boardOpen).toBe(0);
    }
    const opening = sampleHouseRoute(1.5 / intervals);
    const open = sampleHouseRoute(2 / intervals);
    expect(closed.boardOpen).toBe(0);
    expect(opening.boardOpen).toBeGreaterThan(0);
    expect(opening.boardOpen).toBeLessThan(1);
    expect(open.boardOpen).toBe(1);
    for (const framing of ['landscape', 'square', 'portrait'] as const) {
      const detail = sampleHouseRoute(3 / intervals, framing);
      expect(detail.boardOpen).toBe(1);
      expect(detail.position[0]).toBeLessThan(open.position[0]);
      expect(detail.fov).toBeLessThan(sampleHouseRoute(2 / intervals, framing).fov);
      expect(sampleHouseRoute(3.7 / intervals, framing)).toEqual(detail);
    }
    const detail = sampleHouseRoute(3 / intervals);
    const arrival = sampleHouseRoute(3 / intervals - 0.0001);
    const departure = sampleHouseRoute(4 / intervals + 0.0001);
    for (const pose of [arrival, departure]) {
      expect(
        Math.hypot(...pose.position.map((value, axis) => value - detail.position[axis]))
      ).toBeLessThan(0.00001);
    }
  });

  it('turns between exhibits without looking abruptly down at crossing focal points', () => {
    let previous = sampleHouseRoute(0);
    for (let i = 1; i <= 180; i++) {
      const pose = sampleHouseRoute(i / 180);
      expect(pose.position.every(Number.isFinite)).toBe(true);
      const direction = pose.target.map((value, axis) => value - pose.position[axis]);
      expect(Math.hypot(...direction)).toBeCloseTo(1);
      expect(Math.abs(direction[1])).toBeLessThan(0.8);
      expect(
        Math.hypot(...pose.position.map((value, axis) => value - previous.position[axis]))
      ).toBeLessThan(0.3);
      const previousDirection = previous.target.map(
        (value, axis) => value - previous.position[axis]
      );
      expect(
        direction.reduce((dot, value, axis) => dot + value * previousDirection[axis], 0)
      ).toBeGreaterThan(0.97);
      previous = pose;
    }
  });
});
