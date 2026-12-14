import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import prints from '../switchboard/board-prints.json';
import { ROOM_LOADS, CIRCUITS, ROOM_CIRCUIT_IDS } from '../switchboard/circuit-data';
import { BOARD_METRES_PER_UNIT } from '../switchboard/din';
import { BOARD_CABLE_ENTRIES, CABLE_SIZE } from '../switchboard/wiring/board-cables';
import lighting from '@/public/models/learning-room/optimized/gi/gi.json';
import {
  HOUSE_GLB,
  ROOM_GLB,
  boardEntryModelPaths,
  diningModelPaths,
  preloadRoomModelPaths,
} from './room-assets';

describe('preloadRoomModelPaths', () => {
  it('loads the closed board and appliances before the chassis and dining furnishings', () => {
    const initial = preloadRoomModelPaths();
    expect(initial).toContain(ROOM_GLB.fridge);
    expect(initial).toContain(HOUSE_GLB.dishwasher);
    expect(initial).toContain(HOUSE_GLB['board-door']);
    expect(initial).not.toContain(HOUSE_GLB['board-chassis']);
    expect(diningModelPaths.every((file) => !initial.includes(file))).toBe(true);
    expect(new Set([...initial, ...diningModelPaths, HOUSE_GLB['board-chassis']])).toEqual(
      new Set([...Object.values(ROOM_GLB), ...Object.values(HOUSE_GLB)])
    );
  });

  it('only preloads models that belong to the board view when entering at the switchboard', () => {
    expect(boardEntryModelPaths).toContain(HOUSE_GLB['board-door']);
    expect(boardEntryModelPaths).toContain(HOUSE_GLB['board-devices']);
    expect(boardEntryModelPaths).toContain(ROOM_GLB.switch);
    expect(boardEntryModelPaths).not.toContain(HOUSE_GLB['board-chassis']);
    expect(boardEntryModelPaths).not.toContain(ROOM_GLB.fridge);
    expect(boardEntryModelPaths).not.toContain(HOUSE_GLB.sofa);
    expect(boardEntryModelPaths.every((path) => preloadRoomModelPaths().includes(path))).toBe(true);
  });

  it('serves a local GLB for every registered room object', () => {
    for (const url of [...Object.values(ROOM_GLB), ...Object.values(HOUSE_GLB)]) {
      const file = path.join(process.cwd(), 'public', url.split('?')[0]!);
      expect(existsSync(file), url).toBe(true);
      expect(readFileSync(file).subarray(0, 4).toString('ascii'), url).toBe('glTF');
    }
  });
});

type GlbJson = {
  nodes: {
    name?: string;
    children?: number[];
    mesh?: number;
    translation?: number[];
    scale?: number[];
  }[];
  meshes: { primitives: { attributes: { POSITION: number }; material: number }[] }[];
  materials: { name: string }[];
  accessors: { bufferView?: number; min?: number[]; max?: number[] }[];
  bufferViews: { byteOffset?: number; byteLength: number }[];
  images?: { uri?: string; bufferView?: number }[];
};

function readGlb(filename: string) {
  const bytes = readFileSync(filename);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString()) as GlbJson;
  const bin = bytes.subarray(28 + jsonLength);
  return { json, bin };
}

