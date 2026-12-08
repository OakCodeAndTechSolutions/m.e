'use client';

import { useMediaQuery } from '@/lib/hooks';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group } from 'three';
import { BOARD } from './circuit-data';
import { BOARD_METRES_PER_UNIT, MM } from './din';
import profile from './enclosure-profile.json';
import { OPEN_SWITCHBOARD_PROMPT } from './interaction';
import { HouseModel } from './learning-room/HouseModel';
import { useRoomTarget } from './learning-room/use-room-target';

type Props = {
  open: boolean;
  onRequestOpen: () => void;
  onClose: () => void;
};

const OPEN_ANGLE = -1.9;
const DOOR_DEPTH = 18 * MM;

/** Moulded front on two left-hand pivots, with the thumb latch on the free edge. */
export function EnclosureCover({ open, onRequestOpen, onClose }: Props) {
  const hingeRef = useRef<Group>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const angle = useRef(open ? OPEN_ANGLE : 0);

  const doorW = profile.doorWidth * MM;
  const doorH = profile.doorHeight * MM;
  const z = BOARD.frontZ + 0.8 * MM;

  useFrame((_, delta) => {
    const target = open ? OPEN_ANGLE : 0;
    angle.current = reducedMotion ? target : MathUtils.damp(angle.current, target, 6, delta);
    if (hingeRef.current) hingeRef.current.rotation.y = angle.current;
  });

  const target = useRoomTarget({
    activate: open ? onClose : onRequestOpen,
    prompt: open ? 'Close switchboard' : OPEN_SWITCHBOARD_PROMPT,
  });

  return (
    <group position={[-doorW / 2, 0, z]}>
      {/* Hinge knuckles stay on the frame. */}
      {[doorH / 2 - 0.35, -doorH / 2 + 0.35].map((y) => (
        <mesh key={y} position={[-1.5 * MM, y, 3 * MM]}>
          <cylinderGeometry args={[2.6 * MM, 2.6 * MM, 0.26, 16]} />
          <meshStandardMaterial color="#d9dad7" roughness={0.35} metalness={0.7} />
        </mesh>
      ))}

      <group ref={hingeRef} name="switchboard-door-hinge">
        <HouseModel asset="board-door" at={[doorW / 2, 0, 0]} scale={1 / BOARD_METRES_PER_UNIT} />
        <mesh
          name="interact:board-door"
          position={[doorW / 2, 0, DOOR_DEPTH / 2]}
          visible={false}
          {...target}
        >
          <boxGeometry args={[doorW + 0.08, doorH + 0.08, DOOR_DEPTH + 0.04]} />
        </mesh>
      </group>
    </group>
  );
}
