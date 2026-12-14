import { describe, expect, it } from 'vitest';
import { chapterOpacity, followFilmCamera } from './film-motion';

describe('the scroll camera', () => {
  it('starts at a restored scroll position without travelling from the hero', () => {
    expect(followFilmCamera(undefined, 230, 1 / 60)).toEqual({
      frame: 230,
      speed: 0,
      settled: true,
    });
  });

  it('glides over the last second of a jump and settles exactly in both directions', () => {
    let camera = followFilmCamera(undefined, 0, 0);
    for (const target of [270, 300, 270, 0]) {
      const direction = Math.sign(target - camera.frame);
      for (let i = 0; i < 90; i++) {
        const previous = camera.frame;
        camera = followFilmCamera(camera, target, 1 / 60);
        expect((camera.frame - previous) * direction).toBeGreaterThanOrEqual(0);
        expect(Math.abs(camera.frame - target)).toBeLessThanOrEqual(30);
        if (camera.settled) break;
      }
      expect(camera).toEqual({ frame: target, speed: 0, settled: true });
    }
  });

  it('limits the first frame after a long pause', () => {
    const start = followFilmCamera(undefined, 0, 0);
    expect(followFilmCamera(start, 40, 10)).toEqual(followFilmCamera(start, 40, 0.05));
  });

  it('fades both sides and holds the last chapter through the end of the page', () => {
    const show = (scroll: number) => chapterOpacity(scroll, [10, 20], [80, 90]);
    expect([0, 15, 20, 80, 85, 100].map(show)).toEqual([0, 0.5, 1, 1, 0.5, 0]);
    expect(chapterOpacity(5000, [10, 20], [Infinity, Infinity])).toBe(1);
  });
});
