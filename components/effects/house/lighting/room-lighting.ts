export type RoomLightMode = 'preview' | 'lit' | 'board' | 'switches';
export type RoomTimeOfDay = 'daylight' | 'dusk';

export function resolveRoomLighting({
  exploring,
  timeOfDay,
  mainOn,
  kitchenCircuit,
  loungeCircuit,
  kitchenSwitch,
  loungeDimmer,
}: {
  exploring: boolean;
  timeOfDay: RoomTimeOfDay;
  mainOn: boolean;
  kitchenCircuit: boolean;
  loungeCircuit: boolean;
  kitchenSwitch: boolean;
  loungeDimmer: number;
}) {
  const kitchenAvailable = mainOn && kitchenCircuit;
  const loungeAvailable = mainOn && loungeCircuit;
  const kitchenOn = kitchenAvailable && kitchenSwitch;
  const loungeLevel = loungeAvailable ? loungeDimmer : 0;
  const daylight = exploring && timeOfDay === 'daylight';
  const mode: RoomLightMode = !exploring
    ? 'preview'
    : daylight || kitchenOn || loungeLevel > 0
      ? 'lit'
      : kitchenAvailable || loungeAvailable
        ? 'switches'
        : 'board';

  return {
    mode,
    daylight,
    kitchenOn,
    loungeLevel,
    guideKitchen: mode === 'switches' && kitchenAvailable,
    guideLounge: mode === 'switches' && loungeAvailable,
  };
}

export type Switched = { daylight: boolean; kitchenOn: boolean; loungeLevel: number };
type Rgb = readonly [number, number, number];

/** The lounge fittings were measured at their usual dimmer position. */
const LOUNGE_FULL = 0.7;

/** The film's own exposure over its lit chapters (EVENING in scripts/house-film/film.py). */
const EVENING_EXPOSURE = 2 ** 0.34;
/**
 * Daylight is several stops brighter than the house lights. Stopping its sources down here,
 * rather than at the camera, leaves screens and indicator lamps readable at either hour.
 */
export const DAYLIGHT_LEVEL = 2 ** -1.45 / EVENING_EXPOSURE;

// The lamp layers and the reflection panorama were captured at 3700 K. Applying Blender's
// 3250 K white balance to the downlight spectrum gives these relative linear RGB gains.
// Leave the window on its own balance so its blue dusk doesn't turn into saturated cyan.
const EVENING_LAMP: Rgb = [0.883, 1.037, 1.284];

/**
 * Strength and camera balance of each baked layer (see room-gi.ts). By day the camera
 * is balanced for the window, so the same lamps look warmer and weaker.
 */
export function roomLightWeights({ daylight, kitchenOn, loungeLevel }: Switched): {
  daylight?: Rgb;
  dusk?: Rgb;
  kitchen: Rgb;
  lounge: Rgb;
} {
  // Beside the lamps the window is deep blue. Once they are off it becomes the only light, and
  // the eye settles towards seeing it as neutral.
  const adapted = 1 - litness({ kitchenOn, loungeLevel });
  const tint = daylight ? [0.64, 0.47, 0.27].map((c) => c * DAYLIGHT_LEVEL) : EVENING_LAMP;
  const lamp = (level: number): Rgb => [level * tint[0]!, level * tint[1]!, level * tint[2]!];
  return {
    ...(daylight
      ? { daylight: [DAYLIGHT_LEVEL, DAYLIGHT_LEVEL, DAYLIGHT_LEVEL] as const }
      : { dusk: mixRgb(DUSK_BESIDE_LAMPS, DUSK_ALONE, adapted) }),
    kitchen: lamp(kitchenOn ? 1 : 0),
    lounge: lamp(loungeLevel / LOUNGE_FULL),
  };
}

export const DUSK_BESIDE_LAMPS: Rgb = [0.16, 1.03, 2.05];
export const DUSK_ALONE: Rgb = [2.7, 0.92, 0.95];

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** How far the fitted lamps set the exposure: 0 with every light off, 1 for the film's evening. */
function litness({ kitchenOn, loungeLevel }: Omit<Switched, 'daylight'>) {
  return Math.min(1, (kitchenOn ? 0.7 : 0) + (0.3 * loungeLevel) / LOUNGE_FULL) ** 0.35;
}

/** Linear brightness of the garden photograph, in the strength and balance that lit the bake. */
export function gardenLight({ daylight, kitchenOn, loungeLevel }: Switched): Rgb {
  if (daylight) return [8.8 * DAYLIGHT_LEVEL, 8.6 * DAYLIGHT_LEVEL, 10.4 * DAYLIGHT_LEVEL];
  const adapted = 1 - litness({ kitchenOn, loungeLevel });
  const balance = mixRgb(DUSK_BESIDE_LAMPS, DUSK_ALONE, adapted);
  // Hold the view through the glass back as the camera opens up for the dark room.
  const held = 2 ** (-3.9 * adapted);
  return [0.088 * balance[0] * held, 0.181 * balance[1] * held, 0.42 * balance[2] * held];
}

/** Camera exposure. It opens up as the fittings go out, to the blue light from the window. */
export function roomExposure({ daylight, kitchenOn, loungeLevel }: Switched) {
  if (daylight) return EVENING_EXPOSURE;
  return EVENING_EXPOSURE * 2 ** (5.4 * (1 - litness({ kitchenOn, loungeLevel })));
}
