'use client';

import { useSwitchboard } from '../SwitchboardContext';

import { useTexture } from '@react-three/drei';
import { Suspense, useLayoutEffect, useMemo } from 'react';
import { useCoarsePointer } from '@/lib/hooks';
import {
  BackSide,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type Texture,
} from 'three';
import { reflectGlass } from './room-reflections';
import { useSurfaceOcclusion, type RoomSurface } from './surface-occlusion';
import { DiningSet } from './DiningSet';
import { FRAME } from './exposed-wall';
import { HouseModel } from './HouseModel';
import { POLYHAVEN } from './room-assets';
import { DINING, GUM, ISLAND, ROOM } from './room-layout';
import { useRepeatingPbr } from './room-textures';

type V3 = [number, number, number];

export function PaintedPlaster({
  size,
  color,
  bounce = 0,
  ceiling = false,
  surface,
}: {
  size: [number, number];
  color: string;
  bounce?: number;
  ceiling?: boolean;
  surface?: RoomSurface;
}) {
  const visibility = useSurfaceOcclusion(surface ?? 'kitchen');
  const maps = useRepeatingPbr(POLYHAVEN.whitePlaster, size);
  return (
    <meshStandardMaterial
      {...maps}
      {...(surface ? visibility : {})}
      color={color}
      roughness={ceiling ? 1 : 0.92}
      normalScale={ceiling ? [0.045, 0.045] : [0.09, 0.09]}
      emissive={color}
      emissiveIntensity={bounce}
    />
  );
}

/** The three lined walls share the warm white of the Dulux Natural White interior photographs. */
function Plaster({ at, size }: { at: V3; size: V3 }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <PaintedPlaster
        size={[Math.max(size[0], size[2]), size[1]]}
        color="#f4f2ed"
        surface={size[0] < size[2] ? 'window' : at[2] < 0 ? 'kitchen' : 'gallery'}
      />
    </mesh>
  );
}

/**
 * Lined walls. The kitchen and lounge linings run on into the corners behind the open
 * board wall's end studs, as they would on site.
 */
export function FinishedInterior({ daylight, furnish }: { daylight: boolean; furnish: boolean }) {
  const { width: w, depth: d, height: h } = ROOM;
  const lined = w - FRAME.back;
  return (
    <group>
      <Plaster at={[(w + FRAME.back) / 2, h / 2, -0.008]} size={[lined, h, 0.012]} />
      <Plaster at={[(w + FRAME.back) / 2, h / 2, d + 0.008]} size={[lined, h, 0.012]} />

      {/* A real opening: the right wall is built around the glazing. */}
      <Plaster at={[w + 0.025, h / 2, 0.66]} size={[0.08, h, 1.32]} />
      <Plaster at={[w + 0.025, h / 2, 6.24]} size={[0.08, h, 1.52]} />
      <Plaster at={[w + 0.025, 0.36, 3.4]} size={[0.08, 0.72, 4.16]} />
      <Plaster at={[w + 0.025, 2.52, 3.4]} size={[0.08, 0.36, 4.16]} />
      <group position={[w - 0.015, 1.53, 3.4]} rotation={[0, -Math.PI / 2, 0]}>
        {furnish && (
          <Suspense fallback={null}>
            <HouseModel asset="window-joinery" at={[0, 0, 0]} />
            <HouseModel asset="window-curtain" at={[-1.82, 1.132, 0.158]} scale={[1.2, 1, 0.87]} />
            <HouseModel
              asset="window-curtain"
              at={[2.025, 1.132, 0.158]}
              scale={[-0.85, 1, 1.08]}
            />
          </Suspense>
        )}
        {[-1.533, -0.522, 0.522, 1.533].map((centre) => (
          <mesh
            key={centre}
            position={[centre, 0, Math.abs(centre) > 1 ? -0.084 : -0.056]}
            raycast={() => null}
          >
            <planeGeometry args={[0.964, 1.45]} />
            <meshPhysicalMaterial
              color="#ffffff"
              roughness={0.025}
              metalness={1}
              ior={1.52}
              transparent
              onBeforeCompile={reflectGlass}
              depthWrite={false}
              envMapIntensity={1}
            />
          </mesh>
        ))}
      </group>
      {furnish && (
        <Suspense fallback={null}>
          <GardenBackdrop daylight={daylight} />
          <HouseModel asset="room-mouldings" at={[0, 0, 0]} />
        </Suspense>
      )}
    </group>
  );
}

export function DiningFurnishings() {
  return (
    <>
      <DiningSet />
      <HouseModel asset="potted-plant" at={[GUM.x, 0, GUM.z]} scale={1.6} />
    </>
  );
}

/** Project the garden photograph onto a ground plane at its original camera height. */
function configureGardenMap(texture: Texture) {
  texture.colorSpace = SRGBColorSpace;
}

