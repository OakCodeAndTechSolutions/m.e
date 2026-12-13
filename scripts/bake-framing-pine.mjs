/** Bake a 90 × 35 pine frame material. Run with node scripts/bake-framing-pine.mjs.
 * The four cuts wrap around the members in timber-grain.ts. The bottom row
 * contains their sawn ends. Dimensions here are millimetres.
 */
import sharp from 'sharp';

const out = 'public/models/learning-room/optimized/reference';
const source = await sharp(out + '/pine-face.jpg')
  .greyscale()
  .resize(2048, 1280)
  .raw()
  .toBuffer({ resolveWithObject: true });
const W = 2048;
const H = 1536;
const colour = Buffer.alloc(W * H * 3);
const height = new Float32Array(W * H);
const rough = Buffer.alloc(W * H);
const normal = Buffer.alloc(W * H * 3);
const { sin, cos, hypot, PI } = Math;
const turn = PI * 2;
let seed = 34089;
function noise() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 2 ** 32 - 0.5;
}

// Knots and weathering from Poly Haven's pine scan, plus growth rings in the
// plane of the crosscut. The location of the pith differs between sawn lengths.
const logs = [
  [-26, -48, 4.3, 0],
  [18, 74, 3.2, 0.2],
  [106, 9, 4.9, 0.55],
  [32, -17, 3.9, 0.696],
];
const fibre = Float32Array.from({ length: H }, noise);
const chatter = Float32Array.from({ length: W }, noise);
function pine(x, y, length, cut, s, t) {
  const [cx, cy, ring, origin] = logs[cut];
  const end = t === null;
  const py = (origin + Math.min(249.9, Math.max(0, t)) / 1000) * source.info.height;
  const scan = end ? 0 : source.data[Math.floor(py) * source.info.width + s] - 174;
  const a = length * turn + cut;
  const r = hypot(x - cx - 4 * cos(a) - sin(a * 3), y - cy - 3 * sin(a) - 0.6 * sin(a * 5));
  // Uneven years, thin bands of latewood and fine saw marks across the end cuts.
  const p =
    r / ring +
    0.19 * cos(r * 0.27) +
    0.32 * sin(r * 0.093) +
    0.011 * scan +
    0.13 * sin(r * 0.61 + a);
  const latewood = ((1 + cos(turn * p)) * 0.5) ** 4;
  const speck = noise();
  const cutMark = end ? 15 * chatter[s] + 30 * speck : 2 * chatter[s] + 10 * speck;
  const light =
    1.32 * scan +
    cutMark +
    9 * fibre[Math.floor(t * 1.28 + 16) + cut * 352] -
    (23 + 8 * sin(0.07 * r)) * latewood -
    (end ? 20 : 0);
  return [light, latewood, speck];
}

for (let row = 0; row < H; row++) {
  const end = row >= 1408;
  const t = ((row % 352) - 16 + 0.5) / 1.28;
  const depth = t < 90 ? t : t < 125 ? 90 : t < 215 ? 215 - t : 0;
  const across = t < 90 ? 0 : t < 125 ? t - 90 : t < 215 ? 35 : 250 - t;
  for (let s = 0; s < W; s++) {
    const i = row * W + s;
    const [light, late, speck] = end
      ? pine(((s % 512) - 32) / 2.56, (row - 1440) / 2.56, 0, Math.floor(s / 512), s, null)
      : pine(depth, across, (s + 0.5) / W, Math.floor(row / 352), s, t);
    colour[i * 3] = Math.min(255, Math.max(0, 224 + light * 0.86));
    colour[i * 3 + 1] = Math.min(255, Math.max(0, 195 + light * 1.06));
    colour[i * 3 + 2] = Math.min(255, Math.max(0, 162 + light * 1.12));
    height[i] = 0.38 * light + 7 * late + 12 * speck;
    rough[i] = Math.min(250, 197 + speck * 32 - late * 12 + (end ? 24 : 0));
  }
}
for (let i = 0; i < height.length; i++) {
  const left = i % W ? i - 1 : i + W - 1;
  const right = (i + 1) % W ? i + 1 : i - W + 1;
  normal[i * 3] = 128 + height[left] - height[right];
  normal[i * 3 + 1] = 128 + height[Math.min(i + W, height.length - 1)] - height[Math.max(0, i - W)];
  normal[i * 3 + 2] = 254;
}

for (const [name, data, quality] of [
  ['wood', colour, 83],
  ['normal', normal, 84],
  ['rough', rough, 70],
]) {
  let texture = sharp(data, { raw: { width: W, height: H, channels: name === 'rough' ? 1 : 3 } });
  if (name !== 'wood') texture = texture.resize(W / 2, H / 2);
  const { size } = await texture
    .webp({ quality, effort: 5 })
    .toFile(out + '/frame-' + name + '.webp');
  console.log(name, size);
}
