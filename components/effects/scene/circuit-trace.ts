import { ROOM_LOADS, CIRCUITS, ROOM_CIRCUIT_IDS, circuitNumber } from '../switchboard/circuit-data';

// The lounge can be visited while the separate kitchen model group is still streaming.
export const kitchenDestinations = new Set<string>([
  ROOM_LOADS.lighting,
  ROOM_LOADS.induction,
  ROOM_LOADS.oven,
  ROOM_LOADS.fridge,
  ROOM_LOADS.power,
  'fridge-plug',
  'dishwasher-plug',
]);

const destinations: Record<string, string> = {
  [ROOM_LOADS.induction]: 'Up into the ceiling, then to the kitchen isolator and cooktop.',
  [ROOM_LOADS.oven]: 'Up into the ceiling, then down behind the built-in oven.',
  [ROOM_LOADS.power]:
    'The dishwasher lead enters the cupboard on its right. Its plug shares the kitchen outlet circuit with the benchtop sockets.',
  [ROOM_LOADS.loungePower]: 'Up into the ceiling, then down to the outlet beside the TV.',
  [ROOM_LOADS.lighting]:
    'Across the studs to the kitchen switch, then to the downlights, pendants and task lights.',
  [ROOM_LOADS.loungeLight]: 'Across the studs to the lounge controls, downlights and wall lights.',
  [ROOM_LOADS.fridge]:
    'The lead from the back of the fridge rises to the socket in the overhead cupboard. The fixed cable returns to the fridge breaker.',
};

export const CIRCUIT_TRACES = [
  ...CIRCUITS.filter((c) => ROOM_CIRCUIT_IDS.has(c.id)).map((c) => ({
    id: c.id,
    name: `${circuitNumber(c)} · ${c.label}`,
    route: destinations[c.id]!,
  })),
  {
    id: 'submain',
    name: 'Incoming submain',
    route: 'Supply from the upstream switchboard enters the top of this enclosure.',
  },
];

/** The board, an optional appliance plug, then the fitting itself. */
export function traceNavigation(circuit: string, current?: string) {
  const appliance =
    circuit === ROOM_LOADS.fridge ? 'fridge' : circuit === ROOM_LOADS.power ? 'dishwasher' : null;
  if (!circuit || circuit === 'submain') return { appliance, next: null };
  const plug = appliance && `${appliance}-plug`;
  if (current === 'submain' && plug) {
    return { appliance, next: { id: plug, label: `View ${appliance} plug` } };
  }
  if (current === 'submain' || current === plug) {
    const destination =
      circuit === ROOM_LOADS.lighting ? 'kitchen lights' : (appliance ?? 'circuit end');
    return { appliance, next: { id: circuit, label: `View ${destination}` } };
  }
  return {
    appliance,
    next: { id: 'submain', label: current === circuit ? 'Back to board' : 'View switchboard' },
  };
}
