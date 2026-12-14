import profile from './circuit-profile.json';
import { DIN_Z, MM } from './din';
import enclosure from './enclosure-profile.json';

export type Vec3 = [number, number, number];

export type CircuitPole = {
  id: string;
  label: string;
  rating: string;
  index: number;
};

/** One main switch followed by the poles in the printed schedule. */
const RCBO_WIDTH = 0.17;
const POLE_SPAN = profile.poles.length * RCBO_WIDTH;

export const BOARD = {
  width: enclosure.tubWidth * MM,
  height: enclosure.tubHeight * MM,
  /** Nominal tub depth. The front flange projects just past the studs. */
  depth: 0.72,
  railY: 0,
  /** Rail sits back from the door so device noses clear it (see DIN_Z). */
  railZ: -0.12,
  mainWidth: RCBO_WIDTH,
  // Exact pole pitch — modules abut
  rcboWidth: RCBO_WIDTH,
  /** Centered pole row — enclosure hugs the modules */
  firstModuleX: -POLE_SPAN / 2,
  /** Front plane of the flush-mount frame; the door sits just inside it. */
  frontZ: 0.64,
};

export const CIRCUITS: CircuitPole[] = profile.poles.map(({ id, rating, lane }, index) => ({
  id,
  index,
  rating,
  label: lane?.replaceAll('-', ' ') ?? 'spare',
}));

export const ROOM_LOADS = {
  lighting: 'light-1',
  power: 'power-1',
  fridge: 'fridge',
  oven: 'wall-oven',
  induction: 'hot-plates',
  loungePower: 'power-2',
  loungeLight: 'light-2',
} as const;

/** A pole with no wall lane is a capped spare. */
export const ROOM_CIRCUIT_IDS = new Set(
  profile.poles.filter((pole) => pole.lane).map((pole) => pole.id)
);

/** 1-based circuit designation printed on the label strip and schedule. */
export function circuitNumber(circuit: CircuitPole): string {
  return String(circuit.index + 1);
}

export function mainSwitchX(): number {
  return BOARD.firstModuleX;
}

export function rcboX(index: number): number {
  return BOARD.firstModuleX + (index + 1) * BOARD.rcboWidth;
}

/** Centre of each printed name on the fitted cover, matching cover() in model.py. */
export function circuitStripPosition(index: number): Vec3 {
  const labelZ = moduleBodyZ() + DIN_Z.shoulder + 3.85 * MM;
  return [rcboX(index), -37.8 * MM, labelZ];
}

export function moduleBodyZ(): number {
  return BOARD.railZ + 0.03 - DIN_Z.rear;
}
