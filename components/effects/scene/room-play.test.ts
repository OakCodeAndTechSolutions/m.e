import { describe, expect, it } from 'vitest';
import { INITIAL_ROOM_PLAY, nextDimmer, roomPlayReducer } from './room-play';

const live = { powerLive: true, hobLive: true, loungePowerLive: true };

it('switches each appliance outlet independently and stops the dishwasher on loss of socket power', () => {
  const running = {
    ...INITIAL_ROOM_PLAY,
    toasterPop: true,
    dishwasherRunning: true,
    fridgeOpen: true,
  };
  const fridgeOff = roomPlayReducer(running, { type: 'interact', id: 'fridgeGpo', live });
  expect(fridgeOff).toMatchObject({
    fridgeSocketOn: false,
    dishwasherRunning: true,
    toasterPop: true,
    fridgeOpen: true,
  });
  const washerOff = roomPlayReducer(fridgeOff, { type: 'interact', id: 'dwGpo', live });
  expect(washerOff).toMatchObject({
    dishwasherRunning: false,
    dishwasherSocketOn: false,
    kitchenSocketOn: true,
    toasterPop: true,
  });
  expect(roomPlayReducer(washerOff, { type: 'interact', id: 'dishwasher-start', live })).toBe(
    washerOff
  );
  const washerOn = roomPlayReducer(washerOff, { type: 'interact', id: 'dwGpo', live });
  expect(washerOn).toMatchObject({
    dishwasherSocketOn: true,
    dishwasherRunning: false,
    fridgeSocketOn: false,
  });
  expect(
    roomPlayReducer(washerOn, { type: 'interact', id: 'dishwasher-start', live }).dishwasherRunning
  ).toBe(true);
});

describe('INITIAL_ROOM_PLAY', () => {
  it('starts with the lights on', () => {
    expect(INITIAL_ROOM_PLAY.lightSwitchOn).toBe(true);
  });
});

describe('nextDimmer', () => {
  it('cycles 0 → 35 → 70 → 100 → off', () => {
    expect(nextDimmer(0)).toBe(0.35);
    expect(nextDimmer(0.35)).toBe(0.7);
    expect(nextDimmer(0.7)).toBe(1);
    expect(nextDimmer(1)).toBe(0);
  });
});

