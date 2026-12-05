'use client';

import { useTexture } from '@react-three/drei';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import {
  CanvasTexture,
  ExtrudeGeometry,
  NoColorSpace,
  Path,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
  type Texture,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FRAME, boardWallNoggins, boardWallStuds, cableHoles } from './exposed-wall';
import { POLYHAVEN } from './room-assets';
import { ROOM } from './room-layout';

/** Metres of timber per texture repeat along the grain. */
const GRAIN_TILE = 0.85;

type Axis = 0 | 1 | 2;

function fract(n: number) {
  return n - Math.floor(n);
}

/**
 * A dressed timber member as a box whose UVs are laid in world metres with the grain
 * along the member, offset per piece so neighbouring studs never repeat the same figure.
 */
function timberPiece(min: Vec3Tuple, max: Vec3Tuple, grain: Axis) {
  const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]] as const;
  const g = drilledMember(min, max, grain) ?? new RoundedBoxGeometry(...size, 1, 0.0018);
  g.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  const seed = min[0] * 13.7 + min[1] * 7.31 + min[2] * 3.17;
  const offU = fract(seed * 1.618);
  const offV = fract(seed * 2.414);
  const pos = g.attributes.position!;
  const nor = g.attributes.normal!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
    const facing = (n[0]! > n[1]! ? (n[0]! > n[2]! ? 0 : 2) : n[1]! > n[2]! ? 1 : 2) as Axis;
    const plane = ([0, 1, 2] as Axis[]).filter((a) => a !== facing);
    const across = plane.find((a) => a !== grain) ?? plane[1]!;
    const along = plane.includes(grain) ? grain : plane[0]!;
    uv.setXY(i, p[along]! / GRAIN_TILE + offU, p[across]! / GRAIN_TILE + offV);
  }
  uv.needsUpdate = true;
  return g;
}

type Vec3Tuple = [number, number, number];

// A bore follows the cable through both faces. Closely bunched entries share an
// elongated opening while each transverse switch feed gets its own circular hole.
function drilledMember(min: Vec3Tuple, max: Vec3Tuple, grain: Axis): BufferGeometry | null {
  const vertical = grain === 2;
  const axis = vertical ? 1 : 2;
  const across = vertical ? 2 : 1;
  const centreX = (max[0] + min[0]) / 2;
  const centreAcross = (max[across] + min[across]) / 2;
  const entry = vertical && min[1] >= FRAME.topPlateUnder ? FRAME.topPlateUnder : min[axis];
  const bores = cableHoles()
    .filter(
      ({ at, normal }) =>
        normal[axis] < 0 &&
        Math.abs(at[axis] - entry) < 0.001 &&
        at[across] > min[across] &&
        at[across] < max[across]
    )
    .map(({ at, r }) => ({
      x: at[0] - centreX,
      start: at[across] - centreAcross,
      end: at[across] - centreAcross,
      r,
    }))
    .sort((a, b) => a.start - b.start);
  if (!bores.length) return null;

  const hw = (max[0] - min[0]) / 2;
  const hh = (max[across] - min[across]) / 2;
  const thickness = max[axis] - min[axis];
  const bevel = 0.0007;
  const face = new Shape();
  face.moveTo(-hw + bevel, -hh + bevel);
  face.lineTo(hw - bevel, -hh + bevel);
  face.lineTo(hw - bevel, hh - bevel);
  face.lineTo(-hw + bevel, hh - bevel);
  face.closePath();
  const slots: typeof bores = [];
  for (const bore of bores) {
    const last = slots.at(-1);
    if (last && Math.abs(bore.x - last.x) < 0.0001 && bore.start - last.end < bore.r + last.r) {
      last.end = bore.end;
      last.r = Math.max(last.r, bore.r);
    } else slots.push(bore);
  }
  for (const { x, start, end, r } of slots) {
    const cut = new Path();
    cut.absarc(x, end, r, Math.PI, 0, true);
    cut.lineTo(x + r, start);
    cut.absarc(x, start, r, 0, -Math.PI, true);
    cut.closePath();
    face.holes.push(cut);
  }
  const geom = new ExtrudeGeometry(face, {
    depth: thickness - 2 * bevel,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelThickness: bevel,
    bevelSize: bevel,
    curveSegments: 8,
  });
  geom.translate(0, 0, -thickness / 2 + bevel);
  if (vertical) geom.rotateX(Math.PI / 2);
  return geom;
}

function useFrameGeometry() {
  return useMemo(() => {
    const { back, front, studW, plateH, topPlateUnder } = FRAME;
    const pieces = [
      timberPiece([back, 0, 0], [front, plateH, ROOM.depth], 2),
      timberPiece([back, topPlateUnder, 0], [front, topPlateUnder + plateH, ROOM.depth], 2),
      timberPiece([back, topPlateUnder + plateH, 0], [front, ROOM.height, ROOM.depth], 2),
    ];
    for (const s of boardWallStuds()) {
      pieces.push(timberPiece([back, s.y0, s.z - studW / 2], [front, s.y1, s.z + studW / 2], 1));
    }
    for (const n of boardWallNoggins()) {
      pieces.push(timberPiece([back, n.y - plateH / 2, n.z0], [front, n.y + plateH / 2, n.z1], 2));
    }
    const merged = mergeGeometries(pieces, false);
    for (const p of pieces) p.dispose();
    if (!merged) throw new Error('Could not merge the wall frame');
    return merged;
  }, []);
}

function prep(tex: Texture, color: boolean) {
  tex.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
}

