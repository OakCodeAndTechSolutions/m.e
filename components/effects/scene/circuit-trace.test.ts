import { ROOM_LOADS } from '../switchboard/circuit-data';
import { expect, it } from 'vitest';
import { traceNavigation } from './circuit-trace';

it('takes a lighting trace directly from the board to the lights and back', () => {
  const id = ROOM_LOADS.lighting;
  expect(traceNavigation(id).next?.id).toBe('submain');
  expect(traceNavigation(id, 'submain').next?.id).toBe(id);
  expect(traceNavigation(id, id).next?.id).toBe('submain');
  expect(traceNavigation('').next).toBeNull();
  expect(traceNavigation('submain').next).toBeNull();
});

it('visits the correct plug before the appliance', () => {
  for (const [id, plug] of [
    [ROOM_LOADS.fridge, 'fridge-plug'],
    [ROOM_LOADS.power, 'dishwasher-plug'],
  ] as const) {
    expect(traceNavigation(id, 'submain').next?.id).toBe(plug);
    expect(traceNavigation(id, plug).next?.id).toBe(id);
    expect(traceNavigation(id, id).next?.id).toBe('submain');
  }
});
