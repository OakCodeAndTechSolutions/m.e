import {
  ClampToEdgeWrapping,
  Data3DTexture,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  RGBAFormat,
  ShaderChunk,
  Vector3,
  type IUniform,
  type Object3D,
} from 'three';
import manifest from '@/public/models/learning-room/optimized/gi/gi.json';
import { ROOM } from '../room-layout';

/**
 * Bounce light for the room, path-traced in Blender (scripts/blender/bake_room_gi.py).
 *
 * Every layer is one light source at full strength. The browser adds the layers that are
 * switched on into a single irradiance volume and one surface atlas, so a lit room costs
 * three texture reads per pixel however many fittings are on.
 */
export type GiLayer = 'daylight' | 'dusk' | 'kitchen' | 'lounge';
export type GiWeights = Partial<Record<GiLayer, readonly [number, number, number]>>;
export type RoomSurface = keyof typeof manifest.surfaces;

const DIRECTORY = '/models/learning-room/optimized/gi/';
const VERSION = 'v=9';
const [GX, GY, GZ] = manifest.grid as [number, number, number];
const [TILES_X, TILES_Y] = manifest.tiles as [number, number];
const [ATLAS_W, ATLAS_H] = manifest.atlas as [number, number];
const scales = manifest.scales as Record<string, number>;

/** Where the reflection panoramas were rendered. */
const PROBE = new Vector3(4.15, 1.28, 2.93);

type Pixels = { data: Uint8ClampedArray; width: number; height: number };
type LayerPixels = { volume: Pixels; surfaces: Pixels };

async function readPixels(name: string): Promise<Pixels> {
  const response = await fetch(`${DIRECTORY}${name}.webp?${VERSION}`);
  if (!response.ok) throw new Error(`Room light ${name} is unavailable`);
  const bitmap = await createImageBitmap(await response.blob(), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('2D context unavailable');
    context.drawImage(bitmap, 0, 0);
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    return { data, width, height };
  } finally {
    bitmap.close();
  }
}

const layers = new Map<GiLayer, Promise<LayerPixels>>();
export function loadGiLayer(name: GiLayer): Promise<LayerPixels> {
  let layer = layers.get(name);
  if (!layer) {
    layer = Promise.all([readPixels(`volume-${name}`), readPixels(`surfaces-${name}`)]).then(
      ([volume, surfaces]) => ({ volume, surfaces })
    );
    layer.catch(() => layers.delete(name));
    layers.set(name, layer);
  }
  return layer;
}

// Half floats through a square-root table. The eye needs its precision in the shadows.
const STEPS = 4095;
const halfTables = new Map<number, Uint16Array>();
function halfTable(peak: number) {
  let table = halfTables.get(peak);
  if (!table) {
    table = new Uint16Array(STEPS + 1);
    for (let i = 0; i <= STEPS; i++) table[i] = DataUtils.toHalfFloat(peak * (i / STEPS) ** 2);
    halfTables.set(peak, table);
  }
  return table;
}

/** Decode square-root coded bytes to light, weighted for one switched layer. */
function decodeTable(scale: number) {
  const table = new Float32Array(256);
  for (let i = 0; i < 256; i++) table[i] = scale * (i / 255) ** 2;
  return table;
}

type Source = { pixels: Pixels; tables: readonly [Float32Array, Float32Array, Float32Array] };

/**
 * Add the active layers texel by texel into `out`. `order` maps an output texel to its
 * source texel, because the volume is stored as a sheet of tiles.
 */
function combine(sources: Source[], out: Uint16Array, order: Uint32Array, peak: number) {
  const half = halfTable(peak);
  const inverse = 1 / peak;
  for (let i = 0; i < order.length; i++) {
    const from = order[i]! * 4;
    let r = 0;
    let g = 0;
    let b = 0;
    for (const { pixels, tables } of sources) {
      r += tables[0][pixels.data[from]!]!;
      g += tables[1][pixels.data[from + 1]!]!;
      b += tables[2][pixels.data[from + 2]!]!;
    }
    const to = i * 4;
    out[to] = half[Math.min(STEPS, (Math.sqrt(r * inverse) * STEPS + 0.5) | 0)]!;
    out[to + 1] = half[Math.min(STEPS, (Math.sqrt(g * inverse) * STEPS + 0.5) | 0)]!;
    out[to + 2] = half[Math.min(STEPS, (Math.sqrt(b * inverse) * STEPS + 0.5) | 0)]!;
  }
}

