'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Group, MathUtils, type Mesh, type Object3D } from 'three';
import { RoomHit } from '../RoomHit';
import { HOUSE_GLB } from '../../scene/room-assets';
import { ISLAND, type IslandDrawerId, type RoomInteractId } from '../room-layout';
import { useKeptGltf } from '../../scene/useKeptGltf';

type Drawer = { model: Object3D; id: IslandDrawerId; handle: [number, number, number] };

function SlidingDrawer({
  drawer,
  open,
  toggle,
}: {
  drawer: Drawer;
  open: boolean;
  toggle: () => void;
}) {
  const rail = useRef<Group>(null);
  useFrame(({ invalidate }, dt) => {
    if (!rail.current) return;
    const z = open ? -0.435 : 0;
    const current = rail.current.position.z;
    if (current === z) return;
    rail.current.position.z =
      Math.abs(current - z) < 0.0005 ? z : MathUtils.damp(current, z, 11, Math.min(dt, 0.1));
    invalidate();
  });
  return (
    <group ref={rail}>
      <primitive object={drawer.model} dispose={null} />
      <RoomHit
        hitId={drawer.id}
        onToggle={toggle}
        position={drawer.handle}
        size={[0.178, 0.055, 0.065]}
        pullable
      />
    </group>
  );
}

export function KitchenIsland({
  openById,
  onToggle,
}: {
  openById: Partial<Record<RoomInteractId, boolean>>;
  onToggle: (id: RoomInteractId) => void;
}) {
  const { scene } = useKeptGltf(HOUSE_GLB['kitchen-island']);
  const { casing, drawers } = useMemo(() => {
    const casing = scene.clone(true);
    casing.traverse((object) => {
      if (!(object as Mesh).isMesh) return;
      object.castShadow = object.receiveShadow = true;
      object.raycast = () => null;
    });
    const drawers: Drawer[] = [];
    for (const column of [0, 1, 2] as const) {
      for (const row of [0, 1, 2] as const) {
        const id = `island-drawer-${column}-${row}` as const;
        const model = casing.getObjectByName(id);
        if (!model) throw new Error(`Missing island drawer ${id}`);
        model.removeFromParent();
        drawers.push({
          model,
          id,
          handle: [(column - 1) * 0.602, [0.465, 0.7, 0.885][row]!, -0.43],
        });
      }
    }
    return { casing, drawers };
  }, [scene]);
  return (
    <group position={[ISLAND.x, 0, ISLAND.z]}>
      <primitive object={casing} dispose={null} />
      {drawers.map((drawer) => (
        <SlidingDrawer
          key={drawer.id}
          drawer={drawer}
          open={!!openById[drawer.id]}
          toggle={() => onToggle(drawer.id)}
        />
      ))}
    </group>
  );
}
