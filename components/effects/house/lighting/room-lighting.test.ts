import { describe, expect, it } from 'vitest';
import {
  DUSK_ALONE,
  DUSK_BESIDE_LAMPS,
  resolveRoomLighting,
  roomExposure,
  roomLightWeights,
} from './room-lighting';

const supplied = {
  exploring: true,
  timeOfDay: 'dusk' as const,
  mainOn: true,
  kitchenCircuit: true,
  loungeCircuit: true,
  kitchenSwitch: true,
  loungeDimmer: 0.7,
};

describe('walkthrough lighting', () => {
  it('uses the switchboard locator if the main or both lighting breakers are off', () => {
    for (const state of [
      { ...supplied, mainOn: false },
      { ...supplied, kitchenCircuit: false, loungeCircuit: false },
    ]) {
      expect(resolveRoomLighting(state)).toEqual({
        mode: 'board',
        daylight: false,
        kitchenOn: false,
        loungeLevel: 0,
        guideKitchen: false,
        guideLounge: false,
      });
    }
  });

  it('guides to the switches that can bring the lights back without altering their positions', () => {
    const dark = { ...supplied, kitchenSwitch: false, loungeDimmer: 0 };
    expect(resolveRoomLighting(dark)).toMatchObject({
      mode: 'switches',
      daylight: false,
      guideKitchen: true,
      guideLounge: true,
    });
    expect(resolveRoomLighting({ ...dark, kitchenCircuit: false })).toMatchObject({
      mode: 'switches',
      guideKitchen: false,
      guideLounge: true,
    });
    expect(resolveRoomLighting({ ...dark, kitchenSwitch: true })).toMatchObject({
      mode: 'lit',
      kitchenOn: true,
    });
  });

  it('does not request the daylight bake while the house is hidden', () => {
    expect(
      resolveRoomLighting({ ...supplied, exploring: false, timeOfDay: 'daylight' })
    ).toMatchObject({
      mode: 'preview',
      daylight: false,
    });
  });

  it('keeps daylight when the lights or the whole supply are switched off', () => {
    const day = { ...supplied, timeOfDay: 'daylight' as const };
    for (const state of [
      { ...day, mainOn: false },
      { ...day, kitchenSwitch: false, loungeDimmer: 0 },
    ]) {
      expect(resolveRoomLighting(state)).toMatchObject({
        mode: 'lit',
        daylight: true,
        kitchenOn: false,
        loungeLevel: 0,
        guideKitchen: false,
        guideLounge: false,
      });
    }
    expect(resolveRoomLighting({ ...day, kitchenCircuit: false })).toMatchObject({
      mode: 'lit',
      daylight: true,
      kitchenOn: false,
      loungeLevel: 0.7,
      guideKitchen: false,
      guideLounge: false,
    });
  });
});

describe('baked light layers', () => {
  const lit = { daylight: false, kitchenOn: true, loungeLevel: 0.7 };
  const balancedLamp = [0.883, 1.037, 1.284];

  it('balances the fitted lamps together while leaving the dusk window independent', () => {
    expect(roomLightWeights(lit)).toEqual({
      dusk: DUSK_BESIDE_LAMPS,
      kitchen: balancedLamp,
      lounge: balancedLamp,
    });
    expect(roomLightWeights({ ...lit, loungeLevel: 0.35 }).lounge).toEqual(
      balancedLamp.map((value) => value / 2)
    );
  });

  it('removes a circuit completely and opens the exposure as the room darkens', () => {
    const kitchenOff = { ...lit, kitchenOn: false };
    expect(roomLightWeights(kitchenOff).kitchen).toEqual([0, 0, 0]);
    expect(roomLightWeights(kitchenOff).lounge).toEqual(balancedLamp);
    const dark = { daylight: false, kitchenOn: false, loungeLevel: 0 };
    const exposures = [lit, kitchenOff, dark].map(roomExposure);
    expect(roomLightWeights(dark).dusk).toEqual(DUSK_ALONE);
    expect(exposures).toEqual([...exposures].sort((a, b) => a - b));
    expect(exposures[2]! / exposures[0]!).toBeGreaterThan(3);
  });

  it('keeps screens at one brightness when the hour changes', () => {
    expect(roomExposure({ ...lit, daylight: true })).toBeCloseTo(roomExposure(lit));
    expect(roomLightWeights({ ...lit, daylight: true })).not.toHaveProperty('dusk');
  });
});
