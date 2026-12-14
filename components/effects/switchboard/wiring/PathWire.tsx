'use client';

import { useEffect, useMemo } from 'react';
import {
  CatmullRomCurve3,
  ExtrudeGeometry,
  MeshStandardMaterial,
  Shape,
  TubeGeometry,
  Vector3,
} from 'three';
import type { Vec3 } from '../circuit-data';
import { sanitize, withSag, withSoftMids } from './path-utils';

type Props = {
  points: Vec3[];
  radius: number;
  material: MeshStandardMaterial;
  segments?: number;
  live?: boolean;
  /** Soft corner mids — off for straight TPS columns through glands */
  soft?: boolean;
  /** Sag long horizontal spans like real TPS between studs. */
  sag?: boolean;
  /** 1 = round tube. ~0.55 = flattened TPS oval. */
  oval?: number;
};

function makeGeometry(
  points: Vec3[],
  radius: number,
  segments: number,
  soft: boolean,
  sag: boolean,
  oval: number
) {
  let src = points;
  if (sag) src = withSag(src);
  const cleaned = sanitize(soft ? withSoftMids(src) : src);
  if (cleaned.length < 2) return null;
  while (cleaned.length < 4) {
    const last = cleaned[cleaned.length - 1]!;
    cleaned.push(last.clone().add(new Vector3(0, -0.01, 0)));
  }
  const tension = sag ? 0.18 : soft ? 0.5 : 0.01;
  const curve = new CatmullRomCurve3(cleaned, false, 'catmullrom', tension);
  const tubular = Math.max(segments, cleaned.length * 6);
  if (oval < 0.97) {
    const shape = new Shape();
    shape.absellipse(0, 0, radius, Math.max(0.002, radius * oval), 0, Math.PI * 2, false, 0);
    return new ExtrudeGeometry(shape, {
      steps: tubular,
      bevelEnabled: false,
      extrudePath: curve,
      curveSegments: 7,
    });
  }
  return new TubeGeometry(curve, tubular, radius, 8, false);
}

/** Tube / oval TPS along a path. */
export function PathWire({
  points,
  radius,
  material,
  segments = 64,
  live = true,
  soft = true,
  sag = false,
  oval = 1,
}: Props) {
  // Paths are often inline arrays; toggling a circuit must not rebuild its tubes.
  const pathKey = JSON.stringify(points);
  const geometry = useMemo(() => {
    try {
      return makeGeometry(JSON.parse(pathKey) as Vec3[], radius, segments, soft, sag, oval);
    } catch {
      return null;
    }
  }, [pathKey, radius, segments, soft, sag, oval]);
  useEffect(() => () => geometry?.dispose(), [geometry]);

  const mat = useMemo(() => {
    const m = material.clone();
    m.emissiveIntensity = 0;
    m.opacity = live ? 1 : 0.42;
    m.transparent = !live;
    return m;
  }, [material, live]);
  useEffect(() => () => mat.dispose(), [mat]);

  return geometry ? <mesh geometry={geometry} castShadow material={mat} /> : null;
}
