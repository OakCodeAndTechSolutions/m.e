'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Matrix4, Mesh, type InstancedMesh, type Object3D } from 'three';
import { partName, useBoardModel } from '../BoardModel';
import { BOARD, CIRCUITS, mainSwitchX, rcboX } from '../circuit-data';
import { useHoveredDevice } from '../SwitchboardContext';
import { BOARD_METRES_PER_UNIT } from '../din';

const MODULE_SCALE = 1 / BOARD_METRES_PER_UNIT;
const RCBO_X = CIRCUITS.map((c) => rcboX(c.index));
const ISOLATOR_X = [mainSwitchX()];

type DevicePartName = 'device-rcbo' | 'device-main' | 'lever-rcbo' | 'lever-main' | 'test-button';

function findPart(scene: Object3D, name: DevicePartName) {
  const part = scene.children.find((node) => partName(node) === name);
  if (!part) throw new Error(`The switchboard model has no ${name}`);
  return part;
}

/** One moving part of a device, authored about its own pivot. */
export function DevicePart({ name }: { name: DevicePartName }) {
  const scene = useBoardModel('board-devices');
  const part = useMemo(() => findPart(scene, name).clone(true), [scene, name]);
  return <primitive object={part} scale={MODULE_SCALE} dispose={null} />;
}

/** Each finish of the moulding is one instanced draw along the rail. */
function MouldInstances({
  part,
  positions,
  hoveredIndex,
}: {
  part: Mesh;
  positions: number[];
  hoveredIndex: number;
}) {
  const ref = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new Matrix4().makeScale(MODULE_SCALE, MODULE_SCALE, MODULE_SCALE);
    for (const [i, x] of positions.entries()) {
      mesh.setMatrixAt(i, matrix.setPosition(x, BOARD.railY, 0));
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [positions]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const tint = new Color();
    for (let i = 0; i < positions.length; i++) {
      mesh.setColorAt(i, i === hoveredIndex ? tint.set('#ffe9c8') : tint.setRGB(1, 1, 1));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [hoveredIndex, positions.length]);

  return (
    <instancedMesh
      ref={ref}
      args={[part.geometry, part.material, positions.length]}
      dispose={null}
      castShadow={part.castShadow}
      receiveShadow
      raycast={() => null}
    />
  );
}

function Moulds({
  name,
  positions,
  hoveredIndex,
}: {
  name: 'device-rcbo' | 'device-main';
  positions: number[];
  hoveredIndex: number;
}) {
  const scene = useBoardModel('board-devices');
  const parts = useMemo(() => {
    const meshes: Mesh[] = [];
    findPart(scene, name).traverse((node) => {
      if (node instanceof Mesh) meshes.push(node);
    });
    return meshes;
  }, [scene, name]);

  return parts.map((part) => (
    <MouldInstances key={part.uuid} part={part} positions={positions} hoveredIndex={hoveredIndex} />
  ));
}

export function DeviceRow() {
  const hovered = useHoveredDevice();
  return (
    <group>
      <Moulds
        name="device-main"
        positions={ISOLATOR_X}
        hoveredIndex={hovered === 'main' ? 0 : -1}
      />
      <Moulds
        name="device-rcbo"
        positions={RCBO_X}
        hoveredIndex={CIRCUITS.findIndex((c) => c.id === hovered)}
      />
    </group>
  );
}