describe('roomPlayReducer', () => {
  it('shares one switch between the lighting tour and the wall control', () => {
    const dark = roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'interact', id: 'switch' });
    expect(dark).toEqual({ ...INITIAL_ROOM_PLAY, lightSwitchOn: false });
    expect(roomPlayReducer(dark, { type: 'interact', id: 'switch', live })).toEqual(
      INITIAL_ROOM_PLAY
    );
  });

  it('socket isolation stops the appliance without changing its circuit or restarting the load', () => {
    const running = { ...INITIAL_ROOM_PLAY, toasterPop: true, tvOn: true };
    const kitchenOff = roomPlayReducer(running, { type: 'interact', id: 'gpoDouble', live });
    expect(kitchenOff.toasterPop).toBe(false);
    expect(kitchenOff.tvOn).toBe(true);
    expect(roomPlayReducer(kitchenOff, { type: 'interact', id: 'toaster', live })).toBe(kitchenOff);
    const kitchenOn = roomPlayReducer(kitchenOff, { type: 'interact', id: 'gpoDouble', live });
    expect(kitchenOn.kitchenSocketOn).toBe(true);
    expect(kitchenOn.toasterPop).toBe(false);
    const loungeOff = roomPlayReducer(running, { type: 'interact', id: 'tvGpo', live });
    expect(loungeOff.tvOn).toBe(false);
    expect(loungeOff.toasterPop).toBe(true);
    expect(roomPlayReducer(loungeOff, { type: 'interact', id: 'tv', live })).toBe(loungeOff);
  });

  it('mechanical socket switches can be operated without supply', () => {
    const dead = { powerLive: false, hobLive: false, loungePowerLive: false };
    expect(
      roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'interact', id: 'gpoDouble', live: dead })
        .kitchenSocketOn
    ).toBe(false);
    expect(
      roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'interact', id: 'tvGpo', live: dead })
        .loungeSocketOn
    ).toBe(false);
  });
  it('toggles the fridge and cupboard independently', () => {
    const fridge = roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'interact', id: 'fridge', live });
    expect(fridge.fridgeOpen).toBe(true);
    const cupboard = roomPlayReducer(fridge, { type: 'interact', id: 'cabL-base', live });
    expect(cupboard.fridgeOpen).toBe(true);
    const right = roomPlayReducer(cupboard, { type: 'interact', id: 'fridge-right', live });
    const leftShut = roomPlayReducer(right, { type: 'interact', id: 'fridge', live });
    const freezer = roomPlayReducer(leftShut, { type: 'interact', id: 'freezer-upper', live });
    expect(freezer.fridgeOpen).toBe(false);
    expect(freezer.openById['fridge-right']).toBe(true);
    expect(freezer.openById['freezer-upper']).toBe(true);
    expect(freezer.openById['freezer-lower']).toBeUndefined();
    expect(cupboard.openById['cabL-base']).toBe(true);
  });

  it('ignores toaster and TV when their circuits are dead', () => {
    const dead = { powerLive: false, hobLive: false, loungePowerLive: false };
    expect(
      roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'interact', id: 'toaster', live: dead })
    ).toBe(INITIAL_ROOM_PLAY);
    expect(roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'interact', id: 'tv', live: dead })).toBe(
      INITIAL_ROOM_PLAY
    );
    expect(
      roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'interact', id: 'cooktop', live: dead })
    ).toBe(INITIAL_ROOM_PLAY);
  });

  it('opens the selected cupboard leaf or drawer without moving its neighbours', () => {
    const left = roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'interact', id: 'cabR-base', live });
    const top = roomPlayReducer(left, { type: 'interact', id: 'drawer-top', live });
    const overhead = roomPlayReducer(top, { type: 'interact', id: 'fridge-overhead-right', live });
    expect(overhead.openById).toEqual({
      'cabR-base': true,
      'drawer-top': true,
      'fridge-overhead-right': true,
    });
    const shut = roomPlayReducer(overhead, { type: 'interact', id: 'drawer-top', live });
    expect(shut.openById).toEqual({
      'cabR-base': true,
      'drawer-top': false,
      'fridge-overhead-right': true,
    });
  });

  it('pops the toaster when kitchen power is live', () => {
    const next = roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'interact', id: 'toaster', live });
    expect(next.toasterPop).toBe(true);
  });

  it('clears loads when circuits cut', () => {
    const on = {
      ...INITIAL_ROOM_PLAY,
      toasterPop: true,
      boiling: true,
      tvOn: true,
    };
    expect(roomPlayReducer(on, { type: 'power-cut' }).toasterPop).toBe(false);
    expect(roomPlayReducer(on, { type: 'hob-cut' }).boiling).toBe(false);
    expect(roomPlayReducer(on, { type: 'lounge-power-cut' }).tvOn).toBe(false);
  });

  it('runs the dishwasher only with the door closed and kitchen circuit energised', () => {
    const start = { type: 'interact', id: 'dishwasher-start', live } as const;
    const running = roomPlayReducer(INITIAL_ROOM_PLAY, start);
    expect(running.dishwasherRunning).toBe(true);
    const opened = roomPlayReducer(running, { type: 'interact', id: 'dishwasher', live });
    expect(opened.dishwasherRunning).toBe(false);
    expect(roomPlayReducer(opened, start)).toBe(opened);
    expect(roomPlayReducer(running, { type: 'power-cut' }).dishwasherRunning).toBe(false);
    expect(
      roomPlayReducer(INITIAL_ROOM_PLAY, { ...start, live: { ...live, powerLive: false } })
    ).toBe(INITIAL_ROOM_PLAY);
  });

  it('returns the same state when a cut action is a no-op', () => {
    expect(roomPlayReducer(INITIAL_ROOM_PLAY, { type: 'power-cut' })).toBe(INITIAL_ROOM_PLAY);
  });
});
