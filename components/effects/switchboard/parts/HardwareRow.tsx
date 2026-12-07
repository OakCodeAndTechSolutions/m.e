'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Matrix4, type InstancedMesh, type Material } from 'three';

/** Identical fixed hardware along one rail shares its geometry and draw call. */
export function HardwareRow({
  xs,
  y,
  z,
  material,
  children,
  turnSlots = false,
}: {
  xs: readonly number[];
  y: number;
  z: number;
  material: Material;
  children: ReactNode;
  turnSlots?: boolean;
}) {
  const row = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = row.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    xs.forEach((x, index) => {
      matrix.makeRotationY(turnSlots ? index * 0.83 : 0).setPosition(x, y, z);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [xs, y, z, turnSlots]);
  return (
    <instancedMesh
      ref={row}
      args={[undefined, material, xs.length]}
      receiveShadow
      raycast={() => null}
    >
      {children}
    </instancedMesh>
  );
}
