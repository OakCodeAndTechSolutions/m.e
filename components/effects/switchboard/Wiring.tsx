'use client';

import { useEffect, useLayoutEffect, useMemo } from 'react';
import { Mesh, MeshStandardMaterial, type Material } from 'three';
import { partName, useBoardModel } from './BoardModel';
import { CIRCUITS, circuitDisplayName, type Vec3 } from './circuit-data';
import { BOARD_METRES_PER_UNIT, MM } from './din';
import { useGameInput } from './learning-room/GameInputContext';
import { useRoomTarget } from './learning-room/use-room-target';
import { BOARD_CABLE_ENTRIES, CABLE_SIZE } from './wiring/board-cables';

/** The numbered tag on each sheath selects its circuit to trace. */
function CableTag({ circuitId, at, width }: { circuitId: string; at: Vec3; width: number }) {
  const { setTraceCircuit, setTraceDetail } = useGameInput();
  const circuit = CIRCUITS.find((c) => c.id === circuitId);
  const target = useRoomTarget({
    prompt:
      'Trace ' + (circuit ? circuitDisplayName(circuit.label).toLowerCase() : 'incoming supply'),
    activate: () => {
      setTraceDetail(false);
      setTraceCircuit(circuitId);
    },
  });
  return (
    <mesh visible={false} position={at} {...target}>
      <boxGeometry args={[width + 5 * MM, 19 * MM, 3 * MM]} />
    </mesh>
  );
}

type Run = { mesh: Mesh; circuit: string; sheath: boolean; finish: Material };

function showTrace(runs: Run[], traced: Map<Material, MeshStandardMaterial>, selected: string) {
  for (const { mesh, circuit, finish } of runs) {
    mesh.material = (circuit === selected && traced.get(finish)) || finish;
  }
}

/**
 * The carrier, links, comb and every dressed conductor. Blender names each run
 * `wire:<circuit>:<core>`, so tracing a circuit only exchanges its finishes.
 */
export function Wiring({ traceCircuit }: { traceCircuit: string }) {
  const source = useBoardModel('board-chassis');
  const { model, runs } = useMemo(() => {
    const model = source.clone(true);
    const runs: Run[] = [];
    for (const node of model.children) {
      const [type, circuit, core] = partName(node).split(':');
      if (type !== 'wire' || !circuit || core === 'tag') continue;
      node.traverse((part) => {
        if (part instanceof Mesh && !Array.isArray(part.material)) {
          runs.push({ mesh: part, circuit, sheath: core === 'sheath', finish: part.material });
        }
      });
    }
    return { model, runs };
  }, [source]);

  const traced = useMemo(() => {
    const finishes = new Map<Material, MeshStandardMaterial>();
    for (const { finish, sheath } of runs) {
      if (finishes.has(finish) || !(finish instanceof MeshStandardMaterial)) continue;
      const lit = finish.clone();
      if (sheath) lit.color.set('#ffc05b');
      lit.emissive.set(sheath ? '#f28b23' : '#d88328');
      lit.emissiveIntensity = sheath ? 0.65 : 0.17;
      finishes.set(finish, lit);
    }
    return finishes;
  }, [runs]);
  useEffect(() => () => traced.forEach((material) => material.dispose()), [traced]);

  useLayoutEffect(() => showTrace(runs, traced, traceCircuit), [runs, traced, traceCircuit]);

  return (
    <group>
      <primitive object={model} scale={1 / BOARD_METRES_PER_UNIT} dispose={null} />
      {BOARD_CABLE_ENTRIES.map(({ circuitId, point: [x, y, z], kind }) => {
        const { w, t } = CABLE_SIZE[kind];
        return (
          <CableTag
            key={circuitId}
            circuitId={circuitId}
            width={w / BOARD_METRES_PER_UNIT}
            at={[x, y - 8 * MM, z + t / BOARD_METRES_PER_UNIT / 2]}
          />
        );
      })}
    </group>
  );
}
