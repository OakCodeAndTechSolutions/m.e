'use client';

import { Suspense, useEffect, useMemo } from 'react';
import { ROOM } from './room-layout';
import { ExposedWall } from './wall/ExposedWall';
import { WallFinish } from './wall/WallFinish';
import { FinishedInterior, PaintedPlaster } from './FinishedInterior';
import type { Switched } from './lighting/room-lighting';
import type { Mesh, MeshStandardMaterial } from 'three';
import { useKeptGltf } from '../scene/useKeptGltf';
import { HOUSE_GLB } from '../scene/room-assets';

function HardwoodFloor() {
  const { scene } = useKeptGltf(HOUSE_GLB['hardwood-floor']);
  const board = scene.getObjectByProperty('isMesh', true) as Mesh;
  const material = useMemo(() => {
    const copy = (board.material as MeshStandardMaterial).clone();
    copy.userData = { roomSurface: 'floor' };
    return copy;
  }, [board]);
  useEffect(() => () => material.dispose(), [material]);
  return <mesh geometry={board.geometry} material={material} receiveShadow raycast={() => null} />;
}

/** Floor, ceiling, the open board wall and the three finished walls. */
export function LearningRoom({ light, furnish }: { light: Switched; furnish: boolean }) {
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
        <PaintedPlaster size={[ROOM.width, ROOM.depth]} color="#f5f3eb" ceiling surface="ceiling" />
      </mesh>

      <ExposedWall />
      <WallFinish />
      <FinishedInterior light={light} furnish={furnish} />
    </group>
  );
}
