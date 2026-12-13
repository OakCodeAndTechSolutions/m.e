'use client';

import { use } from 'react';
import { FrontSide, Mesh, MeshPhysicalMaterial } from 'three';
import { HOUSE_GLB } from './room-assets';
import { reflectGlass } from './room-reflections';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

function prepareRoomMaterials(asset: GLTF, url: string) {
  asset.scene.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const materials = Array.isArray(part.material) ? part.material : [part.material];
    for (const material of materials) {
      // The camera looks along these scans at shallow angles. Preserve the grain and weave
      // in the distance without raising the image resolution or sharpening normal maps.
      if (material.map) material.map.anisotropy = 4;
      if (url === HOUSE_GLB['dining-table'] && material.name === 'Natural oiled oak') {
        material.userData.roomSurface = 'dining';
      }
      if (url === HOUSE_GLB['kitchen-island'] && material.name === 'Pale veined stone') {
        material.userData.roomSurface = 'island';
      }
      if (
        material instanceof MeshPhysicalMaterial &&
        material.name === 'Clear polished float glass'
      ) {
        material.color.set('#ffffff');
        material.metalness = 1;
        material.clearcoat = 0;
        material.side = FrontSide;
        material.onBeforeCompile = reflectGlass;
      } else if (material.name === 'Oatmeal basketweave upholstery') {
        // Its painted contact shading predates the light bake, which darkens the same folds.
        material.userData.roomContact = 0.3;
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
    loader.load(url, (asset) => resolve(prepareRoomMaterials(asset, url)), undefined, reject);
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
