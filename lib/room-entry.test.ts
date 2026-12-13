import { describe, expect, it } from 'vitest';
import { houseScrollStops } from './house-scroll-route';
import { entryFilmStop, entryFilmView } from './room-entry';

describe('stepping from the film into the room', () => {
  it('opens on the picture each launch link belongs to', () => {
    expect(entryFilmStop('wired-home')).toBe('closed-board');
    expect(entryFilmStop('electrician-management-app')).toBe('dining');
    expect(entryFilmStop('gallery')).toBe('lounge-tv');
    expect(entryFilmStop('zegamame-pokedex')).toBe('coffee-table');
    expect(entryFilmStop('intro')).toBe('evening');
    expect(entryFilmStop()).toBe('lit-house');
    expect(entryFilmStop('publications')).toBe('lit-house');
  });

  it('matches the cropped still on tall, film-shaped and wide screens', () => {
    const view = houseScrollStops.find(({ id }) => id === 'dining')!.view;
    const stop = 'electrician-management-app';
    // A screen taller than the film loses its sides, which leaves the vertical angle alone.
    expect(entryFilmView(stop, 390 / 844).fov).toBeCloseTo(view.portrait.fov);
    expect(entryFilmView(stop, 16 / 9).fov).toBeCloseTo(view.landscape.fov);
    const ultrawide = entryFilmView(stop, 32 / 9);
    expect(Math.tan((ultrawide.fov * Math.PI) / 360)).toBeCloseTo(
      Math.tan((view.landscape.fov * Math.PI) / 360) / 2
    );
    expect(entryFilmView(stop, 1).position).toEqual(view.square.position);
  });
});
