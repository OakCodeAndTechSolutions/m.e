'use client';

import { useMediaQuery } from '@/lib/hooks';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group } from 'three';
import { BOARD } from './circuit-data';
import { BoardModel } from './BoardModel';
import { MM } from './din';
import profile from './enclosure-profile.json';
import { OPEN_SWITCHBOARD_PROMPT } from './interaction';
import { useRoomTarget } from './learning-room/use-room-target';

type Props = {
  open: boolean;
  onRequestOpen: () => void;
  onClose: () => void;
};

const OPEN_ANGLE = -1.9;
const DOOR_DEPTH = 23 * MM;

/** Crowned, fluted door on left-hand hinges, with the circuit schedule in its sleeve. */
export function EnclosureCover({ open, onRequestOpen, onClose }: Props) {
  const hingeRef = useRef<Group>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const angle = useRef(open ? OPEN_ANGLE : 0);

  const doorW = profile.doorWidth * MM;
  const doorH = profile.doorHeight * MM;
  // Hinge axis in scripts/blender/switchboard/model.py: the door's edge, on the raised plinth.
  const hinge = doorW / 2;
  const z = BOARD.frontZ + 2.9 * MM;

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
    <group position={[-hinge, 0, z]}>
      <group ref={hingeRef} name="switchboard-door-hinge">
        <BoardModel asset="board-door" />
        <mesh
          name="interact:board-door"
          position={[hinge, 0, DOOR_DEPTH / 2]}
          visible={false}
          {...target}
        >
          <boxGeometry args={[doorW + 0.08, doorH + 0.08, DOOR_DEPTH + 0.04]} />
        </mesh>
      </group>
    </group>
  );
}
