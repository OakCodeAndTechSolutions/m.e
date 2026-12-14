import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { portfolioStops } from '@/lib/portfolio-tour';
import { playingCameraAnchor } from '../player/player-motion';
import { resolvePlayerPosition } from '../room-layout';
import { ROOM_EXHIBITS, hasLeftBoardView, roomPortfolioPose } from './room-portfolio';

describe('portfolio tour stops', () => {
  it('keeps the wall ready for inspection and streams the room on a turn, step or exhibit jump', () => {
    const board = roomPortfolioPose('wired-home');
    expect(hasLeftBoardView(board)).toBe(false);
    expect(hasLeftBoardView({ ...board, x: board.x - 0.2 })).toBe(false);
    for (const yaw of [-0.2, 0.2]) {
      expect(hasLeftBoardView({ ...board, yaw: board.yaw + yaw })).toBe(true);
    }
    expect(hasLeftBoardView({ ...board, x: board.x + 0.2 })).toBe(true);
    expect(hasLeftBoardView({ ...board, z: board.z + 0.2 })).toBe(true);
    for (const { id } of portfolioStops.filter((stop) => stop.id !== 'wired-home')) {
      expect(hasLeftBoardView(roomPortfolioPose(id))).toBe(true);
    }
  });

  it.each(portfolioStops)('lands on walkable ground facing the $location exhibit', ({ id }) => {
    const pose = roomPortfolioPose(id);
    expect(resolvePlayerPosition(pose.x, pose.z)).toEqual({ x: pose.x, z: pose.z });

    const anchor = playingCameraAnchor(pose);
    const eye = new Vector3(anchor.posX, anchor.posY, anchor.posZ);
    const facing = new Vector3(anchor.lookX, anchor.lookY, anchor.lookZ).sub(eye).normalize();
    const exhibit = new Vector3(...ROOM_EXHIBITS[id].marker).sub(eye);
    expect(exhibit.length()).toBeLessThan(4);
    expect(facing.dot(exhibit.normalize())).toBeCloseTo(1, 5);
  });
});
