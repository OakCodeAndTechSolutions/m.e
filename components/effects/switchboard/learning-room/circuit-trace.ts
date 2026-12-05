import { CIRCUITS, ROOM_CIRCUIT_IDS, circuitDisplayName, circuitNumber } from '../circuit-data';
import { ROOM_LOADS } from './room-layout';

const destinations: Record<string, string> = {
  [ROOM_LOADS.induction]: 'Up into the ceiling, then to the kitchen isolator and cooktop.',
  [ROOM_LOADS.oven]: 'Up into the ceiling, then down behind the built-in oven.',
  [ROOM_LOADS.power]:
    'The dishwasher lead enters the cupboard on its right. Its plug shares the kitchen outlet circuit with the benchtop sockets.',
  [ROOM_LOADS.loungePower]: 'Up into the ceiling, then down to the outlet beside the TV.',
  [ROOM_LOADS.lighting]:
    'Across the studs to the kitchen switch, then to the downlights, pendants and task lights.',
  [ROOM_LOADS.loungeLight]: 'Across the studs to the lounge controls, downlights and wall lights.',
  [ROOM_LOADS.fridge]: 'The lead from the back of the fridge rises to the socket in the overhead cupboard. The fixed cable returns to the fridge breaker.',
};

export const CIRCUIT_TRACES = [
  ...CIRCUITS.filter((c) => ROOM_CIRCUIT_IDS.has(c.id)).map((c) => ({
    id: c.id,
    name: `${circuitNumber(c)} · ${circuitDisplayName(c.label).toLowerCase()}`,
    route: destinations[c.id]!,
  })),
  {
    id: 'submain',
    name: 'Incoming submain',
    route: 'Supply from the upstream switchboard enters the top of this enclosure.',
  },
];
