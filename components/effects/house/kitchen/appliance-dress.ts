import { Mesh, MeshStandardMaterial, Object3D } from 'three';

function dressMat(mat: MeshStandardMaterial, label: string) {
  const n = label.toLowerCase();

  const glass = /glass|translucent/.test(n);
  const rubber = /rubber|gasket|isolation/.test(n);
  const plastic = /plastic/.test(n) && !/metal|steel|chrome|aluminum|aluminium/.test(n);
  const chrome = /chrome|polished/.test(n);
  const steel =
    /stainless|brushed|steel|aluminum|aluminium|hood_metal|metal_|sink|radiator|body/.test(n) ||
    chrome;
  const paint = /smeg_red|toaster_body|candy_apple|hard_shiny_plastic_red/.test(n);

  if (glass) {
    mat.metalness = 0.08;
    mat.roughness = Math.max(mat.roughness, 0.06);
    if (mat.opacity >= 0.99) mat.opacity = 0.22;
    mat.transparent = true;
    mat.color.set('#d8dee6');
  } else if (rubber) {
    mat.map = null;
    mat.metalness = 0.02;
    mat.roughness = 0.86;
    mat.color.set('#1c1d1f');
  } else if (plastic) {
    mat.metalness = 0.04;
    mat.roughness = Math.max(mat.roughness, 0.42);
    if (!mat.map) mat.color.set('#d9dbe0');
  } else if (/toaster_body/.test(n)) {
    // TSF01CRAU's cream powder coat contrasts with the plated plinth, crown and lettering.
    mat.color.set('#e5e1cd');
    mat.metalness = 0.1;
    mat.roughness = 0.2;
  } else if (paint) {
    mat.metalness = Math.min(mat.metalness, 0.18);
    mat.roughness = Math.max(mat.roughness, 0.28);
  } else if (steel) {
    if (!mat.map) mat.color.set(chrome ? '#dfe3e8' : '#c5c9ce');
    mat.metalness = chrome ? 0.96 : 0.88;
    mat.roughness = chrome ? 0.16 : 0.3;
    if (/radiator/.test(n)) {
      mat.map = null;
      mat.color.set('#8b9096');
      mat.metalness = 0.72;
      mat.roughness = 0.42;
    }
  } else if (mat.roughness < 0.04 && mat.metalness > 0.5) {
    mat.roughness = 0.18;
  } else if (mat.metalness < 0.05 && /metal|hood|oven|gorenje/.test(n)) {
    mat.metalness = 0.82;
    mat.roughness = 0.32;
    if (!mat.map) mat.color.set('#c5c9ce');
  }

  mat.needsUpdate = true;
}

/** FittedGltf owns these materials. Keep the original texture maps. */
export function dressKitchenProduct(root: Object3D) {
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (mat instanceof MeshStandardMaterial) dressMat(mat, `${mesh.name} ${mat.name}`);
    }
  });
}

/** Both materials in the Lutz model have authored UVs: printed glass and the metal frame. */
export function dressCooktop(root: Object3D) {
  dressKitchenProduct(root);
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials as MeshStandardMaterial[]) {
      const ceramic = material.name === 'Material.009';
      material.metalness = ceramic ? 0 : 0.87;
      material.roughness = ceramic ? 0.085 : 0.31;
      material.emissiveIntensity = 0;
    }
  });
}
