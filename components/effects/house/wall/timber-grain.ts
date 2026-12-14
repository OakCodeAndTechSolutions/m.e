import { Float32BufferAttribute, type BufferGeometry } from 'three';

type Point = [number, number, number];

function fract(n: number) {
  return n - Math.floor(n);
}

/**
 * Matches scripts/bake-framing-pine.mjs. Unwrap the 250 mm perimeter of a
 * 90 × 35 member continuously from the back edge. Dressed corners turn the
 * grain around the edge, including the narrow bevels on the bored studs.
 */
function perimeter(x: number, y: number) {
  const near = Math.min(x, 90 - x, y, 35 - y);
  if (near === y) return x;
  if (near === 90 - x) return 90 + y;
  if (near === 35 - y) return 215 - x;
  return 250 - y;
}

/** Both RoundedBoxGeometry and ExtrudeGeometry supply independent triangle corners. */
export function dressTimber(g: BufferGeometry, min: Point, max: Point, grain: 1 | 2) {
  const side = grain === 1 ? 2 : 1;
  const seed = min[1] * 7.31 + min[2] * 3.17;
  const strip = Math.floor(fract(seed * 1.618) * 4);
  const start = fract(seed * 2.414);
  const step = (start < 0.5 ? -1 : 1) / (1.24 + 0.43 * fract(seed * 3.73));
  const shade = 0.81 + 0.18 * fract(seed * 3.43);
  const warmth = 0.11 * (fract(seed * 5.13) - 0.5);
  const pos = g.attributes.position!;
  const normal = g.attributes.normal!;
  const uv = g.attributes.uv!;
  const colour = new Float32BufferAttribute(new Float32Array(pos.count * 3), 3);
  const edges = [0, 0, 0];
  for (let i = 0; i < pos.count; i += 3) {
    // Choose one projection per triangle. Projecting each rounded vertex by
    // its own normal stretched the knots across the long chamfer triangles.
    let end = 0;
    for (let j = 0; j < 3; j++) {
      const x = (pos.getX(i + j) - min[0]) * 1000;
      const y = (pos.getComponent(i + j, side) - min[side]) * 1000;
      edges[j] = perimeter(x, y);
      end += normal.getComponent(i + j, grain);
    }
    const crosscut = Math.abs(end) > 2.1;
    const seam = Math.max(...edges) - Math.min(...edges) > 125;
    const back = edges.some((t) => t > 125 && t < 245);
    for (let j = 0; j < 3; j++) {
      const k = i + j;
      const x = (pos.getX(k) - min[0]) * 1000;
      const y = (pos.getComponent(k, side) - min[side]) * 1000;
      const along = pos.getComponent(k, grain);
      if (crosscut) {
        uv.setXY(k, (strip * 512 + 32 + 2.56 * x) / 2048, 1 - (1440 + 2.56 * y) / 1536);
      } else {
        let t = edges[j];
        if (seam && !back && t > 125) t -= 250;
        if (seam && back && t < 125) t += 250;
        uv.setXY(k, start + along * step, 1 - (strip * 352 + 16 + t * 1.28) / 1536);
      }
      // Exposed end fibres and the inside walls of bores absorb more light.
      const bore =
        Math.min(x, 90 - x, y, 35 - y) > 2 &&
        along > min[grain] + 0.002 &&
        along < max[grain] - 0.002;
      const tone = shade * (bore ? 0.58 : 1);
      colour.setXYZ(k, tone, tone * (0.99 - warmth * 0.5), tone * (0.98 - warmth * 1.5));
    }
  }
  g.setAttribute('color', colour);
}
