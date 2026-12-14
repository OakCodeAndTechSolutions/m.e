'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Group, MathUtils, type Mesh } from 'three';
import { RoomHit } from '../RoomHit';
import { HOUSE_GLB } from '../../scene/room-assets';
import { DISHWASHER, FIXTURES, type RoomInteractId } from '../room-layout';
import { useKeptGltf } from '../../scene/useKeptGltf';

// Dimensions from the fitted Blender mesh. The steel lip, switch target and display rotate together.
const HINGE_Y = DISHWASHER.hingeY;
const HINGE_Z = DISHWASHER.hingeZ;

export function Dishwasher({
  open,
  running,
  onToggle,
}: {
  open: boolean;
  running: boolean;
  onToggle: (id: RoomInteractId) => void;
}) {
  const { scene } = useKeptGltf(HOUSE_GLB.dishwasher);
  const hinge = useRef<Group>(null);
  const { body, door } = useMemo(() => {
    const body = scene.clone(true);
    body.traverse((part) => {
      if (!(part as Mesh).isMesh) return;
      part.castShadow = part.receiveShadow = true;
      part.raycast = () => null;
    });
    const door = body.getObjectByName('dishwasher-door');
    if (!door) throw new Error('Missing dishwasher door assembly');
    door.removeFromParent();
    return { body, door };
  }, [scene]);
  useFrame(({ invalidate }, dt) => {
    if (!hinge.current) return;
    const target = open ? DISHWASHER.openAngle : 0;
    const rotation = hinge.current.rotation;
    if (rotation.x === target) return;
    rotation.x =
      Math.abs(target - rotation.x) < 0.0004
        ? target
        : MathUtils.damp(rotation.x, target, 8, Math.min(dt, 0.1));
    invalidate();
  });
  return (
    <group position={[FIXTURES.dishwasher.x, 0, DISHWASHER.backZ]}>
      <primitive object={body} dispose={null} />
      <group ref={hinge} position={[0, HINGE_Y, HINGE_Z]}>
        <group position={[0, -HINGE_Y, -HINGE_Z]}>
          <primitive object={door} dispose={null} />
          <RoomHit
            hitId="dishwasher"
            position={[0, 0.774, 0.588]}
            size={[0.211, 0.043, 0.055]}
            onToggle={() => onToggle('dishwasher')}
            pullable
          />
          <RoomHit
            hitId="dishwasher-start"
            position={[0.091, 0.853, 0.604]}
            size={[0.043, 0.036, 0.016]}
            onToggle={() => onToggle('dishwasher-start')}
          />
          {running && (
            <mesh position={[0.009, 0.852, 0.604]} raycast={() => null}>
              <planeGeometry args={[0.012, 0.003]} />
              <meshBasicMaterial color="#c0dfc3" />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}
