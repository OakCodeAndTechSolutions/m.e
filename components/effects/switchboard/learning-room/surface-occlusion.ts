import { useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import { Vector3, type MeshStandardMaterial } from 'three';

const acrossX = new Vector3(1 / 8.4, 0, 0);
const acrossZ = new Vector3(0, 0, 1 / 7);
const upY = new Vector3(0, 1 / 2.7, 0);
const projections = {
  floor: [0, acrossX, acrossZ],
  ceiling: [1, acrossX, acrossZ],
  kitchen: [2, acrossX, upY],
  gallery: [3, acrossX, upY],
  window: [4, acrossZ, upY],
} as const;
export type RoomSurface = keyof typeof projections;

/** Each strip contains the ambient visibility of one surface in world metres.
 * Keeping these coordinates separate leaves the material scan at its physical scale. */
export function useSurfaceOcclusion(surface: RoomSurface) {
  const atlas = useTexture('/models/learning-room/optimized/reference/room-occlusion.png');
  return useMemo(() => {
    const [band, uAxis, vAxis] = projections[surface];
    const project: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
      shader.uniforms.roomUAxis = { value: uAxis };
      shader.uniforms.roomVAxis = { value: vAxis };
      shader.uniforms.roomAtlasBand = { value: band };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform vec3 roomUAxis;\nuniform vec3 roomVAxis;\nuniform float roomAtlasBand;'
        )
        .replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        vec3 p = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vec2 roomUV = clamp(vec2(dot(p, roomUAxis), dot(p, roomVAxis)), vec2(.0017, .0032), vec2(.9983, .9968));
        vAoMapUv = vec2(roomUV.x, (roomAtlasBand + roomUV.y) / 5.0);
      `
        );
    };
    return {
      aoMap: atlas,
      onBeforeCompile: project,
      customProgramCacheKey: () => 'room-surface-ao',
    };
  }, [atlas, surface]);
}
