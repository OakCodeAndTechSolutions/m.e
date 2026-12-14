import { ROOM_LOADS, type Vec3 } from '../../switchboard/circuit-data';
import type { RouteCorner } from '../../switchboard/wiring/cable-route';
import { APPLIANCE_CONNECTIONS, type CordedAppliance } from '../kitchen/appliance-connections';
import { exposedCables } from './exposed-wall';
import {
  BOARD_MOUNT,
  PENDANTS,
  FIXTURES,
  HEIGHTS,
  ISLAND,
  KITCHEN,
  KITCHEN_BAYS,
  ROOM,
} from '../room-layout';

type Installation = {
  runs: RouteCorner[][];
  endpoints: Vec3[];
  view: { stand: [number, number]; target: Vec3; eye?: Vec3; fov?: number };
  appliance?: CordedAppliance;
};
const CEILING = ROOM.height - 0.055;
const KITCHEN_WALL = HEIGHTS.cavityZ;
const LOUNGE_WALL = ROOM.depth - 0.038;
const BOARD_VIEW: Installation['view'] = {
  stand: [0.95, BOARD_MOUNT.z],
  target: [0, BOARD_MOUNT.y, BOARD_MOUNT.z],
};

const point = ({ x, y, z }: { x: number; y: number; z: number }): Vec3 => [x, y, z];

function route(...points: Vec3[]): RouteCorner[] {
  return points.map((at) => ({ at, radius: 0.085 }));
}

