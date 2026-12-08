import { MathUtils, type Object3D } from 'three';
import profile from '../enclosure-profile.json';
import { MM } from '../din';

/** Lift off the device noses before easing sideways beside the open enclosure. */
export function positionInnerCover(panel: Object3D, removal: number) {
  const sideways = MathUtils.smoothstep(removal, 0.24, 1);
  panel.position.z = MathUtils.smoothstep(removal, 0, 0.48) * 0.55;
  panel.position.x = sideways * ((profile.flangeWidth + profile.apertureWidth) * MM / 2 + 0.06);
  panel.rotation.y = sideways * -0.2;
}
