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
import { BOARD_TUB, FRAME, boardWallNoggins, boardWallStuds, cableHoles } from './exposed-wall';
import { dressTimber } from './timber-grain';
import { useWallTarget } from './WallFinish';
import { FramingDetails } from './FramingDetails';
import { ROOM } from '../room-layout';

type Axis = 1 | 2;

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
  dressTimber(g, min, max, grain);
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
  const target = useWallTarget(false);
  const [map, normalMap, roughnessMap] = useTexture([
    '/models/learning-room/optimized/reference/frame-wood.webp',
    '/models/learning-room/optimized/reference/frame-normal.webp',
    '/models/learning-room/optimized/reference/frame-rough.webp',
  ]);
  useLayoutEffect(() => {
    prep(map, true);
    prep(normalMap, false);
    prep(roughnessMap, false);
  }, [map, normalMap, roughnessMap]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow {...target}>
      <meshStandardMaterial
        name="Dressed radiata pine"
        vertexColors
        map={map}
        normalMap={normalMap}
        normalScale={[0.58, 0.58]}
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

function PlasterboardBack() {
  const paper = useTexture('/models/learning-room/optimized/reference/sheet-liner.jpg');
  const map = useMemo(() => {
    const t = paintPlasterboardBack(paper.image as HTMLImageElement);
    t.repeat.set(ROOM.depth / 1.2, 1);
    return t;
  }, [paper]);
  useEffect(() => () => map.dispose(), [map]);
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
        userData={{ roomSurface: 'lining' }}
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
  canvas.width = 720;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  ctx.fillStyle = '#322c2c';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px Arial, sans-serif';
  ctx.fillText('MGP10', 16, 37, 165);
  ctx.font = 'bold 38px Arial, sans-serif';
  ctx.fillText('90 × 35     AS/NZS 1748', 219, 37, 480);
  // A roller transfers ink unevenly along the fibres. Leave the alpha broken
  // so highlights on the pine still show through each letter.
  const ink = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let seed = 1149;
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  for (let y = 0; y < canvas.height; y++) {
    const pressure = next() < 0.09 ? 0.2 : 0.9;
    for (let x = 0; x < canvas.width; x++) {
      ink.data[4 * (x + canvas.width * y) + 3] *= pressure * Math.min(1, next() * 2);
    }
  }
  ctx.putImageData(ink, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function GradeStamps() {
  const map = useMemo(() => paintStamp(), []);
  useEffect(() => () => map.dispose(), [map]);
  const stamps = useMemo(() => {
    const trimmer = BOARD_TUB.z0 - FRAME.studW / 2;
    return boardWallStuds()
      .filter((s, i) => (s.z === trimmer || i % 3 === 1) && s.y1 - s.y0 > 1.5)
      .map(({ z }, i) => ({
        z,
        y: z === trimmer ? BOARD_TUB.y0 - 0.2 : 0.55 + fract(z * 3.7) * 1.4,
        angle: ((i % 2 === 0 ? 1 : -1) * Math.PI) / 2 + 0.022 * (fract(z) - 0.5),
      }));
  }, []);
  return (
    <group>
      {stamps.map((s) => (
        <mesh
          key={s.z}
          position={[FRAME.front + 0.0005, s.y, s.z]}
          rotation={[0, Math.PI / 2, s.angle]}
        >
          <planeGeometry args={[0.253, 0.0253]} />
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
      <FramingDetails />
    </group>
  );
}
