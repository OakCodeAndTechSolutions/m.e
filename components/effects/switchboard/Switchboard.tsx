'use client';

import { Suspense, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, MathUtils, Mesh, type Material } from 'three';
import { useMediaQuery } from '@/lib/hooks';
import { BoardModel, useBoardModel } from './BoardModel';
import { CIRCUITS, ROOM_CIRCUIT_IDS, circuitStripPosition, rcboX } from './circuit-data';
import { DeviceRow } from './devices/DeviceRow';
import { BOARD_METRES_PER_UNIT, MM } from './din';
import { EnclosureCover } from './EnclosureCover';
import { useGameInput } from './learning-room/GameInputContext';
import { useRoomTarget } from './learning-room/use-room-target';
import { MainSwitch } from './MainSwitch';
import { CircuitLabel } from './parts/CircuitLabel';
import { positionInnerCover } from './parts/cover-motion';
import { TripFlash } from './parts/TripFlash';
import { Rcbo } from './Rcbo';
import { useSwitchboard } from './SwitchboardContext';
import { Wiring } from './Wiring';

/**
 * Lift-off escutcheon over the device shoulders. Only the plate takes a tap, so
 * the levers stay reachable through its 45 mm opening.
 */
function Escutcheon({
  removed,
  onToggle,
  panel,
}: {
  removed: boolean;
  onToggle: () => void;
  panel: RefObject<Group | null>;
}) {
  const source = useBoardModel('board-cover');
  const parts = useMemo(() => {
    const meshes: Mesh[] = [];
    source.traverse((node) => {
      if (node instanceof Mesh) meshes.push(node);
    });
    return meshes;
  }, [source]);
  const target = useRoomTarget({
    activate: onToggle,
    prompt: removed ? 'Refit inner cover' : 'Remove inner cover',
  });
  return (
    <group ref={panel} name="switchboard-inner-cover">
      <group scale={1 / BOARD_METRES_PER_UNIT}>
        {parts.map((part) => (
          <mesh
            key={part.uuid}
            geometry={part.geometry}
            material={part.material}
            castShadow={part.castShadow}
            receiveShadow
            dispose={null}
            {...((part.material as Material).name === 'Signal white moulding'
              ? target
              : { raycast: () => null })}
          />
        ))}
      </group>
      {!removed &&
        CIRCUITS.filter((circuit) => ROOM_CIRCUIT_IDS.has(circuit.id)).map((circuit) => (
          <CircuitLabel
            key={circuit.id}
            circuit={circuit}
            position={circuitStripPosition(circuit.index)}
            height={16 * MM}
          />
        ))}
    </group>
  );
}

/** Composes board assemblies. State lives in SwitchboardProvider. */
export function Switchboard() {
  const { traceCircuit } = useGameInput();
  const {
    mainOn,
    rcboOn,
    setHovered,
    tripFlashId,
    toggleMain,
    toggleRcbo,
    tripRcbo,
    flashCircuit,
    hovered,
    coverOpen,
    escutcheonRemoved,
    toggleEscutcheon,
    requestCoverOpen,
    closeCover,
  } = useSwitchboard();

  const boardUnlocked = coverOpen;
  const interior = useRef<Group>(null);
  const panel = useRef<Group>(null);
  const removal = useRef(0);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  useFrame((_, delta) => {
    if (!panel.current || !interior.current) return;
    const target = escutcheonRemoved ? 1 : 0;
    removal.current = reducedMotion ? target : MathUtils.damp(removal.current, target, 7, delta);
    interior.current.visible = removal.current > 0.001;
    positionInnerCover(panel.current, removal.current);
  });

  return (
    <group>
      <BoardModel asset="board-shell" />
      <group visible={boardUnlocked}>
        <group name="switchboard-connections" ref={interior}>
          {boardUnlocked && (
            <Suspense fallback={null}>
              <Wiring traceCircuit={traceCircuit} />
            </Suspense>
          )}
        </group>
        <Escutcheon removed={escutcheonRemoved} onToggle={toggleEscutcheon} panel={panel} />

        {flashCircuit && (
          <TripFlash x={rcboX(flashCircuit.index)} active={tripFlashId === flashCircuit.id} />
        )}

        <DeviceRow hovered={hovered} />
        <MainSwitch
          on={mainOn}
          onToggle={toggleMain}
          onHover={setHovered}
          disabled={!boardUnlocked}
        />

        {CIRCUITS.map((circuit) => (
          <Rcbo
            key={circuit.id}
            circuit={circuit}
            on={rcboOn[circuit.id] ?? true}
            onToggle={() => toggleRcbo(circuit.id)}
            onTest={() => tripRcbo(circuit.id)}
            onHover={setHovered}
            disabled={!boardUnlocked}
          />
        ))}
      </group>

      <EnclosureCover open={coverOpen} onRequestOpen={requestCoverOpen} onClose={closeCover} />
    </group>
  );
}
