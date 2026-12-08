'use client';

import { Suspense, useEffect, useMemo } from 'react';
import { ROOM } from './room-layout';
import { ExposedWall } from './ExposedWall';
import { FinishedInterior, PaintedPlaster } from './FinishedInterior';
import type { Mesh, MeshStandardMaterial } from 'three';
import { useSurfaceOcclusion } from './surface-occlusion';
import { useKeptGltf } from './useKeptGltf';
import { HOUSE_GLB } from './room-assets';

/**
 * A painted ceiling is lit almost entirely by light bounced off the floor and walls,
 * which the scene does not simulate. A small emissive term stands in for that bounce
 * so the ceiling reads as white plaster rather than a grey lid, and it lifts when the
 * downlights wash the room.
 */
function ceilingBounce(daylight: boolean, lightLevel: number) {
  return (daylight ? 0.026 : 0.003) + lightLevel * 0.048;
}

function HardwoodFloor() {
  const { scene } = useKeptGltf(HOUSE_GLB['hardwood-floor']);
  const board = scene.getObjectByProperty('isMesh', true) as Mesh;
  const visibility = useSurfaceOcclusion('floor');
  const material = useMemo(
    () => Object.assign((board.material as MeshStandardMaterial).clone(), visibility),
    [board, visibility]
  );
  useEffect(() => () => material.dispose(), [material]);
  return <mesh geometry={board.geometry} material={material} receiveShadow raycast={() => null} />;
}

/** Floor, ceiling, the open board wall and the three finished walls. */
export function LearningRoom({
  daylight,
  lightLevel,
  furnish,
}: {
  daylight: boolean;
  lightLevel: number;
  furnish: boolean;
}) {
  return (
    <group>
      <Suspense fallback={null}>
        <HardwoodFloor />
      </Suspense>

      <mesh
        position={[ROOM.width / 2, ROOM.height, ROOM.depth / 2]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
      >
        {/* Room-sized: any overhang acts as an eave and shades the window. */}
        <planeGeometry args={[ROOM.width + 0.2, ROOM.depth + 0.2]} />
        <PaintedPlaster
          size={[ROOM.width, ROOM.depth]}
          color="#f5f3eb"
          bounce={ceilingBounce(daylight, lightLevel)}
          ceiling
          surface="ceiling"
        />
      </mesh>

      <ExposedWall />
      <FinishedInterior daylight={daylight} furnish={furnish} />
    </group>
  );
}
