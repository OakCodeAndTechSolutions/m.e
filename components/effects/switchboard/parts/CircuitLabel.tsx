'use client';

import { BOARD, circuitDisplayName, type CircuitPole, type Vec3 } from '../circuit-data';
import { MM } from '../din';
import { useGameInput } from '../learning-room/GameInputContext';
import { useRoomTarget } from '../learning-room/use-room-target';
import { useSwitchboard } from '../SwitchboardContext';

/** The printed device face and its name on the removable cover select the same circuit. */
export function CircuitLabel({
  circuit,
  position,
  height,
}: {
  circuit: CircuitPole;
  position: Vec3;
  height: number;
}) {
  const { setTraceCircuit, setTraceDetail } = useGameInput();
  const { setHovered } = useSwitchboard();
  const target = useRoomTarget({
    prompt: 'Inspect ' + circuitDisplayName(circuit.label).toLowerCase(),
    onHover: () => setHovered(circuit.id),
    onLeave: () => setHovered(null),
    activate: () => {
      setTraceCircuit(circuit.id);
      setTraceDetail(true);
    },
  });

  return (
    <mesh visible={false} position={position} {...target}>
      <boxGeometry args={[BOARD.rcboWidth, height, MM]} />
    </mesh>
  );
}
