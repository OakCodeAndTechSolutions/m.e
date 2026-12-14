'use client';

import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  Box3,
  Euler,
  Group,
  Mesh,
  Object3D,
  Vector3,
  type Material,
  type BufferGeometry,
} from 'three';
import { useKeptGltf } from '../scene/useKeptGltf';

type FitMode = 'contain' | 'width' | 'stretch';

function rotatedAabb(
  min: Vector3,
  max: Vector3,
  scale: [number, number, number],
  localOffset: [number, number, number],
  euler: Euler
) {
  const box = new Box3();
  const v = new Vector3();
  for (const x of [min.x, max.x]) {
    for (const y of [min.y, max.y]) {
      for (const z of [min.z, max.z]) {
        v.set(
          x * scale[0] + localOffset[0],
          y * scale[1] + localOffset[1],
          z * scale[2] + localOffset[2]
        ).applyEuler(euler);
        box.expandByPoint(v);
      }
    }
  }
  return box;
}

export type AlignMode = 'bottom' | 'center' | 'top';

function measureVisible(
  box: Box3,
  maxSize: [number, number, number],
  align: AlignMode,
  pin: 'center' | 'front' | 'back',
  fit: FitMode,
  preScale: number,
  rotation: [number, number, number],
  pinPad: number
) {
  const size = box.getSize(new Vector3());
  const minDim = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(minDim) || minDim < 1e-6) {
    return {
      localOffset: [0, 0, 0] as [number, number, number],
      worldShift: [0, 0, 0] as [number, number, number],
      scale: [1, 1, 1] as [number, number, number],
    };
  }

  const euler = new Euler(rotation[0], rotation[1], rotation[2], 'XYZ');
  const center = box.getCenter(new Vector3());
  const pre: [number, number, number] = [preScale, preScale, preScale];
  const preOff: [number, number, number] = [
    -center.x * preScale,
    -center.y * preScale,
    -center.z * preScale,
  ];
  const world0 = rotatedAabb(box.min, box.max, pre, preOff, euler).getSize(new Vector3());

  const sx = maxSize[0] / Math.max(world0.x, 1e-6);
  const sy = maxSize[1] / Math.max(world0.y, 1e-6);
  const sz = maxSize[2] / Math.max(world0.z, 1e-6);
  const s = fit === 'width' ? sx : Math.min(sx, sy, sz);
  const scale: [number, number, number] =
    fit === 'stretch'
      ? [sx * preScale, sy * preScale, sz * preScale]
      : [s * preScale, s * preScale, s * preScale];

  const localOffset: [number, number, number] = [
    -center.x * scale[0],
    -center.y * scale[1],
    -center.z * scale[2],
  ];
  const aabb = rotatedAabb(box.min, box.max, scale, localOffset, euler);
  return {
    scale,
    localOffset,
    worldShift: [
      -(aabb.min.x + aabb.max.x) / 2,
      align === 'bottom'
        ? -aabb.min.y
        : align === 'top'
          ? -aabb.max.y
          : -(aabb.min.y + aabb.max.y) / 2,
      pin === 'back'
        ? -aabb.min.z
        : pin === 'front'
          ? -(aabb.max.z - pinPad)
          : -(aabb.min.z + aabb.max.z) / 2,
    ] as [number, number, number],
  };
}

type FittedGltfProps = {
  url: string;
  maxSize: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  align?: AlignMode;
  pin?: 'center' | 'front' | 'back';
  /** When pin=front, sit this far behind the AABB front so handles can project past the joinery. */
  pinPad?: number;
  /** Applied once to the local instance before measuring it. */
  prepare?: (root: Object3D) => void;
  fit?: FitMode;
  /** Convert mm (0.001) or cm (0.01) or inches (0.0254) to metres before fitting. */
  preScale?: number;
  onReady?: (root: Object3D) => void;
  children?: ReactNode;
};

export function FittedGltf({
  url,
  maxSize,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  align = 'bottom',
  pin = 'center',
  pinPad = 0,
  prepare,
  fit = 'contain',
  preScale = 1,
  onReady,
  children,
}: FittedGltfProps) {
  const { scene } = useKeptGltf(url);
  const wrap = useRef<Group>(null);
  const onReadyRef = useRef(onReady);
  useLayoutEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  // Clone materials once per instance. Loaded geometry and textures remain shared.
  const { instance, bounds } = useMemo(() => {
    const model = scene.clone(true);
    model.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      part.material = Array.isArray(part.material)
        ? part.material.map((material: Material) => material.clone())
        : part.material.clone();
    });
    prepare?.(model);
    // Measure the closed appliance before it is fitted or animated.
    model.updateWorldMatrix(true, true);
    const bounds = new Box3();
    model.traverseVisible((part) => {
      if (part instanceof Mesh) bounds.expandByObject(part);
    });
    return { instance: model, bounds };
  }, [scene, prepare]);

  const [width, height, depth] = maxSize;
  const [rx, ry, rz] = rotation;
  const fitResult = useMemo(() => {
    return measureVisible(
      bounds,
      [width, height, depth],
      align,
      pin,
      fit,
      preScale,
      [rx, ry, rz],
      pinPad
    );
  }, [bounds, width, height, depth, align, pin, pinPad, fit, preScale, rx, ry, rz]);

  useLayoutEffect(() => {
    const sourceGeometry = new Set<BufferGeometry>();
    scene.traverse((part) => {
      if (part instanceof Mesh) sourceGeometry.add(part.geometry);
    });
    const owned = new Set<{ dispose(): void }>();
    instance.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      part.castShadow = part.receiveShadow = true;
      // Separate hit boxes own input, including the oven's moving handle.
      part.raycast = () => undefined;
      for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
        owned.add(material);
      }
      // The oven clock and extended hood create private geometry during preparation.
      if (!sourceGeometry.has(part.geometry)) owned.add(part.geometry);
    });
    return () => owned.forEach((resource) => resource.dispose());
  }, [instance, scene]);

  useLayoutEffect(() => {
    if (!wrap.current) return;
    wrap.current.updateWorldMatrix(true, true);
    onReadyRef.current?.(wrap.current);
  }, [instance, fitResult]);

  return (
    <group position={position}>
      <group position={fitResult.worldShift}>
        <group rotation={rotation}>
          <group ref={wrap} position={fitResult.localOffset} scale={fitResult.scale}>
            <primitive object={instance} dispose={null} />
            {/* Children share the fitted model frame (scale + pin + rotation). */}
            {children}
          </group>
        </group>
      </group>
    </group>
  );
}
