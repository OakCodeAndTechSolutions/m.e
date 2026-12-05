import { ShaderChunk, type MeshStandardMaterial } from 'three';

// The reflection panorama was captured at (4.15, 1.28, 2.93) inside the room.
// A ray reflected by an appliance intersects a wall before it reaches the horizon.
// Reproject that intersection into the capture to keep the window and floor at
// their actual heights as the viewer walks around a piece of polished steel.
export const reflectRoom: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 roomSurfacePoint;')
    .replace(
      '#include <project_vertex>',
      `
      #include <project_vertex>
      roomSurfacePoint = (modelMatrix * vec4(transformed, 1.0)).xyz;
    `
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 roomSurfacePoint;')
    .replace(
      '#include <envmap_physical_pars_fragment>',
      ShaderChunk.envmap_physical_pars_fragment.replace(
        'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );',
        `
        vec3 roomBounds = vec3(8.4, 2.7, 7.0);
        vec3 origin = clamp(roomSurfacePoint, vec3(0.001), roomBounds - vec3(0.001));
        vec3 direction = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), reflectVec))
                       * max(abs(reflectVec), vec3(0.0001));
        vec3 exitDistance = (mix(vec3(0.0), roomBounds, step(vec3(0.0), direction)) - origin) / direction;
        vec3 hit = origin + reflectVec * min(exitDistance.x, min(exitDistance.y, exitDistance.z));
        vec3 localRay = normalize(hit - vec3(4.15, 1.28, 2.93));
        reflectVec = normalize(mix(localRay, reflectVec, smoothstep(0.42, 0.88, roughness)));
        vec4 envMapColor = textureCubeUV(envMap, envMapRotation * reflectVec, roughness);
      `
      )
    );
};

/** Specular radiance from both interfaces of a clear, uncoated glass sheet.
 * The background is seen directly through the sheet. Attenuating a conventional
 * transparent PBR material would also attenuate its reflection a second time. */
export const reflectGlass: MeshStandardMaterial['onBeforeCompile'] = function (
  this: MeshStandardMaterial,
  shader,
  renderer
) {
  reflectRoom.call(this, shader, renderer);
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
