'use client';

import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { MathUtils, type Object3D } from 'three';
import { RoomHit } from './RoomHit';
import { ROOM_GLB } from './room-assets';
import { preloadKeptGltf, useKeptGltf } from './useKeptGltf';
import { cloneWallFitting } from './type-i-plastic';

type Props = {
  position: [number, number, number];
  wall: 'board' | 'kitchen' | 'lounge';
  level: number;
  onCycle: () => void;
};

const KNOB_OFF = 0.55;
const KNOB_ON = -1.85;

/** C2000-style rotary dimmer. Click or Use cycles off, 35%, 70%, 100%. */
export function DimmerSwitch({ position, wall, level, onCycle }: Props) {
  const { scene } = useKeptGltf(ROOM_GLB.dimmer);
  const root = useMemo(() => cloneWallFitting(scene), [scene]);
  const knob = useRef<Object3D>(null);
  useLayoutEffect(() => {
    knob.current = root.getObjectByName('Knob') ?? null;
  }, [root]);

  useFrame((_, delta) => {
    const current = knob.current;
    if (!current) return;
    const t = MathUtils.clamp(level, 0, 1);
    current.rotation.z = MathUtils.damp(
      current.rotation.z,
      MathUtils.lerp(KNOB_OFF, KNOB_ON, t),
      14,
      delta
    );
  });

  return (
    <group
      position={position}
      rotation-y={wall === 'board' ? Math.PI / 2 : wall === 'lounge' ? Math.PI : 0}
    >
      <primitive object={root} />
      <RoomHit
        hitId={wall === 'board' ? 'loungeDimmerA' : 'loungeDimmerB'}
        onToggle={onCycle}
        position={[0, 0, 0.025]}
        size={[0.11, 0.15, 0.055]}
      />
    </group>
  );
}

preloadKeptGltf(ROOM_GLB.dimmer);
