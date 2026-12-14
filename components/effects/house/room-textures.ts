'use client';

import { useLoader } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import { NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three';

export type PbrMaps = {
  map: Texture;
  normalMap: Texture;
  roughnessMap: Texture;
};

function configure(
  tex: Texture,
  repeat: [number, number],
  colorSpace: Texture['colorSpace'] = NoColorSpace
) {
  tex.colorSpace = colorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
}

/** PBR (diff + OpenGL normal + roughness). Poly Haven ARM uses the green channel as roughness. */
export function useRepeatingPbr(
  urls: { diff: string; nor: string; arm?: string; rough?: string },
  repeat: [number, number]
): PbrMaps {
  const rx = repeat[0];
  const ry = repeat[1];
  const third = urls.arm ?? urls.rough;
  if (!third) throw new Error('PBR maps need arm or rough');
  // Only the configured clones are rendered. Keep their unconfigured sources off the GPU.
  const [map, normalMap, roughnessMap] = useLoader(TextureLoader, [urls.diff, urls.nor, third]);
  const clones = useMemo(
    () => ({ map: map.clone(), normalMap: normalMap.clone(), roughnessMap: roughnessMap.clone() }),
    [map, normalMap, roughnessMap]
  );
  useLayoutEffect(() => {
    configure(clones.map, [rx, ry], SRGBColorSpace);
    configure(clones.normalMap, [rx, ry]);
    configure(clones.roughnessMap, [rx, ry]);
  }, [clones, rx, ry]);
  useLayoutEffect(
    () => () => {
      clones.map.dispose();
      clones.normalMap.dispose();
      clones.roughnessMap.dispose();
    },
    [clones]
  );

  return clones;
}
