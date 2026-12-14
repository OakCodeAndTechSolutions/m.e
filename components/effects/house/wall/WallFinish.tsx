'use client';

import { useEffect, useMemo } from 'react';
import { Path, Shape, ShapeGeometry } from 'three';
import { useSwitchboard } from '../../switchboard/SwitchboardContext';
import { DIMMER_BOX, FRAME, SWITCH_BOX, WALL_BOX } from './exposed-wall';
import { PaintedPlaster } from '../FinishedInterior';
import { useGameInput } from '../../scene/GameInputContext';
import { BOARD_CUTOUT, ROOM } from '../room-layout';
import { useRoomTarget } from '../../scene/use-room-target';

export function useWallTarget(finished: boolean) {
  const { wallFinished, toggleWall } = useGameInput();
  const { coverOpen } = useSwitchboard();
  return useRoomTarget({
    activate: toggleWall,
    prompt: finished ? 'Reveal timber frame' : 'Finish wall',
    enabled: !coverOpen && finished === wallFinished,
  });
}

// Local +X runs towards the kitchen (-Z). Map one continuous sheet past the
// openings so the plaster grain and sheen carry across both sides of each cut.
function lining() {
  const outline = new Shape();
  const rectangle = (path: Path, z0: number, z1: number, y0: number, y1: number) => {
    path.moveTo(-z0, y0);
    path.lineTo(-z0, y1);
    path.lineTo(-z1, y1);
    path.lineTo(-z1, y0);
    path.closePath();
    return path;
  };
  rectangle(outline, 0, ROOM.depth, 0, ROOM.height);
  const { z0, z1, y0, y1 } = BOARD_CUTOUT;
  outline.holes.push(rectangle(new Path(), z0, z1, y0, y1));
  for (const { y, z } of [SWITCH_BOX, DIMMER_BOX]) {
    const w = WALL_BOX.w / 2;
    const h = WALL_BOX.h / 2;
    outline.holes.push(rectangle(new Path(), z - w, z + w, y - h, y + h));
  }
  const geometry = new ShapeGeometry(outline);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / ROOM.depth, uv.getY(i) / ROOM.height);
  }
  return geometry;
}

/** The finish is a separate layer. The board, lights and circuit states stay mounted. */
export function WallFinish() {
  const { wallFinished } = useGameInput();
  const target = useWallTarget(true);
  const surface = useMemo(() => lining(), []);
  useEffect(() => () => surface.dispose(), [surface]);
  return (
    <group visible={wallFinished} position={[FRAME.plasterLine, 0, 0]}>
      <mesh geometry={surface} rotation={[0, Math.PI / 2, 0]} receiveShadow {...target}>
        <PaintedPlaster size={[ROOM.depth, ROOM.height]} color="#f4f2ed" />
      </mesh>
      <mesh castShadow receiveShadow position={[0.006, 0.045, ROOM.depth / 2]}>
        <boxGeometry args={[0.012, 0.09, ROOM.depth]} />
        <meshStandardMaterial color="#f6f5f0" roughness={0.43} />
      </mesh>
    </group>
  );
}