describe('board circuit profile', () => {
  it('provides one printed device per pole and a wall lane for each room circuit', () => {
    expect(CIRCUITS).toHaveLength(12);
    expect(new Set(CIRCUITS.map(({ id }) => id)).size).toBe(CIRCUITS.length);
    for (const { rating } of CIRCUITS) expect(prints).toHaveProperty('face-' + rating);
    expect(ROOM_CIRCUIT_IDS).toEqual(new Set(Object.values(ROOM_LOADS)));
    expect(BOARD_CABLE_ENTRIES.map(({ circuitId }) => circuitId)).toEqual([
      ...[...ROOM_CIRCUIT_IDS].reverse(),
      'submain',
    ]);
  });

  it('joins the wall cables to the matching wires in the shipped chassis', () => {
    const file = HOUSE_GLB['board-chassis'].split('?')[0]!;
    const { json } = readGlb(path.join(process.cwd(), 'public', file));
    const wires = new Map(
      json.nodes.filter((node) => node.name?.startsWith('wire:')).map((node) => [node.name, node])
    );
    const bounds = (name: string) => {
      const node = wires.get(name)!;
      return json.accessors[json.meshes[node.mesh!]!.primitives[0]!.attributes.POSITION]!;
    };
    const expected = BOARD_CABLE_ENTRIES.flatMap(({ circuitId }) =>
      ['active', 'earth', 'neutral', 'sheath', 'tag'].map(
        (part) => 'wire:' + circuitId + ':' + part
      )
    );
    expect(new Set(wires.keys())).toEqual(new Set(expected));
    for (const {
      circuitId,
      kind,
      point: [x, y, z],
    } of BOARD_CABLE_ENTRIES) {
      const wire = 'wire:' + circuitId;
      const sheath = bounds(wire + ':sheath');
      const tag = bounds(wire + ':tag');
      const centre = (axis: number) => (tag.min![axis]! + tag.max![axis]!) / 2;
      const cable = CABLE_SIZE[kind];
      expect(sheath.max![0]! - sheath.min![0]!, wire).toBeCloseTo(cable.w, 4);
      // Blender places each tag 12 mm below the entry, 0.5 mm proud of the sheath.
      expect(centre(0), wire).toBeCloseTo(x * BOARD_METRES_PER_UNIT, 4);
      expect(centre(1), wire).toBeCloseTo(y * BOARD_METRES_PER_UNIT - 0.012, 4);
      expect(centre(2), wire).toBeCloseTo(z * BOARD_METRES_PER_UNIT + cable.t / 2 + 0.0005, 4);
    }
  });
});