export function installationFor(id: string): Installation | undefined {
  const feeds = exposedCables().filter((cable) => cable.circuitId === id);
  const origin = feeds.at(-1)?.corners.at(-1)?.at;
  if (!origin || id === 'submain') return undefined;
  const from: Vec3 = [0.07, CEILING, origin[2]];

  if (id === ROOM_LOADS.lighting || id === ROOM_LOADS.loungeLight) {
    const inKitchen = id === ROOM_LOADS.lighting;
    const z = inKitchen ? 1.5 : 5.5;
    const downlights: Vec3[] = [
      [2, ROOM.height - 0.024, z],
      [4.4, ROOM.height - 0.024, z],
    ];
    const branch: Vec3 = [2, CEILING, z];
    const ceilingMounts: Vec3[] = inKitchen
      ? PENDANTS.map(({ x, z }): Vec3 => [x, CEILING, z])
      : [point(FIXTURES.loungeSconce1), point(FIXTURES.loungeSconce2)];
    const taskLights: Vec3[] = [
      ...(
        [
          [KITCHEN_BAYS.sink.x, KITCHEN_BAYS.cook.x],
          [KITCHEN_BAYS.cabL.x, KITCHEN_BAYS.fridge.x],
        ] as const
      ).map(([left, right]): Vec3 => [
        (left + right) / 2,
        KITCHEN.upperY - 0.014,
        KITCHEN.upperDepth - 0.05,
      ]),
      [FIXTURES.rangehood.x, FIXTURES.rangehood.y + 0.02, 0.28],
    ];
    const secondDimmer = point(FIXTURES.loungeDimmerB);
    const roomFixtures = inKitchen ? taskLights : [secondDimmer];
    return {
      runs: [
        route(origin, from, [from[0], CEILING, z], branch, [4.4, CEILING, z], downlights[1]!),
        route(branch, downlights[0]!),
        ...(inKitchen
          ? [route(branch, [2, CEILING, ISLAND.z], ...ceilingMounts)]
          : ceilingMounts.map((end, i) =>
              route([downlights[i]![0], CEILING, z], [end[0], CEILING, LOUNGE_WALL], end)
            )),
        ...(inKitchen
          ? taskLights.map((end) =>
              route(
                [2, CEILING, KITCHEN_WALL],
                [end[0], CEILING, KITCHEN_WALL],
                [end[0], end[1], KITCHEN_WALL],
                end
              )
            )
          : [
              route(
                [2, CEILING, LOUNGE_WALL],
                [secondDimmer[0], CEILING, LOUNGE_WALL],
                secondDimmer
              ),
            ]),
        route(branch, [branch[0], CEILING, inKitchen ? KITCHEN_WALL : LOUNGE_WALL]),
      ],
      endpoints: [...downlights, ...ceilingMounts, ...roomFixtures],
      // Frame both pendants with the island and the task lights below them, even on a phone.
      view: inKitchen
        ? { stand: [3.35, 4.85], target: [ISLAND.x, 1.62, ISLAND.z] }
        : { stand: [3.9, 5.83], target: [3, 2.52, z] },
    };
  }

  if (id === ROOM_LOADS.loungePower) {
    const end = point(FIXTURES.loungeGpo);
    return {
      runs: [
        route(origin, from, [from[0], CEILING, LOUNGE_WALL], [end[0], CEILING, LOUNGE_WALL], end),
      ],
      endpoints: [end],
      view: { stand: [4.45, 5.68], target: point(FIXTURES.tv) },
    };
  }

  const kitchen: Record<string, { first: Vec3; stops?: Vec3[]; view: Installation['view'] }> = {
    [ROOM_LOADS.fridge]: {
      first: point(FIXTURES.fridgeGpo),
      view: { stand: [5.1, 2.06], target: [5.1, 1.14, 0.66] },
    },
    [ROOM_LOADS.oven]: {
      first: [FIXTURES.oven.x, HEIGHTS.ovenY, KITCHEN_WALL],
      view: { stand: [1.82, 1.48], target: [FIXTURES.oven.x, 0.65, 0.57] },
    },
    [ROOM_LOADS.induction]: {
      first: point(FIXTURES.cookIsolator),
      stops: [[FIXTURES.cooktop.x, 0.87, 0.26]],
      view: { stand: [1.82, 1.48], target: point(FIXTURES.cooktop) },
    },
    [ROOM_LOADS.power]: {
      first: point(FIXTURES.gpoSingle),
      stops: [point(FIXTURES.dwGpo), point(FIXTURES.gpoDouble)],
      view: { stand: [3.95, 1.65], target: [3.55, 0.72, 0.49] },
    },
  };
  const target = kitchen[id];
  if (!target) return undefined;
  const [x, y, z] = target.first;
  const drop = route(
    origin,
    from,
    [from[0], CEILING, KITCHEN_WALL],
    [x, CEILING, KITCHEN_WALL],
    [x, y, KITCHEN_WALL],
    [x, y, z]
  );
  const downstream: RouteCorner[][] = [];
  let previous = target.first;
  for (const end of target.stops ?? []) {
    downstream.push(
      route(
        previous,
        [previous[0], previous[1], KITCHEN_WALL],
        [end[0], previous[1], KITCHEN_WALL],
        [end[0], end[1], KITCHEN_WALL],
        end
      )
    );
    previous = end;
  }
  const endpoints = [target.first, ...(target.stops ?? [])];
  const appliance =
    id === ROOM_LOADS.power ? 'dishwasher' : id === ROOM_LOADS.fridge ? 'fridge' : undefined;
  if (appliance) {
    const connection = APPLIANCE_CONNECTIONS[appliance];
    downstream.push(connection.throughPlug, connection.flex);
    endpoints.push(connection.entry);
  }
  return {
    runs: [drop, ...downstream],
    endpoints,
    view: target.view,
    appliance,
  };
}

export function circuitView(id: string, aspect = 1.6): Installation['view'] {
  // The eye is inside the opened cabinet volume, so its doors and worktop cannot mask the plug.
  // Stand remains a navigable place in the aisle for resuming the walk after inspection.
  if (id === 'fridge-plug') {
    return {
      stand: [4.92, 1.23],
      eye: [4.99, 1.986, aspect < 0.72 ? 0.5 : 0.43],
      target: [4.902, 1.951, 0.036],
      fov: aspect < 0.72 ? 43 : 36,
    };
  }
  if (id === 'dishwasher-plug') {
    if (aspect < 0.72) {
      return {
        stand: [3.81, 1.23],
        eye: [3.877, 0.343, 0.57],
        target: [3.755, 0.267, 0.058],
        fov: 60,
      };
    }
    return {
      stand: [3.81, 1.23],
      eye: [3.883, 0.354, 0.535],
      target: [3.766, 0.279, 0.058],
      fov: 45,
    };
  }
  const view = installationFor(id)?.view ?? BOARD_VIEW;
  if (id === ROOM_LOADS.power && aspect < 0.72) {
    return { stand: [4.06, 2.14], target: [3.47, 0.68, 0.49] };
  }
  if (id === ROOM_LOADS.fridge && aspect < 0.72) {
    return { ...view, stand: [view.stand[0], 2.64] };
  }
  return view;
}
