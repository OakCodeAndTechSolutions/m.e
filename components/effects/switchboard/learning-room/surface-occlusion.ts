import { useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import type { MeshStandardMaterial } from 'three';

const projections = {
  floor: [0, 'p.xz / vec2(8.4, 7.0)'],
  ceiling: [1, 'p.xz / vec2(8.4, 7.0)'],
  kitchen: [2, 'p.xy / vec2(8.4, 2.7)'],
  gallery: [3, 'p.xy / vec2(8.4, 2.7)'],
  window: [4, 'p.zy / vec2(7.0, 2.7)'],
} as const;
export type RoomSurface = keyof typeof projections;

/** Each strip contains the ambient visibility of one surface in world metres.
 * Keeping these coordinates separate leaves the material scan at its physical scale. */
export function useSurfaceOcclusion(surface: RoomSurface) {
  const atlas = useTexture('/models/learning-room/optimized/reference/room-occlusion.png');
  return useMemo(() => {
    const [band, coords] = projections[surface];
    const project: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        vec3 p = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vec2 roomUV = clamp(${coords}, vec2(.0017, .0032), vec2(.9983, .9968));
        vAoMapUv = vec2(roomUV.x, (${band}.0 + roomUV.y) / 5.0);
      `
      );
    };
    return { aoMap: atlas, onBeforeCompile: project, customProgramCacheKey: () => surface };
  }, [atlas, surface]);
}
