'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MathUtils, type Group, type Mesh, type Object3D } from 'three';
import type { Vec3 } from '../switchboard/circuit-data';
import { useGameInput } from '../scene/GameInputContext';
import { RoomHit } from './RoomHit';
import { HOUSE_GLB } from '../scene/room-assets';
import { LOUNGE, ROOM } from './room-layout';
import { useKeptGltf } from '../scene/useKeptGltf';

const DRAWERS = ['media-drawer-left', 'media-drawer-right'] as const;
const TRAVEL = 0.23;
// Measured from the two source grips after fitting. The corridor around the
// acrylic pull follows the same moving group as the drawer.
const GRIP_CENTRE: Vec3 = [0.0124, 0.4096, 0.0094];
const GRIP_SIZE: Vec3 = [0.069, 0.0135, 0.0355];
export type MediaDrawerId = (typeof DRAWERS)[number];

type DrawerPart = { id: MediaDrawerId; model: Object3D; home: Vec3 };

function MediaDrawer({
  part,
  open,
  onToggle,
}: {
  part: DrawerPart;
  open: boolean;
  onToggle: () => void;
}) {
  const moving = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!moving.current) return;
    const target = part.home[2] + (open ? TRAVEL : 0);
    moving.current.position.z = MathUtils.damp(moving.current.position.z, target, 11, delta);
  });

  return (
    <group ref={moving} position={part.home}>
      <primitive object={part.model} dispose={null} />
      <RoomHit
        hitId={part.id}
        onToggle={onToggle}
        position={GRIP_CENTRE}
        size={GRIP_SIZE}
        pullable
      />
    </group>
  );
}

export function LoungeMediaConsole({ onToggle }: { onToggle: (id: MediaDrawerId) => void }) {
  const { scene } = useKeptGltf(HOUSE_GLB['media-console']);
  const { play } = useGameInput();
  const { caseModel, drawers } = useMemo(() => {
    const caseModel = scene.clone(true);
    caseModel.traverse((part) => {
      const mesh = part as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.raycast = () => null;
    });
    const drawers = DRAWERS.flatMap((id): DrawerPart[] => {
      const model = caseModel.getObjectByName(id);
      if (!model) return [];
      const home = model.position.toArray();
      model.removeFromParent();
      model.position.set(0, 0, 0);
      return [{ id, model, home }];
    });
    return { caseModel, drawers };
  }, [scene]);
  const { cab } = LOUNGE;
  return (
    <group position={[cab.x + cab.w / 2, 0, ROOM.depth - cab.depth / 2]} rotation-y={Math.PI}>
      <primitive object={caseModel} dispose={null} />
      {drawers.map((part) => (
        <MediaDrawer
          key={part.id}
          part={part}
          open={!!play.openById[part.id]}
          onToggle={() => onToggle(part.id)}
        />
      ))}
    </group>
  );
}