// Images are stored top row first; the bake measures heights from the bottom row.
const volumeOrder = /* @__PURE__ */ (() => {
  const order = new Uint32Array(GX * GY * GZ * 6);
  const width = TILES_X * GX;
  const height = TILES_Y * GZ;
  let i = 0;
  for (let direction = 0; direction < 6; direction++)
    for (let z = 0; z < GZ; z++)
      for (let y = 0; y < GY; y++)
        for (let x = 0; x < GX; x++) {
          const tile = direction * GY + y;
          const left = (tile % TILES_X) * GX + x;
          const row = Math.floor(tile / TILES_X) * GZ + z;
          order[i++] = (height - 1 - row) * width + left;
        }
  return order;
})();
const surfaceOrder = /* @__PURE__ */ (() => {
  const order = new Uint32Array(ATLAS_W * ATLAS_H);
  for (let y = 0, i = 0; y < ATLAS_H; y++)
    for (let x = 0; x < ATLAS_W; x++) order[i++] = (ATLAS_H - 1 - y) * ATLAS_W + x;
  return order;
})();

const volumeData = new Uint16Array(volumeOrder.length * 4);
const surfaceData = new Uint16Array(surfaceOrder.length * 4);

/** Ambient-cube slabs (+x, −x, +y, −y, +z, −z) stacked along the depth of one 3D texture. */
const volume = new Data3DTexture(volumeData, GX, GY, GZ * 6);
volume.format = RGBAFormat;
volume.type = HalfFloatType;
volume.minFilter = volume.magFilter = LinearFilter;
volume.wrapS = volume.wrapT = volume.wrapR = ClampToEdgeWrapping;
volume.unpackAlignment = 1;

const surfaces = new DataTexture(surfaceData, ATLAS_W, ATLAS_H, RGBAFormat, HalfFloatType);
surfaces.minFilter = surfaces.magFilter = LinearFilter;

const uniforms = {
  roomGiVolume: { value: volume },
  roomGiSurfaces: { value: surfaces },
  /** Irradiance at the panorama's position, so gloss dims with the light around each object. */
  roomGiCapture: { value: Array.from({ length: 6 }, () => new Vector3(1, 1, 1)) },
  /** Current light level relative to the one the panorama was rendered under. */
  roomReflectionLevel: { value: new Vector3(1, 1, 1) },
} satisfies Record<string, IUniform>;

const weightsOf = (weights: GiWeights) =>
  (Object.entries(weights) as [GiLayer, readonly [number, number, number]][]).filter(([, rgb]) =>
    rgb.some((value) => value > 0)
  );

/** Small residual against Cycles renders from the same cameras, measured on plaster and cloth. */
const CALIBRATION = [1, 0.99, 0.93] as const;

/** Switch the room's baked light. Returns false if a layer has still to download. */
export function composeRoomGi(
  weights: GiWeights,
  reflectionWeights: GiWeights,
  loaded: ReadonlyMap<GiLayer, LayerPixels>
) {
  const active = weightsOf(weights);
  if (active.some(([name]) => !loaded.has(name))) return false;
  for (const [kind, out, order, texture] of [
    ['volume', volumeData, volumeOrder, volume],
    ['surfaces', surfaceData, surfaceOrder, surfaces],
  ] as const) {
    let peak = 0;
    const sources = active.map(([name, rgb]) => {
      const scale = scales[`${kind}-${name}`]! * Math.PI;
      peak += scale * Math.max(...rgb);
      return {
        pixels: loaded.get(name)![kind],
        tables: rgb.map((value, c) =>
          decodeTable(scale * value * CALIBRATION[c]!)
        ) as unknown as Source['tables'],
      };
    });
    if (active.length) combine(sources, out, order, peak);
    else out.fill(0);
    texture.needsUpdate = true;
  }

  const here = captureIrradiance(weights, loaded);
  const there = captureIrradiance(reflectionWeights, loaded);
  const now = new Vector3();
  const then = new Vector3();
  here.forEach((value, i) => {
    uniforms.roomGiCapture.value[i]!.copy(value).max(new Vector3(1e-4, 1e-4, 1e-4));
    now.add(value);
    then.add(there[i]!);
  });
  uniforms.roomReflectionLevel.value.set(
    now.x / Math.max(then.x, 1e-4),
    now.y / Math.max(then.y, 1e-4),
    now.z / Math.max(then.z, 1e-4)
  );
  return true;
}