describe('optimized room models', () => {
  it('keeps the tableware with the dining assets and the contact shadows on distinct sheets', () => {
    expect(diningModelPaths).toContain(HOUSE_GLB.tableware);
    const { json } = readGlb(
      path.join(process.cwd(), 'public', HOUSE_GLB.tableware.split('?')[0]!)
    );
    expect(json.materials.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        'Iron blue stoneware',
        'lemon',
        'wooden_bowl_02',
        'wooden_cutting_board',
      ])
    );

    const sheets = Object.entries(lighting.surfaces);
    expect(Object.keys(lighting.surfaces)).toEqual(
      expect.arrayContaining(['dining', 'island', 'bench'])
    );
    const [width, height] = lighting.atlas;
    for (const [index, [name, [x, y, w, h]]] of sheets.entries()) {
      expect(x + w, name).toBeLessThanOrEqual(width);
      expect(y + h, name).toBeLessThanOrEqual(height);
      for (const [other, [a, b, u, v]] of sheets.slice(index + 1)) {
        expect(x + w <= a || a + u <= x || y + h <= b || b + v <= y, name + ' / ' + other).toBe(
          true
        );
      }
    }
  });

  it('keeps the dishwasher grip, controls and dispenser on the moving door and the racks in the case', () => {
    const url = HOUSE_GLB.dishwasher.split('?')[0]!;
    const { json } = readGlb(path.join(process.cwd(), 'public', url));
    const node = json.nodes.find((part) => part.name === 'dishwasher-door')!;
    const primitives = json.meshes[node.mesh!]!.primitives;
    const materials = primitives.map((part) => json.materials[part.material]!.name);
    expect(materials).toEqual(
      expect.arrayContaining([
        'Control panel glass',
        'Satin steel inside finger recess',
        'Wash dispenser grey polypropylene',
      ])
    );
    expect(materials).not.toContain('Nylon coated basket wire');
    expect(json.nodes.find((part) => part.name === 'Nylon coated basket wire')?.mesh).toBeDefined();
    const recess = primitives[materials.indexOf('Satin steel inside finger recess')]!;
    const bounds = json.accessors[recess.attributes.POSITION]!;
    expect(bounds.max![2]! - bounds.min![2]!).toBeGreaterThan(0.03);
  });

  it('fits the fabricated double bowl and pull-out mixer into the existing sink bay', () => {
    const url = HOUSE_GLB['sink-mixer'].split('?')[0]!;
    const { json } = readGlb(path.join(process.cwd(), 'public', url));
    const bounds = (name: string) => {
      const node = json.nodes.find((part) => part.name === name)!;
      return json.accessors[json.meshes[node.mesh!]!.primitives[0]!.attributes.POSITION]!;
    };
    const sink = bounds('Brushed 304 sink steel');
    expect(sink.max![0]! - sink.min![0]!).toBeCloseTo(0.75, 3);
    expect(sink.max![2]! - sink.min![2]!).toBeCloseTo(0.465, 3);
    expect(sink.min![1]).toBeLessThan(-0.198);
    expect(bounds('Brushed nickel mixer').max![1]).toBeCloseTo(0.43, 3);
  });

  it('keeps each media drawer front and box on its own moving assembly', () => {
    const filename = path.join(process.cwd(), 'public', HOUSE_GLB['media-console'].split('?')[0]!);
    const { json } = readGlb(filename);
    const left = json.nodes.find((node) => node.name === 'media-drawer-left')!;
    const right = json.nodes.find((node) => node.name === 'media-drawer-right')!;
    expect(left.translation![0]).toBeLessThan(-0.5);
    expect(right.translation![0]).toBeGreaterThan(0.5);
    expect(left.translation![2]).toBeCloseTo(right.translation![2]!);
    for (const drawer of [left, right]) {
      expect(drawer.children).toHaveLength(2);
      const meshes = drawer.children!.map((child) => json.nodes[child]!);
      expect(meshes.map(({ name }) => name)).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/^Drawer box/),
          expect.stringMatching(/^Handled acrylic front/),
        ])
      );
      expect(meshes.every(({ mesh }) => typeof mesh === 'number')).toBe(true);
    }
  });

  it('ships the fridge as five independently movable and individually batched assemblies', () => {
    const filename = path.join(process.cwd(), 'public', ROOM_GLB.fridge.split('?')[0]!);
    const { json } = readGlb(filename);
    const assemblies = ['case', 'door-left', 'door-right', 'drawer-upper', 'drawer-lower'].map(
      (name) => json.nodes.find((node) => node.name === name)!
    );
    expect(json.meshes).toHaveLength(5);
    expect(assemblies.map((assembly) => assembly.children?.length)).toEqual([1, 1, 1, 1, 1]);
    const batches = assemblies.map((assembly) => json.nodes[assembly.children![0]!]!);
    expect(new Set(batches.map((batch) => batch.mesh)).size).toBe(5);
    // Joining into a scaled control label previously skewed the entire pressed door's normals.
    for (const batch of batches) expect(batch.scale ?? [1, 1, 1]).toEqual([1, 1, 1]);
    const [, left, right, upper, lower] = assemblies;
    expect(left?.translation?.[0]).toBeLessThan(-0.4);
    expect(right?.translation?.[0]).toBeGreaterThan(0.4);
    expect(upper?.translation?.[1]).toBeGreaterThan(lower?.translation?.[1] ?? Infinity);
    expect(upper?.translation?.[2]).toBeCloseTo(lower?.translation?.[2] ?? Infinity);
  });

  it('keeps all nine island drawer mechanisms separate from their casing', () => {
    const url = HOUSE_GLB['kitchen-island'].split('?')[0]!;
    const { json } = readGlb(path.join(process.cwd(), 'public', url));
    const drawers = json.nodes.filter((node) =>
      /^island-drawer-[0-2]-[0-2]$/.test(node.name ?? '')
    );
    expect(drawers).toHaveLength(9);
    expect(new Set(drawers.map((node) => node.mesh)).size).toBe(9);
    expect(drawers.every((node) => typeof node.mesh === 'number')).toBe(true);
  });

  for (const url of Object.values(ROOM_GLB)) {
    if (url === ROOM_GLB.fridge) continue;
    it(`preserves geometry and hinge nodes: ${path.basename(url)}`, () => {
      const filename = path.join(process.cwd(), 'public', url.split('?')[0]!);
      const original = readGlb(filename.replace(`${path.sep}optimized${path.sep}`, path.sep));
      const optimized = readGlb(filename);
      // JSON re-encoding normalizes -0; transforms otherwise remain byte-for-byte numbers.
      expect(JSON.stringify(optimized.json.nodes)).toBe(JSON.stringify(original.json.nodes));
      expect(optimized.json.meshes).toEqual(original.json.meshes);
      expect(optimized.json.accessors.length).toBe(original.json.accessors.length);
      optimized.json.accessors.forEach((accessor, index) => {
        if (accessor.bufferView === undefined) return;
        const a = optimized.json.bufferViews[accessor.bufferView]!;
        const b = original.json.bufferViews[original.json.accessors[index]!.bufferView!]!;
        expect(
          optimized.bin
            .subarray(a.byteOffset ?? 0, (a.byteOffset ?? 0) + a.byteLength)
            .equals(original.bin.subarray(b.byteOffset ?? 0, (b.byteOffset ?? 0) + b.byteLength))
        ).toBe(true);
      });
      for (const image of optimized.json.images ?? []) {
        if (image.uri) expect(existsSync(path.join(path.dirname(filename), image.uri))).toBe(true);
      }
    });
  }
});
