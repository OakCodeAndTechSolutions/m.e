'use client';

import { useEffect, useMemo } from 'react';
import { MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, type Mesh } from 'three';
import type { Vec3 } from '../circuit-data';
import { HOUSE_GLB } from './room-assets';
import { useKeptGltf } from './useKeptGltf';

/** A slanting ray travels through more yarn than one looking straight through the sheet. */
const linenAtGrazingAngles: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float linenIncidence = max(0.25, abs(dot(normalize(vViewPosition), normal)));
    diffuseColor.a = 1.0 - pow(1.0 - diffuseColor.a, 1.0 / linenIncidence);
    #include <opaque_fragment>
  `
  );
};

/** Blender exports already use the scene's scale and placement origin. */
export function HouseModel({
  asset,
  at,
  yaw = 0,
  scale = 1,
  castShadow = true,
  emissive = 0,
}: {
  asset: keyof typeof HOUSE_GLB;
  at: Vec3;
  yaw?: number;
  scale?: number | Vec3;
  castShadow?: boolean;
  emissive?: number;
}) {
  const { scene } = useKeptGltf(HOUSE_GLB[asset]);
  const { model, globeMaterials, clothMaterials, clothDepth } = useMemo(() => {
    const copy = scene.clone(true);
    const globeMaterials: MeshStandardMaterial[] = [];
    const clothMaterials: MeshStandardMaterial[] = [];
    // Directional and spot shadows sample the open weave of the curtain's colour
    // texture. This allows the window light to pass between the yarns.
    const clothDepth =
      asset === 'window-curtain'
        ? new MeshDepthMaterial({ depthPacking: RGBADepthPacking, alphaHash: true })
        : null;
    copy.traverse((part) => {
      const mesh = part as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      mesh.raycast = () => null;
      if (clothDepth && mesh.material instanceof MeshStandardMaterial) {
        const linen = mesh.material.clone();
        linen.onBeforeCompile = linenAtGrazingAngles;
        // Sheer cloth passes on much of the light arriving at its other face.
        linen.userData = { roomTranslucent: true };
        mesh.material = linen;
        mesh.customDepthMaterial = clothDepth;
        // A low-resolution depth map cannot represent shadowing a 1 mm sheet
        // by its opposite face. The folded weave itself filters outgoing light.
        mesh.receiveShadow = false;
        clothMaterials.push(linen);
      }
      if (
        asset === 'pendant' &&
        mesh.material instanceof MeshStandardMaterial &&
        /globe|glass/.test(mesh.material.name)
      ) {
        const globe = mesh.material.clone();
        globe.emissive.set('#ffe9cf');
        mesh.material = globe;
        globeMaterials.push(globe);
      }
    });
    return { model: copy, globeMaterials, clothMaterials, clothDepth };
  }, [asset, scene, castShadow]);
  useEffect(() => () => globeMaterials.forEach((material) => material.dispose()), [globeMaterials]);
  useEffect(() => () => clothMaterials.forEach((material) => material.dispose()), [clothMaterials]);
  useEffect(() => () => clothDepth?.dispose(), [clothDepth]);
  useEffect(() => {
    globeMaterials.forEach((material) => {
      material.emissiveIntensity = emissive;
    });
  }, [globeMaterials, emissive]);
  return (
    <group position={at} rotation-y={yaw} scale={scale}>
      <primitive object={model} dispose={null} />
    </group>
  );
}