function captureIrradiance(weights: GiWeights, loaded: ReadonlyMap<GiLayer, LayerPixels>) {
  const at = [PROBE.x / ROOM.width, PROBE.y / ROOM.height, PROBE.z / ROOM.depth] as const;
  const x = Math.round(at[0] * GX - 0.5);
  const y = Math.round(at[1] * GY - 0.5);
  const z = Math.round(at[2] * GZ - 0.5);
  return Array.from({ length: 6 }, (_, direction) => {
    const from = volumeOrder[((direction * GZ + z) * GY + y) * GX + x]! * 4;
    const sum = new Vector3();
    for (const [name, rgb] of weightsOf(weights)) {
      const pixels = loaded.get(name)?.volume.data;
      if (!pixels) continue;
      const scale = scales[`volume-${name}`]! * Math.PI;
      sum.x += scale * rgb[0] * (pixels[from]! / 255) ** 2;
      sum.y += scale * rgb[1] * (pixels[from + 1]! / 255) ** 2;
      sum.z += scale * rgb[2] * (pixels[from + 2]! / 255) ** 2;
    }
    return sum;
  });
}

/**
 * Put the lamps back into a panorama at their measured brightness. They are far beyond an
 * eight-bit picture's range, and they make the highlights on steel, stone and glazed tile.
 */
function paintLamps(out: Uint16Array, width: number, height: number, lamps: number[][]) {
  for (const [x, y, z, solidAngle, ...glow] of lamps as [number, number, number, number][]) {
    const column = (Math.atan2(z, x) / (2 * Math.PI) + 0.5) * width;
    const row = (Math.asin(y) / Math.PI + 0.5) * height;
    const across = Math.sqrt(Math.max(1 - y * y, 1e-4));
    const texel = ((2 * Math.PI) / width) * (Math.PI / height) * across;
    // Keep the lamp's energy when it is smaller than one texel.
    const radius = Math.max(Math.sqrt(solidAngle / Math.PI) / (Math.PI / height), 0.75);
    const texels: number[] = [];
    for (let v = Math.floor(row - radius); v <= row + radius; v++)
      for (let u = Math.floor(column - radius / across); u <= column + radius / across; u++)
        if (Math.hypot((u + 0.5 - column) * across, v + 0.5 - row) <= radius)
          texels.push((v * width + ((u + width) % width)) * 4);
    const share = solidAngle / (texels.length * texel);
    for (const to of texels)
      (glow as number[]).forEach((value, c) => {
        out[to + c] = DataUtils.toHalfFloat(Math.min(value * share, 4000));
      });
  }
}

const reflections = new Map<string, Promise<DataTexture>>();
/** A Cycles panorama of this room, for polished and metal finishes. */
export function loadRoomReflection(name: 'evening' | 'daylight') {
  let reflection = reflections.get(name);
  if (!reflection) {
    reflection = readPixels(`reflection-${name}`).then(({ data, width, height }) => {
      const table = halfTable(scales[`reflection-${name}`]!);
      const out = new Uint16Array(width * height * 4);
      const one = DataUtils.toHalfFloat(1);
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const from = ((height - 1 - y) * width + x) * 4;
          const to = (y * width + x) * 4;
          for (let c = 0; c < 3; c++)
            out[to + c] = table[Math.round((data[from + c]! / 255) * STEPS)]!;
          out[to + 3] = one;
        }
      paintLamps(out, width, height, manifest.lamps[name]);
      const texture = new DataTexture(out, width, height, RGBAFormat, HalfFloatType);
      texture.mapping = EquirectangularReflectionMapping;
      texture.colorSpace = LinearSRGBColorSpace;
      texture.wrapS = RepeatWrapping;
      texture.minFilter = texture.magFilter = LinearFilter;
      texture.needsUpdate = true;
      return texture;
    });
    reflection.catch(() => reflections.delete(name));
    reflections.set(name, reflection);
  }
  return reflection;
}