function GardenBackdrop({ daylight }: { daylight: boolean }) {
  const map = useTexture(
    '/models/learning-room/optimized/house/garden-sphere.webp',
    configureGardenMap
  );
  const garden = useMemo(() => {
    // The lawn lies below the source camera; the photographed border and fence
    // stand upright. A single ground projection stretches their foliage onto the grass.
    const geometry = new SphereGeometry(1, 144, 96);
    geometry.scale(1, 1, -1);
    const vertices = geometry.getAttribute('position');
    const ray = new Vector3();
    for (let i = 0; i < vertices.count; i++) {
      ray.fromBufferAttribute(vertices, i);
      const ground = ray.y < 0 ? -1.58 / ray.y : Infinity;
      const horizon = Math.hypot(ray.x, ray.z);
      const border = horizon > 0.001 ? 7.6 / horizon : Infinity;
      // Keep treetops and the sky beyond the foreground fence.
      const sky = Math.min(1, Math.max(0, (ray.y - 0.22) / 0.38));
      const distance = Math.min(ground, Math.min(26, border) * (1 - sky) + 26 * sky);
      ray.multiplyScalar(distance);
      vertices.setXYZ(i, ray.x, ray.y, ray.z);
    }
    geometry.computeBoundingSphere();
    const dome = new Mesh(geometry, new MeshBasicMaterial({ map, depthWrite: false, fog: false }));
    // The near side of the projected lawn and fence can enter the room behind
    // the panorama camera. Only the scenery outside the glazing belongs in view.
    dome.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float gardenX;')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\ngardenX = (modelMatrix * vec4(transformed, 1.0)).x;'
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float gardenX;')
        .replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif (gardenX < 8.5) discard;'
        );
    };
    dome.raycast = () => {};
    return dome;
  }, [map]);
  useLayoutEffect(() => {
    // The source is exposed for the garden; a camera metered for the room sees brighter glazing.
    garden.material.color.set(daylight ? '#ffffff' : '#56647f').multiplyScalar(daylight ? 1.85 : 1);
  }, [daylight, garden]);
  useLayoutEffect(
    () => () => {
      garden.geometry.dispose();
      garden.material.dispose();
    },
    [garden]
  );
  return <primitive object={garden} position={[ROOM.width + 1.4, 1.39, 3.4]} rotation-y={-0.25} />;
}

function FixturePool({
  x,
  y,
  z,
  level,
  angle,
  intensity,
  shadow = false,
}: {
  x: number;
  y: number;
  z: number;
  level: number;
  angle: number;
  intensity: number;
  shadow?: boolean;
}) {
  const target = useMemo(() => new Object3D(), []);
  const { coarse } = useCoarsePointer();
  return (
    <>
      <primitive object={target} position={[x, 0, z]} />
      <spotLight
        position={[x, y, z]}
        target={target}
        angle={angle}
        penumbra={0.85}
        decay={2}
        distance={7}
        intensity={level * intensity}
        color="#ffe2bd"
        castShadow={shadow}
        shadow-mapSize={coarse ? [512, 512] : [1024, 1024]}
        shadow-camera-near={0.08}
        shadow-camera-far={7}
        shadow-bias={-0.00015}
        shadow-normalBias={0.006}
      />
    </>
  );
}

const PENDANTS = [
  { x: ISLAND.x - 0.44, z: ISLAND.z, scale: 1 },
  { x: ISLAND.x + 0.44, z: ISLAND.z, scale: 1 },
  { x: DINING.x, z: DINING.z, scale: 1.18 },
];

/** Recessed downlights share the same switched circuits as the wall fittings. */
export function CeilingLights({
  kitchenOn,
  loungeLevel,
}: {
  kitchenOn: boolean;
  loungeLevel: number;
}) {
  const { coverOpen } = useSwitchboard();
  return (
    <group>
      <Suspense fallback={null}>
        {PENDANTS.map(({ x, z, scale }) => (
          <HouseModel
            key={x}
            asset="pendant"
            at={[x, ROOM.height, z]}
            scale={scale}
            emissive={kitchenOn ? 0.38 : 0}
          />
        ))}
      </Suspense>
      {[
        { x: 2, z: 1.5, level: kitchenOn ? 1 : 0 },
        { x: 4.4, z: 1.5, level: kitchenOn ? 1 : 0 },
        { x: 2, z: 5.5, level: loungeLevel },
        { x: 4.4, z: 5.5, level: loungeLevel },
      ].map(({ x, z, level }) => (
        <group key={`${x}-${z}`} position={[x, ROOM.height - 0.007, z]}>
          <mesh rotation-x={Math.PI / 2}>
            <ringGeometry args={[0.044, 0.055, 48]} />
            <meshStandardMaterial color="#f2f1eb" roughness={0.35} />
          </mesh>
          <mesh position-y={0.0024}>
            <cylinderGeometry args={[0.0405, 0.044, 0.0048, 48, 1, true]} />
            <meshStandardMaterial color="#d5d5cd" roughness={0.42} side={BackSide} />
          </mesh>
          <mesh position-y={0.0046} rotation-x={Math.PI / 2}>
            <circleGeometry args={[0.0406, 48]} />
            <meshStandardMaterial
              color="#ebeae4"
              emissive="#ffeaca"
              emissiveIntensity={level * 2.5}
            />
          </mesh>
        </group>
      ))}
      {/* Aim beams from the actual lenses. The board inspection light takes over the lounge shadow slot while the door is open. */}
      {[
        { z: 1.5, level: kitchenOn ? 1 : 0 },
        { z: 5.5, level: loungeLevel },
      ].flatMap(({ z, level }) =>
        [2, 4.4].map((x, index) => (
          <FixturePool
            key={`${x}-${z}`}
            x={x}
            y={ROOM.height - 0.03}
            z={z}
            level={level}
            angle={0.71}
            intensity={11}
            shadow={index === 0 && (z === 1.5 || !coverOpen)}
          />
        ))
      )}
      {PENDANTS.map(({ x, z, scale }) => (
        <FixturePool
          key={`${x}-${z}`}
          x={x}
          y={ROOM.height - 0.867 * scale}
          z={z}
          level={kitchenOn ? 1 : 0}
          angle={0.64}
          intensity={4.2}
        />
      ))}
    </group>
  );
}
