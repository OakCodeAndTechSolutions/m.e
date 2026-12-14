'use client';

import { useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { POLYHAVEN } from '../../scene/room-assets';
import { useRepeatingPbr } from '../room-textures';

const TILE_W = 0.2,
  TILE_H = 0.065,
  JOINT = 0.002;

/** A single batch of individual glazed tiles. Each face samples one intact tile in the scan. */
function buildTiles(width: number, height: number) {
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [];
  const pitchX = TILE_W + JOINT,
    pitchY = TILE_H + JOINT;
  for (let row = 0; row * pitchY < height; row++) {
    const offset = row % 2 ? -0.5 * pitchX : 0;
    for (let col = 0; offset + col * pitchX < width; col++) {
      const origin = offset + col * pitchX;
      const left = Math.max(0, origin),
        right = Math.min(width, origin + TILE_W);
      const bottom = row * pitchY,
        top = Math.min(height, bottom + TILE_H);
      if (right - left < 0.006 || top - bottom < 0.005) continue;
      const sample = (row * 73 + col * 31) % 310;
      const front = -0.0007 + Math.sin(sample * 13.32) * 0.00035;
      const vertex = (x: number, y: number, z: number) => {
        positions.push(x, y, z);
        uvs.push(
          ((sample % 10) + 0.1 + (0.8 * (x - origin)) / TILE_W) / 10,
          (Math.floor(sample / 10) + 0.2 + (0.6 * (y - bottom)) / TILE_H) / 33
        );
      };
      const start = positions.length / 3;
      // Slightly rounded clay corners, rolled glazed shoulders and a gently crowned face.
      for (const [inset, depth] of [
        [0, front - 0.0024],
        [0.00065, front - 0.00065],
        [0.002, front],
      ] as const) {
        const x0 = left + inset,
          x1 = right - inset,
          y0 = bottom + inset,
          y1 = top - inset,
          r = 0.0009;
        for (const [x, y] of [
          [x0 + r, y0],
          [x1 - r, y0],
          [x1, y0 + r],
          [x1, y1 - r],
          [x1 - r, y1],
          [x0 + r, y1],
          [x0, y1 - r],
          [x0, y0 + r],
        ] as const)
          vertex(x, y, depth);
      }
      vertex((left + right) / 2, (top + bottom) / 2, front + 0.00045);
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        for (const ring of [0, 8]) {
          const k = start + ring;
          indices.push(k + i, k + j, k + 8 + j, k + i, k + 8 + j, k + 8 + i);
        }
        indices.push(start + 16 + i, start + 16 + j, start + 24);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function TiledSplash({
  at,
  width,
  height,
}: {
  at: [number, number, number];
  width: number;
  height: number;
}) {
  const geometry = useMemo(() => buildTiles(width, height), [width, height]);
  const maps = useRepeatingPbr(POLYHAVEN.tiles, [1, 1]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={at}>
      <mesh position={[width / 2, height / 2, -0.0035]} receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          color="#c1bcb3"
          roughness={0.94}
          userData={{ roomSurface: 'kitchen' }}
        />
      </mesh>
      <mesh geometry={geometry} receiveShadow>
        <meshPhysicalMaterial
          {...maps}
          userData={{ roomSurface: 'kitchen' }}
          normalScale={[0.17, 0.17]}
          roughness={0.94}
          clearcoat={0.56}
          clearcoatRoughness={0.16}
        />
      </mesh>
    </group>
  );
}