const surfacePlanes: Record<RoomSurface, { u: string; v: string; top?: number }> = {
  floor: { u: 'roomPoint.x / 8.4', v: 'roomPoint.z / 7.0' },
  ceiling: { u: 'roomPoint.x / 8.4', v: 'roomPoint.z / 7.0' },
  window: { u: 'roomPoint.z / 7.0', v: 'roomPoint.y / 2.7' },
  kitchen: { u: 'roomPoint.x / 8.4', v: 'roomPoint.y / 2.7' },
  gallery: { u: 'roomPoint.x / 8.4', v: 'roomPoint.y / 2.7' },
  lining: { u: 'roomPoint.z / 7.0', v: 'roomPoint.y / 2.7' },
  dining: { u: '(roomPoint.x - 6.15) / 1.4', v: '(roomPoint.z - 2.2) / 0.8', top: 0.745 },
  island: { u: '(roomPoint.x - 1.6035) / 2.133', v: '(roomPoint.z - 1.7095) / 0.857', top: 0.93 },
  bench: { u: 'roomPoint.z / 0.63', v: '(roomPoint.x - 0.275) / 4.26', top: 0.93 },
};

const volumeLookup = /* glsl */ `
  // Step off the surface: probes behind it belong to the inside of the object.
  iblIrradiance = roomCube(roomPoint + roomFace * 0.12, roomNormal);
  // The volume starts at the wall line. Light falls off down the 90 mm stud cavity.
  iblIrradiance *= mix(0.42, 1.0, clamp(1.0 + roomPoint.x / 0.09, 0.0, 1.0));`;

function surfaceLookup(surface: RoomSurface) {
  const [left, bottom, width, height] = manifest.surfaces[surface] as [
    number,
    number,
    number,
    number,
  ];
  const { u, v, top } = surfacePlanes[surface];
  const sheet = /* glsl */ `
    vec2 roomSheet = vec2(${left.toFixed(1)}, ${bottom.toFixed(1)}) + clamp(
      vec2(${u}, ${v}) * vec2(${width.toFixed(1)}, ${height.toFixed(1)}),
      vec2(0.5), vec2(${(width - 0.5).toFixed(1)}, ${(height - 0.5).toFixed(1)}));
    iblIrradiance = texture2D(roomGiSurfaces, roomSheet / vec2(${ATLAS_W}.0, ${ATLAS_H}.0)).rgb;
  `;
  // The GLBs batch the horizontal tops together with their edges and legs.
  // Only the upper face can receive shadows from the objects resting on it.
  if (top === undefined) return sheet;
  return /* glsl */ `
    if (roomFace.y > 0.7 && abs(roomPoint.y - ${top}) < 0.002) {
      ${sheet}
    } else {
      ${volumeLookup}
    }`;
}

const parameters = /* glsl */ `
  uniform highp sampler3D roomGiVolume;
  uniform sampler2D roomGiSurfaces;
  uniform vec3 roomGiCapture[6];
  uniform vec3 roomReflectionLevel;

  // World metres of this fragment, recovered from the view position every lit material has.
  vec3 roomFragment() {
    return ((vec4(-vViewPosition, 1.0) - viewMatrix[3]) * viewMatrix).xyz;
  }

  vec3 roomCube(vec3 at, vec3 facing) {
    vec3 cell = clamp(at / vec3(8.4, 2.7, 7.0),
      0.5 / vec3(${GX}.0, ${GY}.0, ${GZ}.0), 1.0 - 0.5 / vec3(${GX}.0, ${GY}.0, ${GZ}.0));
    vec3 slab = vec3(0.0, 2.0, 4.0) + step(facing, vec3(0.0));
    vec3 weight = facing * facing;
    return weight.x * texture(roomGiVolume, vec3(cell.xy, (slab.x + cell.z) / 6.0)).rgb
      + weight.y * texture(roomGiVolume, vec3(cell.xy, (slab.y + cell.z) / 6.0)).rgb
      + weight.z * texture(roomGiVolume, vec3(cell.xy, (slab.z + cell.z) / 6.0)).rgb;
  }

  vec3 roomCapture(vec3 facing) {
    vec3 weight = facing * facing;
    return weight.x * (facing.x > 0.0 ? roomGiCapture[0] : roomGiCapture[1])
      + weight.y * (facing.y > 0.0 ? roomGiCapture[2] : roomGiCapture[3])
      + weight.z * (facing.z > 0.0 ? roomGiCapture[4] : roomGiCapture[5]);
  }
`;

