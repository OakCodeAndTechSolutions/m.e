import type { MeshStandardMaterial } from 'three';

/** Specular radiance from both interfaces of a clear, uncoated glass sheet.
 * The background is seen directly through the sheet. Attenuating a conventional
 * transparent PBR material would also attenuate its reflection a second time.
 * The panorama itself is fitted to the room's walls for every finish in room-gi.ts. */
export const reflectGlass: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float incidence = abs(dot(normalize(vViewPosition), normal));
    float fresnel = 0.042 + 0.958 * pow(1.0 - incidence, 5.0);
    diffuseColor.a = 2.0 * fresnel / (1.0 + fresnel);
    #include <opaque_fragment>
  `
  );
};
