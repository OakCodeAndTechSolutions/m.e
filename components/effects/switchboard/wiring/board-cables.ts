import { BOARD, type Vec3 } from '../circuit-data';
import profile from '../circuit-profile.json';
import { MM } from '../din';

export type CableKind = keyof typeof profile.cables;

/** The shared board profile is in millimetres. The house uses metres. */
export const CABLE_SIZE = Object.fromEntries(
  Object.entries(profile.cables).map(([kind, { width, thickness }]) => [
    kind,
    { w: width / 1000, t: thickness / 1000 },
  ])
) as Record<CableKind, { w: number; t: number }>;

export const CABLE_COLOR: Record<CableKind, string> = {
  light: '#f1f0eb',
  power: '#cfd0cc',
  cooking: '#cfd0cc',
  submain: '#c4c5c1',
};

function isCableKind(kind: string | undefined): kind is CableKind {
  return !!kind && Object.hasOwn(profile.cables, kind);
}

// Read the poles from the face of the board. The wall looks back at them.
const entries = [
  { id: 'submain', circuitId: 'submain', kind: 'submain' as const },
  ...profile.poles.flatMap(({ id, lane, kind }) => {
    if (!lane) return [];
    if (!isCableKind(kind)) throw new Error('Missing cable type for ' + id);
    return [{ id: lane, circuitId: id, kind }];
  }),
];

const centre = (entries.length - 1) / 2;
export const BOARD_CABLE_ENTRIES = entries
  .map((entry, index) => ({
    ...entry,
    point: [
      (index - centre) * profile.entryPitch * MM,
      BOARD.height / 2,
      profile.entryDepth * MM - BOARD.depth / 2,
    ] as Vec3,
  }))
  .reverse();

export function boardCableEntry(circuitId: string): Vec3 {
  const entry = BOARD_CABLE_ENTRIES.find((c) => c.circuitId === circuitId);
  if (!entry) throw new Error(`No board cable entry for ${circuitId}`);
  return entry.point;
}
