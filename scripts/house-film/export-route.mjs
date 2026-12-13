/** Write every camera frame as JSON for Blender: `node scripts/house-film/export-route.mjs`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import {
  HOUSE_FRAME_COUNT,
  houseScrollStops,
  houseStopFrames,
  sampleHouseFrame,
} from '../../lib/house-scroll-route.ts';

const framings = ['portrait', 'square', 'landscape'];
const frames = Object.fromEntries(
  framings.map((framing) => [
    framing,
    Array.from({ length: HOUSE_FRAME_COUNT }, (_, frame) => sampleHouseFrame(frame, framing)),
  ])
);
mkdirSync('.cache/house-film', { recursive: true });
writeFileSync(
  '.cache/house-film/route.json',
  JSON.stringify({
    stops: houseScrollStops.map(({ id }, i) => ({ id, frame: houseStopFrames[i] })),
    frames,
  })
);
console.log(`${HOUSE_FRAME_COUNT} frames across ${houseScrollStops.length} stops`);
