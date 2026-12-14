'use client';

import { useEffect, useMemo } from 'react';
import {
  CanvasTexture,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  SRGBColorSpace,
} from 'three';

export const FITTING_PLASTIC = '#f1f1ed';
export const FITTING_ROUGHNESS = 0.29;

export function cloneWallFitting(source: Object3D): Group {
  const clone = source.clone(true) as Group;
  clone.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const finish = (material: MeshStandardMaterial) => {
      const result = material.clone();
      if (result.color && ['plate', 'rocker'].includes(result.name.toLowerCase())) {
        result.color.set(FITTING_PLASTIC);
        result.roughness = FITTING_ROUGHNESS;
        result.metalness = 0;
      }
      return result;
    };
    mesh.material = Array.isArray(mesh.material)
      ? (mesh.material as MeshStandardMaterial[]).map(finish)
      : finish(mesh.material as MeshStandardMaterial);
  });
  return clone;
}

/** Transparent print lets the plastic catch the light through the legend. */
export function useFittingLegend(text: string, colour: string, enabled = true) {
  const texture = useMemo(() => {
    if (!enabled) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = colour;
    ctx.font = '700 29px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 32);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, [colour, enabled, text]);
  useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}
