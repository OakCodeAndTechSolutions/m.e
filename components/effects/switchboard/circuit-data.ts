import { DIN_Z, MM } from './din';
import enclosure from './enclosure-profile.json';

export type Vec3 = [number, number, number];

export type CircuitPole = {
  id: string;
  label: string;
  rating: string;
  index: number;
};

/**
 * Pole positions and planes shared by the controls and the modelled board. The carrier,
 * links and wiring are dimensioned in scripts/blender/switchboard/layout.py.
 */
/** Main + circuit poles (kept in sync with CIRCUITS.length + 1). */
const POLE_COUNT = 13; // 1 main + 12 RCBOs
const RCBO_WIDTH = 0.17;
const MODULE_PITCH = RCBO_WIDTH;
const POLE_SPAN = (POLE_COUNT - 1) * MODULE_PITCH;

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

export const CIRCUITS: CircuitPole[] = [
  { id: 'hot-plates', label: 'PROTECTED INDUCTION', rating: 'C32', index: 0 },
  { id: 'wall-oven', label: 'PROTECTED OVEN', rating: 'C16', index: 1 },
  { id: 'heat-bank', label: 'SPARE', rating: 'C20', index: 2 },
  { id: 'power-1', label: 'PROTECTED KITCHEN POWER', rating: 'C20', index: 3 },
  { id: 'power-2', label: 'PROTECTED LOUNGE POWER', rating: 'C20', index: 4 },
  { id: 'power-3', label: 'SPARE', rating: 'C16', index: 5 },
  { id: 'power-4', label: 'SPARE', rating: 'C16', index: 6 },
  { id: 'light-1', label: 'PROTECTED KITCHEN LIGHT', rating: 'C10', index: 7 },
  { id: 'light-2', label: 'PROTECTED LOUNGE LIGHT', rating: 'C10', index: 8 },
  { id: 'light-3', label: 'SPARE', rating: 'C10', index: 9 },
  { id: 'fridge', label: 'PROTECTED FRIDGE', rating: 'C16', index: 10 },
  { id: 'ac', label: 'SPARE', rating: 'C20', index: 11 },
];

/** Circuits that actually leave this board into the room. Spare poles stay capped. */
export const ROOM_CIRCUIT_IDS = new Set([
  'hot-plates',
  'wall-oven',
  'power-1',
  'power-2',
  'light-1',
  'light-2',
  'fridge',
]);

/** Strip the PROTECTED prefix used on schedule labels. */
export function circuitDisplayName(label: string) {
  return label.replace(/^PROTECTED\s+/i, '').trim();
}

/** 1-based circuit designation printed on the label strip and schedule. */
export function circuitNumber(circuit: CircuitPole): string {
  return String(circuit.index + 1);
}

/** Split a display name into short label-strip lines (max 3, ≤ ~9 chars each). */
export function circuitLabelLines(label: string): string[] {
  const words = circuitDisplayName(label).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last && `${last} ${word}`.length <= 9) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines.slice(0, 3);
}

export function modulePitch(): number {
  return BOARD.rcboWidth;
}

export function mainSwitchX(): number {
  return BOARD.firstModuleX;
}

export function rcboX(index: number): number {
  return BOARD.firstModuleX + modulePitch() + index * modulePitch();
}

/** Centre of each printed name on the fitted cover, matching cover() in model.py. */
export function circuitStripPosition(index: number): Vec3 {
  const labelZ = moduleBodyZ() + DIN_Z.shoulder + 3.85 * MM;
  return [rcboX(index), -37.8 * MM, labelZ];
}

export function moduleBodyZ(): number {
  return BOARD.railZ + 0.03 - DIN_Z.rear;
}
