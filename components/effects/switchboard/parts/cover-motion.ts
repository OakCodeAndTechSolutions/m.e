import { MathUtils, type Object3D } from 'three';
import { BOARD } from '../circuit-data';

/** Lift off the device noses before easing sideways beside the open enclosure. */
export function positionInnerCover(panel: Object3D, removal: number) {
  const sideways = MathUtils.smoothstep(removal, 0.24, 1);
  panel.position.z = MathUtils.smoothstep(removal, 0, 0.48) * 0.55;
  panel.position.x = sideways * (BOARD.width + 0.15);
  panel.rotation.y = sideways * -0.2;
}
