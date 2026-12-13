'use client';

import { useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import {
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Object3D,
  type Texture,
} from 'three';
import prints from './board-prints.json';
import { BOARD_METRES_PER_UNIT, MM } from './din';
import type { HOUSE_GLB } from './learning-room/room-assets';
import { HOUSE_GLB as GLB } from './learning-room/room-assets';
import { useKeptGltf } from './learning-room/useKeptGltf';

const PRINT_SHEET = '/models/learning-room/optimized/house/board-prints.webp?v=2';

type BoardAsset = Extract<keyof typeof HOUSE_GLB, `board-${string}`>;
export type PrintName = keyof typeof prints;

function configureSheet(texture: Texture) {
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 8;
}

/** Every label, rating and card on the board is typeset on this one sheet. */
function usePrintSheet() {
  return useTexture(PRINT_SHEET, configureSheet);
}

/** GLTFLoader strips punctuation from node names but keeps the authored name here. */
export const partName = (node: Object3D) => String(node.userData.name ?? node.name);

const prepared = new WeakSet<Object3D>();

function prepare(scene: Object3D, sheet: Texture) {
  if (prepared.has(scene)) return;
  prepared.add(scene);
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const material = node.material;
    node.castShadow = node.receiveShadow = true;
    node.raycast = () => undefined;
    if (!(material instanceof MeshStandardMaterial)) return;
    if (material.name === 'Printed surfaces') {
      // Ink has no thickness and casts no shadow on the surface it is printed on.
      node.castShadow = false;
      material.transparent = true;
      material.depthWrite = false;
      material.polygonOffset = true;
      material.polygonOffsetFactor = material.polygonOffsetUnits = -1;
    } else if (material.name !== 'Earth insulation') return;
    material.map = sheet;
    material.needsUpdate = true;
  });
}

/** A named assembly of the Blender board, in metres about the centre of the tub. */
export function useBoardModel(asset: BoardAsset) {
  const { scene } = useKeptGltf(GLB[asset]);
  const sheet = usePrintSheet();
  return useMemo(() => {
    prepare(scene, sheet);
    return scene;
  }, [scene, sheet]);
}

export function BoardModel({ asset }: { asset: BoardAsset }) {
  const source = useBoardModel(asset);
  const model = useMemo(() => source.clone(true), [source]);
  return <primitive object={model} scale={1 / BOARD_METRES_PER_UNIT} dispose={null} />;
}

const planes = new Map<PrintName, PlaneGeometry>();

function printPlane(name: PrintName) {
  const existing = planes.get(name);
  if (existing) return existing;
  const { uv, size } = prints[name];
  const plane = new PlaneGeometry(size[0]! * MM, size[1]! * MM);
  const coordinates = plane.getAttribute('uv');
  for (let i = 0; i < coordinates.count; i++) {
    const u = coordinates.getX(i) ? uv[2]! : uv[0]!;
    const v = coordinates.getY(i) ? uv[3]! : uv[1]!;
    coordinates.setXY(i, u, 1 - v);
  }
  planes.set(name, plane);
  return plane;
}

/** Pad printing on a moulding, at its physical size. */
export function Print({ name, at }: { name: PrintName; at: [number, number, number] }) {
  const map = usePrintSheet();
  return (
    <mesh
      geometry={printPlane(name)}
      position={at}
      receiveShadow
      raycast={() => null}
      dispose={null}
    >
      <meshStandardMaterial
        map={map}
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
        roughness={0.5}
      />
    </mesh>
  );
}
