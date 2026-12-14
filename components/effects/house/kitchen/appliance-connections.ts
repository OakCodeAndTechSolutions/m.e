import { ROOM_LOADS } from '../../switchboard/circuit-data';
import type { Vec3 } from '../../switchboard/circuit-data';
import { sampleRoute, type RouteCorner } from '../../switchboard/wiring/cable-route';
import { DISHWASHER, FIXTURES } from '../room-layout';

/** Cord centre where it leaves a fully seated, downward-exit Type I plug. */
export const OUTLET_PLUG = { x: -0.029, y: -0.048, z: 0.03 } as const;
/** All inspection eyes are inside the cabinet, less than this distance from their plate. */
export const CABINET_INSPECTION_DISTANCE = 0.64;

/** The rocker has extra reach above the plate; the separate plug target follows its housing below. */
export const OUTLET_TARGETS = {
  rocker: { centre: [-0.029, 0.028, 0.019] as Vec3, size: [0.037, 0.035, 0.01] as Vec3 },
  plug: { centre: [-0.029, -0.011, 0.03] as Vec3, size: [0.044, 0.038, 0.017] as Vec3 },
};

export const CORD_PORTS = {
  fridge: { centre: [4.868, 1.829, 0.031] as Vec3, radius: 0.023 },
  dishwasher: { centre: [3.639, 0.244, 0.037] as Vec3, radius: 0.022 },
};

function connection(
  circuit: string,
  plate: { x: number; y: number; z: number },
  path: Vec3[],
  entry: Vec3
) {
  const outlet: Vec3 = [plate.x, plate.y, plate.z];
  const seat: Vec3 = [plate.x + OUTLET_PLUG.x, plate.y - 0.008, plate.z + 0.016];
  const heel: Vec3 = [plate.x + OUTLET_PLUG.x, plate.y + OUTLET_PLUG.y, plate.z + OUTLET_PLUG.z];
  const flex: RouteCorner[] = [heel, ...path, entry].map((at) => ({ at, radius: 0.045 }));
  return {
    circuit,
    outlet,
    seat,
    heel,
    entry,
    flex,
    throughPlug: [outlet, seat, heel].map((at) => ({ at, radius: 0.005 })),
    samples: sampleRoute(flex, { radius: 0.045, step: 0.018 }),
  };
}

export const APPLIANCE_CONNECTIONS = {
  fridge: connection(
    ROOM_LOADS.fridge,
    FIXTURES.fridgeGpo,
    [
      [4.881, 1.915, 0.042],
      [4.868, 1.858, 0.031],
      CORD_PORTS.fridge.centre,
      [4.868, 1.787, 0.031],
      [4.883, 1.74, 0.019],
      [4.904, 1.33, 0.02],
      [4.926, 0.72, 0.019],
      [4.949, 0.22, 0.016],
      [4.975, 0.088, 0.018],
      [5.036, 0.056, 0.022],
      [5.103, 0.091, 0.018],
      [5.13, 0.162, 0.017],
      [5.13, 0.178, 0.019],
    ],
    // The Blender cabinet back starts 2 mm forward of its 35 mm placement offset.
    [5.13, 0.178, 0.037]
  ),
  dishwasher: connection(
    ROOM_LOADS.power,
    FIXTURES.dwGpo,
    [
      [3.761, 0.305, 0.041],
      [3.782, 0.219, 0.067],
      [3.795, 0.151, 0.117],
      [3.755, 0.143, 0.152],
      [3.713, 0.152, 0.127],
      [3.687, 0.199, 0.063],
      [3.67, 0.244, 0.037],
      CORD_PORTS.dishwasher.centre,
      [3.59, 0.244, 0.037],
      [3.555, 0.231, 0.02],
      [3.55, 0.22, 0.021],
    ],
    // Fixed rear sheet of the fitted dishwasher, clear of the moving door and racks.
    [3.55, 0.22, DISHWASHER.backZ]
  ),
};

export type CordedAppliance = keyof typeof APPLIANCE_CONNECTIONS;