function Timber() {
  const geometry = useFrameGeometry();
  const [map, normalMap, roughnessMap] = useTexture([
    '/models/learning-room/optimized/reference/pine-face.jpg',
    POLYHAVEN.pine.nor,
    POLYHAVEN.pine.arm,
  ]);
  useLayoutEffect(() => {
    prep(map, true);
    prep(normalMap, false);
    prep(roughnessMap, false);
  }, [map, normalMap, roughnessMap]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        map={map}
        normalMap={normalMap}
        normalScale={[0.19, 0.19]}
        roughnessMap={roughnessMap}
        roughness={1}
        metalness={0}
        envMapIntensity={0.5}
      />
    </mesh>
  );
}

/**
 * Back face of the neighbouring room's 10 mm plasterboard: grey-brown liner paper with
 * the sheet joints every 1200 mm and the manufacturer's print, seen between the studs.
 */
function paintPlasterboardBack(paper: CanvasImageSource): CanvasTexture {
  const W = 512;
  const H = 1152;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  // A continuous sheet of recycled paper covers the gypsum core.
  for (let y = 0; y < H; y += W) {
    ctx.drawImage(paper, 0, y, W, W);
  }
  // Manufacturer's print, repeated down the sheet.
  ctx.save();
  ctx.fillStyle = 'rgba(52,74,120,0.2)';
  ctx.font = '600 8px "Segoe UI", system-ui, sans-serif';
  for (let y = 120; y < H; y += 420) {
    ctx.fillText('10mm STANDARD PLASTERBOARD  ·  AS/NZS 2588  ·  1200 × 2700', 34, y);
  }
  ctx.restore();
  // Sheet edges: the recessed edge and the joint shadow at each side of the repeat.
  const edge = ctx.createLinearGradient(0, 0, 10, 0);
  edge.addColorStop(0, 'rgba(60,50,38,0.55)');
  edge.addColorStop(1, 'rgba(60,50,38,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 10, H);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/** The 90 mm frame occludes diffuse bounce on the reverse lining, including on touch renderers. */
function frameOcclusion() {
  const pixelsPerMetre = 128;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(ROOM.depth * pixelsPerMetre);
  canvas.height = Math.round(ROOM.height * pixelsPerMetre);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Local +U looks toward z=0 when the sheet faces into the room.
  function member(z0: number, y0: number, z1: number, y1: number) {
    ctx!.fillRect(
      (ROOM.depth - z1) * pixelsPerMetre,
      (ROOM.height - y1) * pixelsPerMetre,
      (z1 - z0) * pixelsPerMetre,
      (y1 - y0) * pixelsPerMetre
    );
  }
  ctx.fillStyle = '#444';
  ctx.shadowColor = 'rgba(0,0,0,0.83)';
  ctx.shadowBlur = FRAME.studW * pixelsPerMetre * 1.9;
  for (const stud of boardWallStuds()) {
    member(stud.z - FRAME.studW / 2, stud.y0, stud.z + FRAME.studW / 2, stud.y1);
  }
  for (const rail of boardWallNoggins()) {
    member(rail.z0, rail.y - FRAME.plateH / 2, rail.z1, rail.y + FRAME.plateH / 2);
  }
  member(0, 0, ROOM.depth, FRAME.plateH);
  member(0, FRAME.topPlateUnder, ROOM.depth, ROOM.height);
  return new CanvasTexture(canvas);
}

function PlasterboardBack() {
  const paper = useTexture('/models/learning-room/optimized/reference/sheet-liner.jpg');
  const map = useMemo(() => {
    const t = paintPlasterboardBack(paper.image as HTMLImageElement);
    t.repeat.set(ROOM.depth / 1.2, 1);
    return t;
  }, [paper]);
  useEffect(() => () => map.dispose(), [map]);
  const occlusion = useMemo(() => frameOcclusion(), []);
  useEffect(() => () => occlusion.dispose(), [occlusion]);
  return (
    <mesh
      position={[FRAME.back - 0.0004, ROOM.height / 2, ROOM.depth / 2]}
      rotation={[0, Math.PI / 2, 0]}
      receiveShadow
    >
      <planeGeometry args={[ROOM.depth, ROOM.height]} />
      <meshStandardMaterial
        map={map}
        color="#c7c5c0"
        aoMap={occlusion}
        roughness={0.96}
        metalness={0}
        envMapIntensity={0.35}
      />
    </mesh>
  );
}

/** Ink grade stamps the mill rolls along MGP10, on the faces that look into the room. */
function paintStamp(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(28,44,96,0.78)';
  ctx.font = '800 30px "Arial Narrow", "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('MGP10  H2  90x35  ◆  AS/NZS 1748', 12, 26);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function GradeStamps() {
  const map = useMemo(() => paintStamp(), []);
  useEffect(() => () => map.dispose(), [map]);
  const stamps = useMemo(
    () =>
      boardWallStuds()
        .filter((s, i) => i % 3 === 1 && s.y1 - s.y0 > 1.5)
        .map((s, i) => ({ z: s.z, y: 0.55 + fract(s.z * 3.7) * 1.4, flip: i % 2 === 0 })),
    []
  );
  return (
    <group>
      {stamps.map((s) => (
        <mesh
          key={s.z}
          position={[FRAME.front + 0.0005, s.y, s.z]}
          rotation={[0, Math.PI / 2, s.flip ? Math.PI / 2 : -Math.PI / 2]}
        >
          <planeGeometry args={[0.36, 0.034]} />
          <meshStandardMaterial map={map} transparent roughness={0.9} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** The unlined board wall: frame, the plasterboard beyond it, holes and stamps. */
export function ExposedWall() {
  return (
    <group>
      <Timber />
      <PlasterboardBack />
      <GradeStamps />
    </group>
  );
}
