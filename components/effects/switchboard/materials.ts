'use client';

import { useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import { MeshStandardMaterial, Vector2 } from 'three';

export function useSwitchboardMaterials() {
  const [resinNormal, brushedRoughness] = useTexture([
    '/models/learning-room/optimized/reference/finishes/resin-normal.jpg',
    '/models/learning-room/optimized/reference/brushed-steel/roughness.jpg',
  ]);
  return useMemo(() => {
    const enclosure = new MeshStandardMaterial({
      color: '#dce0df',
      roughness: 0.42,
      normalMap: resinNormal,
      normalScale: new Vector2(0.12, 0.12),
    });
    const enclosureInner = new MeshStandardMaterial({
      color: '#c7cdcb',
      // A little bounce inside the steel return keeps its downward face visible at dusk.
      emissive: '#b6c2c6',
      emissiveIntensity: 0.055,
      roughness: 0.53,
      metalness: 0.12,
    });
    const plasticGrey = new MeshStandardMaterial({
      color: '#d4d4d8',
      roughness: 0.55,
      metalness: 0.05,
    });
    const plasticDark = new MeshStandardMaterial({
      color: '#2e2e34',
      roughness: 0.44,
      metalness: 0.1,
    });
    const plasticYellow = new MeshStandardMaterial({
      color: '#f0bf0c',
      roughness: 0.48,
      metalness: 0.04,
    });
    /** Pin busbar insulating cover, as on the reference boards. */
    const busCover = new MeshStandardMaterial({
      color: '#25863d',
      roughness: 0.5,
      metalness: 0.04,
    });
    const copper = new MeshStandardMaterial({
      color: '#b8703f',
      roughness: 0.3,
      metalness: 0.92,
    });
    const dinRail = new MeshStandardMaterial({
      color: '#c0c2bf',
      roughness: 1,
      roughnessMap: brushedRoughness,
      metalness: 0.96,
    });
    const chassis = new MeshStandardMaterial({
      color: '#a6afaf',
      roughness: 0.85,
      roughnessMap: brushedRoughness,
      metalness: 0.7,
    });
    const brass = new MeshStandardMaterial({
      color: '#cfb078',
      roughness: 0.36,
      metalness: 0.95,
    });
    const brassChannel = new MeshStandardMaterial({
      color: '#be9962',
      roughness: 0.38,
      metalness: 0.92,
    });
    const screw = new MeshStandardMaterial({
      color: '#6b6b74',
      roughness: 0.26,
      metalness: 0.92,
    });
    const wireActive = new MeshStandardMaterial({
      color: '#b91c1c',
      roughness: 0.42,
      metalness: 0.04,
    });
    const wireNeutral = new MeshStandardMaterial({
      color: '#1c1c1f',
      roughness: 0.42,
      metalness: 0.04,
    });
    const wireEarth = new MeshStandardMaterial({
      color: '#65a30d',
      roughness: 0.45,
      metalness: 0.04,
    });
    const backboard = new MeshStandardMaterial({
      color: '#4a453f',
      roughness: 0.88,
      metalness: 0.02,
    });
    const wall = new MeshStandardMaterial({
      color: '#232326',
      roughness: 0.94,
      metalness: 0.0,
    });
    const labelGreen = new MeshStandardMaterial({
      color: '#15803d',
      roughness: 0.58,
      metalness: 0.04,
    });
    const highlight = new MeshStandardMaterial({
      color: '#d4a574',
      emissive: '#d4a574',
      emissiveIntensity: 0.18,
      roughness: 0.45,
      metalness: 0.08,
    });

    return {
      enclosure,
      enclosureInner,
      plasticGrey,
      plasticDark,
      busCover,
      copper,
      plasticYellow,
      dinRail,
      chassis,
      brass,
      brassChannel,
      screw,
      wireActive,
      wireNeutral,
      wireEarth,
      backboard,
      wall,
      labelGreen,
      highlight,
    };
  }, [resinNormal, brushedRoughness]);
}

export type SwitchboardMaterials = ReturnType<typeof useSwitchboardMaterials>;
