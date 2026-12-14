'use client';

import { useFrame } from '@react-three/fiber';
import { useRef, type RefObject } from 'react';
import { BoxGeometry, CylinderGeometry, Group, MeshStandardMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BufferGeometry } from 'three';

const nickel = new MeshStandardMaterial({ color: '#bec0bb', roughness: 0.3, metalness: 0.91 });
const zinc = new MeshStandardMaterial({ color: '#929995', roughness: 0.44, metalness: 0.74 });

function plate(w: number, h: number, d: number, x: number, y: number, z: number) {
  return new BoxGeometry(w, h, d).translate(x, y, z);
}

function head(x: number, y: number, z: number, radius: number) {
  return new CylinderGeometry(radius * 0.87, radius, 0.0016, 12)
    .rotateX(-Math.PI / 2)
    .translate(x, y, z);
}

function batch(parts: BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return geometry;
}

// The oval boss is bored into the door back. Its flange, two screws and knuckle project
// behind the door; the cruciform plate is screwed to the horizontal pair of system holes.
const boss = batch([
  head(0.022, 0, -0.001, 0.018),
  plate(0.014, 0.054, 0.0018, 0.018, 0, -0.0017),
  head(0.018, -0.0215, -0.003, 0.0036),
  head(0.018, 0.0215, -0.003, 0.0036),
  plate(0.019, 0.014, 0.005, 0.021, 0, -0.0038),
]);
const mountingPlate = batch([
  plate(0.003, 0.044, 0.015, 0.017, 0, -0.038),
  plate(0.008, 0.011, 0.06, 0.0205, 0, -0.044),
  plate(0.01, 0.016, 0.035, 0.024, 0, -0.044),
]);
const link = batch([
  plate(0.003, 0.012, 1, -0.0045, 0, 0.5),
  plate(0.003, 0.012, 1, 0.0045, 0, 0.5),
  plate(0.011, 0.002, 0.58, 0, 0.0055, 0.3),
]);

export function CabinetHinges({
  height,
  right,
  pivot,
}: {
  height: number;
  right: boolean;
  pivot: RefObject<Group | null>;
}) {
  const assembly = useRef<Group>(null);
  const cups = useRef<Group>(null);
  const arms = useRef<Group>(null);
  const last = useRef(-1);
  const setbacks = [0.095, height - 0.095];
  useFrame(() => {
    if (!pivot.current || !assembly.current || !cups.current || !arms.current) return;
    const opening = Math.abs(pivot.current.rotation.y);
    if (opening === last.current) return;
    last.current = opening;
    assembly.current.visible = opening > 0.007;
    if (!assembly.current.visible) return;
    cups.current.rotation.y = -opening;
    const dx = 0.021 * Math.cos(opening) + 0.005 * Math.sin(opening) - 0.024;
    const dz = 0.021 * Math.sin(opening) - 0.005 * Math.cos(opening) + 0.029;
    arms.current.rotation.y = Math.atan2(dx, dz);
    arms.current.scale.z = Math.hypot(dx, dz);
  });
  return (
    <group ref={assembly} scale-x={right ? -1 : 1} visible={false} dispose={null}>
      <group ref={cups}>
        {setbacks.map((y) => (
          <mesh key={y} geometry={boss} material={nickel} position-y={y} raycast={() => null} />
        ))}
      </group>
      {setbacks.map((y) => (
        <mesh
          key={y}
          geometry={mountingPlate}
          material={zinc}
          position-y={y}
          raycast={() => null}
        />
      ))}
      <group ref={arms} position={[0.024, 0, -0.029]}>
        {setbacks.map((y) => (
          <mesh key={y} geometry={link} material={nickel} position-y={y} raycast={() => null} />
        ))}
      </group>
    </group>
  );
}

// Fixed and moving channels overlap under the drawer floor through its full travel.
export function DrawerRunners({
  width,
  depth,
  moving,
}: {
  width: number;
  depth: number;
  moving: boolean;
}) {
  return (
    <group>
      {[0.023, width - 0.023].map((x) => (
        <mesh
          key={x}
          position={[x, moving ? 0.006 : 0.001, -depth / 2]}
          material={moving ? nickel : zinc}
          raycast={() => null}
        >
          <boxGeometry args={[moving ? 0.012 : 0.018, moving ? 0.008 : 0.005, depth]} />
        </mesh>
      ))}
    </group>
  );
}
