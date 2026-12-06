'use client';

import { useLoader } from '@react-three/fiber';
import { useLayoutEffect, useMemo } from 'react';
import { NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three';

export type PbrMaps = {
  map: Texture;
  normalMap: Texture;
  roughnessMap: Texture;
};

function prepColor(tex: Texture, repeat: [number, number]) {
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
}

function prepData(tex: Texture, repeat: [number, number]) {
  tex.colorSpace = NoColorSpace;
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
    prepColor(clones.map, [rx, ry]);
    prepData(clones.normalMap, [rx, ry]);
    prepData(clones.roughnessMap, [rx, ry]);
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

/** PBR with a metalness map (foil sarking). Clones so each sheet can repeat differently. */
export function useRepeatingPbrMetal(
  urls: { diff: string; nor: string; rough: string; metal: string },
  repeat: [number, number]
): PbrMaps & { metalnessMap: Texture } {
  const rx = repeat[0];
  const ry = repeat[1];
  const [map, normalMap, roughnessMap, metalnessMap] = useLoader(TextureLoader, [
    urls.diff,
    urls.nor,
    urls.rough,
    urls.metal,
  ]);
  const clones = useMemo(
    () => ({
      map: map.clone(),
      normalMap: normalMap.clone(),
      roughnessMap: roughnessMap.clone(),
      metalnessMap: metalnessMap.clone(),
    }),
    [map, normalMap, roughnessMap, metalnessMap]
  );
  useLayoutEffect(() => {
    prepColor(clones.map, [rx, ry]);
    prepData(clones.normalMap, [rx, ry]);
    prepData(clones.roughnessMap, [rx, ry]);
    prepData(clones.metalnessMap, [rx, ry]);
  }, [clones, rx, ry]);
  useLayoutEffect(
    () => () => {
      clones.map.dispose();
      clones.normalMap.dispose();
      clones.roughnessMap.dispose();
      clones.metalnessMap.dispose();
    },
    [clones]
  );
  return clones;
}

export function useSizedPbr(
  urls: { diff: string; nor: string; arm?: string; rough?: string },
  size: [number, number],
  tileMeters = 0.2,
  rotation = 0,
  minRepeat = 0.35
): PbrMaps {
  const third = urls.arm ?? urls.rough;
  if (!third) throw new Error('PBR maps need arm or rough');
  const [map, normalMap, roughnessMap] = useLoader(TextureLoader, [urls.diff, urls.nor, third]);
  const clones = useMemo(
    () => ({
      map: map.clone(),
      normalMap: normalMap.clone(),
      roughnessMap: roughnessMap.clone(),
    }),
    [map, normalMap, roughnessMap]
  );
  const rx = Math.max(minRepeat, size[0] / tileMeters);
  const ry = Math.max(minRepeat, size[1] / tileMeters);
  useLayoutEffect(() => {
    prepColor(clones.map, [rx, ry]);
    prepData(clones.normalMap, [rx, ry]);
    prepData(clones.roughnessMap, [rx, ry]);
    for (const tex of [clones.map, clones.normalMap, clones.roughnessMap]) {
      tex.center.set(0.5, 0.5);
      tex.rotation = rotation;
    }
  }, [clones, rx, ry, rotation]);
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
