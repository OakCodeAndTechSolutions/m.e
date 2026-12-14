'use client';

import { useEffect, useMemo } from 'react';
import {
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  PlaneGeometry,
  Shape,
  Vector2,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ROOM } from '../room-layout';
import { BOARD_TUB, FRAME, HEAD_NOGGIN_Y, boardWallNoggins } from './exposed-wall';

// Model the fittings in millimetres, then batch each finish in room metres.
const quarter = Math.PI / 2;
type Hole = [number, number, boolean];

function pressedPlate(width: number, height: number, holes: Hole[]) {
  const shape = new Shape();
  const x = width / 2;
  const y = height / 2;
  shape.moveTo(-x + 1, -y);
  shape.lineTo(x - 1, -y);
  shape.lineTo(x, -y + 1);
  shape.lineTo(x, y - 1);
  shape.lineTo(x - 1, y);
  shape.lineTo(-x + 1, y);
  shape.lineTo(-x, y - 1);
  shape.lineTo(-x, -y + 1);
  shape.closePath();
  for (const [u, v] of holes) {
    const bore = new Path();
    bore.absarc(u, v, 2.1, 0, 2 * Math.PI, true);
    shape.holes.push(bore);
  }
  return new ExtrudeGeometry(shape, {
    depth: 0.76,
    curveSegments: 4,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 1,
  }).translate(0, 0, 0.165);
}

function batch(parts: BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!geometry) throw new Error('Incomplete framing detail geometry');
  return geometry.scale(0.001, 0.001, 0.001);
}

function framingDetails() {
  const steel: BufferGeometry[] = [];
  const heads: BufferGeometry[] = [];
  const marks: BufferGeometry[] = [];
  const rim = (profile: number[][]) =>
    new LatheGeometry(
      profile.map(([r, h]) => new Vector2(r, h)),
      9
    )
      .toNonIndexed()
      .rotateX(quarter);
  // The compressed fibres make a thin, uneven dark edge around a driven nail.
  const dent = rim([
    [4.1, 0.05],
    [3.5, 0.22],
    [2.6, 0.06],
  ]);
  const nail = rim([
    [3.1, -0.28],
    [3.1, 0.32],
    [2.72, 0.66],
    [1.3, 0.72],
    [0, 0.56],
  ]);
  const fit = (
    piece: BufferGeometry,
    x: number,
    y: number,
    z: number,
    turn: number,
    down = false
  ) => (down ? piece.rotateX(quarter) : piece.rotateY(turn)).translate(x, y, z);
  const plate = (
    width: number,
    height: number,
    holes: Hole[],
    x: number,
    y: number,
    z: number,
    turn: number,
    down = false
  ) => {
    steel.push(fit(pressedPlate(width, height, holes), x, y, z, turn, down));
    for (const [u, v, driven] of holes) {
      if (driven) heads.push(fit(nail.clone().translate(u, v, 1.045), x, y, z, turn, down));
    }
  };

  // Short ties across the top-plate joints, with the punched holes left open.
  const ties: Hole[] = [];
  for (let i = 0; i < 8; i++) {
    const v = i * 14 - 49;
    ties.push([-7, v, i % 3 === 1], [7, v, i % 3 === 0], [0, v + 5, false]);
  }
  const flange: Hole[] = [
    [-8, -8, true],
    [8, -8, false],
    [0, 0, false],
    [-8, 8, false],
    [8, 8, true],
  ];
  const underside = 1000 * (HEAD_NOGGIN_Y - FRAME.plateH / 2);
  for (const side of [1, -1]) {
    const edge = 1000 * (side === 1 ? BOARD_TUB.z0 : BOARD_TUB.z1);
    plate(28, 116, ties, 0, FRAME.topPlateUnder * 1000, edge - side * 500 * FRAME.studW, quarter);
    // Two legs of a folded galvanised angle under the head noggin. The inside
    // leg ends below the horizontal one and leaves the cable bores clear.
    plate(34, 35, flange, -28, underside, edge + 17.5 * side, 0, true);
    plate(34, 34, flange, -28, underside - 18, edge, side === 1 ? 0 : Math.PI);
  }

  // The stagger puts each pair of fixings on the opposite face of the stud.
  // The little set-out lines remain on the narrow face after the timber is cut.
  for (const { z0, z1, y } of boardWallNoggins()) {
    for (const side of [1, -1]) {
      const seam = 1000 * (side === 1 ? z0 : z1);
      const stud = seam - 500 * FRAME.studW * side;
      const face = seam - 1000 * FRAME.studW * side;
      if (face < 1 || face > ROOM.depth * 1000 - 1) continue;
      const height = y * 1000;
      const turn = side === 1 ? Math.PI : 0;
      if (Math.abs(y - FRAME.nogginY) < 0.04 || y === HEAD_NOGGIN_Y) {
        for (const depth of [21, 68]) {
          const x = -depth + 2 * Math.sin(seam + depth);
          const h = height + 2.6 * Math.cos(height + x);
          heads.push(fit(nail.clone().rotateX(0.05 * Math.sin(h)), x, h, face, turn));
          marks.push(fit(dent.clone().scale(1.08, 1, 1), x, h, face, turn));
        }
      }
      if (side === 1 || y === HEAD_NOGGIN_Y) {
        const line = height + 500 * FRAME.plateH;
        marks.push(
          new PlaneGeometry(28, 0.84)
            .toNonIndexed()
            .rotateZ(0.026 * Math.sin(stud))
            .rotateY(quarter)
            .translate(0.19, line, stud)
        );
        marks.push(
          new PlaneGeometry(11, 1.06)
            .toNonIndexed()
            .rotateZ(-0.89)
            .rotateY(quarter)
            .translate(0.21, line - 4.9, stud - 3.6)
        );
      }
    }
  }
  dent.dispose();
  nail.dispose();
  return { steel: batch(steel), heads: batch(heads), marks: batch(marks) };
}

export function FramingDetails() {
  const parts = useMemo(() => framingDetails(), []);
  useEffect(() => () => Object.values(parts).forEach((part) => part.dispose()), [parts]);
  return (
    <group name="Framing hardware">
      <mesh geometry={parts.steel} castShadow receiveShadow raycast={() => null}>
        <meshStandardMaterial
          name="Galvanised frame ties"
          color="#a6aaac"
          metalness={0.61}
          roughness={0.45}
        />
      </mesh>
      <mesh geometry={parts.heads} castShadow receiveShadow raycast={() => null}>
        <meshStandardMaterial
          name="Pressed nail heads"
          color="#797776"
          metalness={0.58}
          roughness={0.37}
        />
      </mesh>
      <mesh geometry={parts.marks} receiveShadow raycast={() => null}>
        <meshStandardMaterial name="Set-out graphite and fibres" color="#68513c" roughness={0.94} />
      </mesh>
    </group>
  );
}
