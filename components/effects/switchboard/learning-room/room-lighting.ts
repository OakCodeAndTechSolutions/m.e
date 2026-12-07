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
  const mode: RoomLightMode = !exploring
    ? 'preview'
    : kitchenOn || loungeLevel > 0
      ? 'lit'
      : kitchenAvailable || loungeAvailable
        ? 'switches'
        : 'board';

  return {
    mode,
    daylight: mode === 'preview' || (mode === 'lit' && timeOfDay === 'daylight'),
    kitchenOn,
    loungeLevel,
    guideKitchen: mode === 'switches' && kitchenAvailable,
    guideLounge: mode === 'switches' && loungeAvailable,
  };
}
