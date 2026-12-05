import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { portfolioStops } from '@/lib/portfolio-tour';
import { playingCameraAnchor } from './player-motion';
import { resolvePlayerPosition } from './room-layout';
import { ROOM_EXHIBITS, roomPortfolioPose } from './room-portfolio';

describe('portfolio tour stops', () => {
  it.each(portfolioStops)('lands on walkable ground facing the $location exhibit', ({ id }) => {
    const pose = roomPortfolioPose(id);
    expect(resolvePlayerPosition(pose.x, pose.z)).toEqual({ x: pose.x, z: pose.z });

    const anchor = playingCameraAnchor(pose, 0);
    const eye = new Vector3(anchor.posX, anchor.posY, anchor.posZ);
    const facing = new Vector3(anchor.lookX, anchor.lookY, anchor.lookZ).sub(eye).normalize();
    const exhibit = new Vector3(...ROOM_EXHIBITS[id].marker).sub(eye);
    expect(exhibit.length()).toBeLessThan(4);
    expect(facing.dot(exhibit.normalize())).toBeCloseTo(1, 5);
  });
});
