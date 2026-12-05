'use client';

import { createPortal, useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { MathUtils, type Object3D } from 'three';
import { RoomHit } from './RoomHit';
import { ROOM_GLB } from './room-assets';
import { preloadKeptGltf, useKeptGltf } from './useKeptGltf';
import { cloneWallFitting, useFittingLegend } from './type-i-plastic';

type Props = {
  position: [number, number, number];
  /** Board wall faces +X. Kitchen splash faces +Z. Lounge wall faces -Z. */
  wall: 'board' | 'kitchen' | 'lounge';
  on: boolean;
  onToggle: () => void;
  isolator?: boolean;
};

/** Screwless C2000 plates, with the cooker legend moving with its horizontal rocker. */
export function WallSwitch({ position, wall, on, onToggle, isolator = false }: Props) {
  const { scene } = useKeptGltf(isolator ? ROOM_GLB.isolator : ROOM_GLB.switch);
  const label = useFittingLegend('COOKER', '#3a3936', isolator);
  const root = useMemo(() => cloneWallFitting(scene), [scene]);
  const rocker = useMemo(() => root.getObjectByName('Rocker'), [root]);
  const hinge = useRef<Object3D | undefined>(undefined);
  useLayoutEffect(() => {
    hinge.current = rocker;
  }, [rocker]);

  useFrame((_, delta) => {
    const moving = hinge.current;
    if (moving) moving.rotation.x = MathUtils.damp(moving.rotation.x, on ? -0.22 : 0.22, 14, delta);
  });

  return (
    <group
      position={position}
      rotation-y={wall === 'board' ? Math.PI / 2 : wall === 'lounge' ? Math.PI : 0}
    >
      <primitive object={root} />
      {label &&
        rocker &&
        createPortal(
          <mesh position-z={0.00365}>
            <planeGeometry args={[0.023, 0.009]} />
            <meshStandardMaterial map={label} alphaTest={0.08} roughness={0.55} />
          </mesh>,
          rocker
        )}
      <RoomHit
        hitId={isolator ? 'cookIsolator' : 'switch'}
        onToggle={onToggle}
        position={[0, 0, 0.025]}
        size={[0.11, 0.15, 0.045]}
      />
    </group>
  );
}

preloadKeptGltf(ROOM_GLB.switch);
preloadKeptGltf(ROOM_GLB.isolator);