// The panorama was rendered at (4.15, 1.28, 2.93). A reflected ray meets a wall long before
// the horizon, so reproject that intersection: the window and floor then keep their heights
// as the viewer walks around a piece of polished steel.
const boxedReflection = ShaderChunk.envmap_physical_pars_fragment.replaceAll(
  'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );',
  /* glsl */ `
    vec3 roomSize = vec3(8.4, 2.7, 7.0);
    vec3 roomOrigin = clamp(roomFragment(), vec3(0.001), roomSize - vec3(0.001));
    vec3 roomRay = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), reflectVec)) * max(abs(reflectVec), vec3(0.0001));
    vec3 roomExit = (mix(vec3(0.0), roomSize, step(vec3(0.0), roomRay)) - roomOrigin) / roomRay;
    vec3 roomHit = roomOrigin + reflectVec * min(roomExit.x, min(roomExit.y, roomExit.z));
    reflectVec = normalize(mix(normalize(roomHit - vec3(4.15, 1.28, 2.93)), reflectVec, smoothstep(0.42, 0.88, roughness)));
    vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
  `
);

function lighting(surface: RoomSurface | undefined, translucent: boolean) {
  return (
    ShaderChunk.lights_fragment_maps.replace(
      'iblIrradiance += getIBLIrradiance( geometryNormal );',
      ''
    ) +
    /* glsl */ `
    {
      vec3 roomPoint = roomFragment();
      vec3 roomNormal = normalize((vec4(geometryNormal, 0.0) * viewMatrix).xyz);
      vec3 roomFace = normalize((vec4(nonPerturbedNormal, 0.0) * viewMatrix).xyz);
      ${surface ? surfaceLookup(surface) : volumeLookup}
      ${translucent ? 'iblIrradiance += 0.55 * roomCube(roomPoint - roomFace * 0.05, -roomNormal);' : ''}
      const vec3 roomLuma = vec3(0.2126, 0.7152, 0.0722);
      float roomShelter = dot(iblIrradiance, roomLuma) / max(dot(roomCapture(roomNormal), roomLuma), 1e-4);
      // A mirror shows surfaces elsewhere in the room, whatever light falls on the mirror.
      #ifdef STANDARD
      roomShelter = mix(clamp(roomShelter, 0.25, 1.0), clamp(roomShelter, 0.0, 1.35), smoothstep(0.05, 0.55, material.roughness));
      #endif
      #if defined( RE_IndirectSpecular )
      radiance *= roomReflectionLevel * roomShelter;
      clearcoatRadiance *= roomReflectionLevel * roomShelter;
      #endif
    }
  `
  );
}

/** Options a component sets on `material.userData` before the finish is first drawn. */
export type RoomFinish = {
  /** Read the surface atlas instead of the volume. The face must lie on that plane. */
  roomSurface?: RoomSurface;
  /** Cloth that also glows with the light behind it. */
  roomTranslucent?: boolean;
  /** Strength of vertex-painted contact shading, where the bake already covers part of it. */
  roomContact?: number;
};

const patched = new WeakSet<MeshStandardMaterial>();

function receiveRoomGi(material: MeshStandardMaterial) {
  if (patched.has(material)) return;
  patched.add(material);
  const { roomSurface, roomTranslucent, roomContact } = material.userData as RoomFinish;
  const previousKey = material.customProgramCacheKey();
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>', parameters + boxedReflection)
      .replace('#include <lights_fragment_maps>', lighting(roomSurface, !!roomTranslucent));
    if (roomContact !== undefined) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
          diffuseColor.rgb *= mix(vec3(1.0), vColor.rgb, ${roomContact.toFixed(3)});
        #endif`
      );
    }
  };
  material.customProgramCacheKey = () =>
    `room-gi|${roomSurface ?? ''}|${roomTranslucent ? 'through' : ''}|${roomContact ?? ''}|${previousKey}`;
  material.needsUpdate = true;
}

function lightFinish(node: Object3D) {
  if (!(node instanceof Mesh)) return;
  const { material } = node;
  if (Array.isArray(material)) {
    for (const item of material) if (item instanceof MeshStandardMaterial) receiveRoomGi(item);
  } else if (material instanceof MeshStandardMaterial) receiveRoomGi(material);
}

/** Prewarm all finishes, but skip hidden subtrees on each subsequent draw. */
export function applyRoomGi(root: Object3D, visibleOnly = false) {
  if (visibleOnly) root.traverseVisible(lightFinish);
  else root.traverse(lightFinish);
}
