'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group } from 'three';
import {
  BOARD,
  ROOM_CIRCUIT_IDS,
  circuitDisplayName,
  moduleBodyZ,
  rcboX,
  type CircuitPole,
} from './circuit-data';
import { Print, type PrintName } from './BoardModel';
import { DIN_Z, MM, NOSE_LAYOUT } from './din';
import { DevicePart } from './devices/DeviceRow';
import { TOGGLE_OFF, TOGGLE_ON, useDampRotation } from './hooks/useDampRotation';
import { useRoomTarget } from './learning-room/use-room-target';
import { CircuitLabel } from './parts/CircuitLabel';
import { ModuleToggle } from './parts/ModuleToggle';

type Props = {
  circuit: CircuitPole;
  on: boolean;
  onToggle: () => void;
  onTest: () => void;
  onHover: (id: string | null) => void;
  disabled?: boolean;
};

const TEST = NOSE_LAYOUT.test;

/** The printed face and the two independent controls of a DIN-rail RCBO. */
export function Rcbo({ circuit, on, onToggle, onTest, onHover, disabled = false }: Props) {
  const handleRef = useDampRotation(on ? TOGGLE_ON : TOGGLE_OFF);
  const testRef = useRef<Group>(null);
  const testPress = useRef(0);

  useFrame((_, delta) => {
    if (!testRef.current) return;
    testPress.current = MathUtils.damp(testPress.current, 0, 12, delta);
    testRef.current.position.z = -testPress.current * 1.05 * MM;
  });

  const nose = DIN_Z.nose;
  const hover = () => onHover(circuit.id);
  const unhover = () => onHover(null);
  const pressTest = () => {
    testPress.current = 1;
    onTest();
  };
  const circuitLabel = circuitDisplayName(circuit.label).toLowerCase();
  const testTarget = useRoomTarget({
    activate: pressTest,
    prompt: 'Test ' + circuitLabel,
    device: { id: circuit.id, kind: 'test' },
    enabled: !disabled,
    onHover: hover,
    onLeave: unhover,
  });

  return (
    <group
      name={'rcbo:' + circuit.id}
      position={[rcboX(circuit.index), BOARD.railY, moduleBodyZ()]}
    >
      {/* The printed rating above the test button is a separate pick from both controls. */}
      {!disabled && ROOM_CIRCUIT_IDS.has(circuit.id) && (
        <CircuitLabel circuit={circuit} position={[0, 16.8 * MM, nose]} height={9.6 * MM} />
      )}
      <Print
        name={`face-${circuit.rating}` as PrintName}
        at={[0, NOSE_LAYOUT.label.y, nose + 0.05 * MM]}
      />

      <group name={'interact:' + circuit.id + ':toggle'} position={[0, NOSE_LAYOUT.toggle.y, nose]}>
        <ModuleToggle
          handleRef={handleRef}
          on={on}
          deviceId={circuit.id}
          label={circuitLabel.charAt(0).toUpperCase() + circuitLabel.slice(1)}
          onToggle={onToggle}
          disabled={disabled}
          onHover={hover}
          onHoverEnd={unhover}
        />
      </group>

      <group position={[TEST.x, TEST.y, nose]}>
        <group ref={testRef}>
          <DevicePart name="test-button" />
        </group>
        <mesh
          visible={false}
          name={'interact:' + circuit.id + ':test'}
          position={[0, 0, 1.2 * MM]}
          {...testTarget}
        >
          <boxGeometry args={[TEST.size * 1.68, TEST.size * 1.68, 4.5 * MM]} />
        </mesh>
      </group>
    </group>
  );
}
