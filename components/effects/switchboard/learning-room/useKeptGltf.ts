'use client';

import { use } from 'react';
import { FrontSide, Mesh, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import { reflectGlass, reflectRoom } from './room-reflections';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

function prepareRoomMaterials(asset: GLTF) {
  asset.scene.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const materials = Array.isArray(part.material) ? part.material : [part.material];
    for (const material of materials) {
      if (
        material instanceof MeshPhysicalMaterial &&
        material.name === 'Clear polished float glass'
      ) {
        material.color.set('#ffffff');
        material.metalness = 1;
        material.clearcoat = 0;
        material.side = FrontSide;
        material.onBeforeCompile = reflectGlass;
      } else if (
        material instanceof MeshStandardMaterial &&
        (material.metalness > 0.45 || material.roughness < 0.32)
      ) {
        material.onBeforeCompile = reflectRoom;
      }
    }
  });
  return asset;
}

const requests = new Map<string, Promise<GLTF>>();

export function loadKeptGltf(url: string): Promise<GLTF> {
  const existing = requests.get(url);
  if (existing) return existing;
  const promise = new Promise<GLTF>((resolve, reject) => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    // Strip query so relative texture paths resolve next to the asset file.
    const clean = url.split('?')[0] ?? url;
    const slash = clean.lastIndexOf('/');
    if (slash >= 0) loader.setResourcePath(clean.slice(0, slash + 1));
    loader.load(url, (asset) => resolve(prepareRoomMaterials(asset)), undefined, reject);
  }).catch((error: unknown) => {
    requests.delete(url);
    throw error;
  });
  requests.set(url, promise);
  return promise;
}

export function useKeptGltf(url: string): GLTF {
  return use(loadKeptGltf(url));
}

/** Preload failures are retried by the mounted consumer and handled by its boundary. */
export function preloadKeptGltf(url: string): void {
  void loadKeptGltf(url).catch(() => undefined);
}
