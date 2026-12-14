import type { RoomInteractId } from '../room-layout';
import { nextDimmer, type RoomPlayState } from '../../scene/room-play';

type RoomPromptLive = {
  powerLive: boolean;
  hobLive: boolean;
  loungePowerLive: boolean;
  loungeLightLive: boolean;
  kitchenLightLive: boolean;
};

type FixturePrompt = {
  text: string;
  actionable: boolean;
};

const labels: Partial<Record<RoomInteractId, [string, string]>> = {
  switch: ['Lights on', 'Lights off'],
  sink: ['Run the tap', 'Stop tap'],
  toaster: ['Toast', 'Pop toaster'],
  cooktop: ['Boil the pot', 'Take pot off'],
  oven: ['Open oven', 'Close oven'],
  dishwasher: ['Open dishwasher', 'Close dishwasher'],
  'dishwasher-start': ['Start dishwasher', 'Stop dishwasher'],
  fridge: ['Open fridge', 'Close fridge'],
  'fridge-right': ['Open right fridge door', 'Close right fridge door'],
  'freezer-upper': ['Pull out upper freezer drawer', 'Close upper freezer drawer'],
  'freezer-lower': ['Pull out lower freezer drawer', 'Close lower freezer drawer'],
  'sink-base': ['Open cupboard', 'Close cupboard'],
  'cabA-base': ['Open bottom drawer', 'Close bottom drawer'],
  'oven-drawer': ['Open oven storage drawer', 'Close oven storage drawer'],
  'fridge-overhead-left': ['Open overhead cupboard', 'Close overhead cupboard'],
  'fridge-overhead-right': ['Open right overhead cupboard', 'Close right overhead cupboard'],
  'media-drawer-left': ['Open left media drawer', 'Close left media drawer'],
  'media-drawer-right': ['Open right media drawer', 'Close right media drawer'],
  'cabL-base': ['Open cupboard', 'Close cupboard'],
  'cabR-base': ['Open cupboard', 'Close cupboard'],
  'sink-upper': ['Open overhead', 'Close overhead'],
  'cabA-upper': ['Open overhead', 'Close overhead'],
  'cabL-upper': ['Open overhead', 'Close overhead'],
  'dw-upper': ['Open overhead', 'Close overhead'],
  'cabR-upper': ['Open overhead', 'Close overhead'],
  tv: ['TV on', 'TV off'],
};

const action = (text: string): FixturePrompt => ({ text, actionable: true });
const unavailable = (text: string): FixturePrompt => ({ text, actionable: false });

export function roomActionPrompt(
  id: RoomInteractId,
  play: RoomPlayState,
  live: RoomPromptLive
): FixturePrompt {
  const [on, off] =
    labels[id] ??
    (id.endsWith('-right')
      ? ['Open right cupboard', 'Close right cupboard']
      : ['Open drawer', 'Close drawer']);
  switch (id) {
    case 'switch':
      return action(
        (play.lightSwitchOn ? off : on) + (live.kitchenLightLive ? '' : ' · circuit off')
      );
    case 'toaster':
      return !play.kitchenSocketOn
        ? unavailable('Switch the kitchen power point on')
        : !live.powerLive
          ? unavailable('Kitchen power is off')
          : action(play.toasterPop ? off : on);
    case 'gpoDouble':
      return action(play.kitchenSocketOn ? 'Power point off' : 'Power point on');
    case 'cookIsolator':
      return action(play.isolatorOn ? 'Cooktop isolator off' : 'Cooktop isolator on');
    case 'cooktop':
      return !live.hobLive
        ? unavailable(play.isolatorOn ? 'Cooktop circuit is off' : 'Turn the cooktop isolator on')
        : action(play.boiling ? off : on);
    case 'sink':
      return action(play.sinkOn ? off : on);
    case 'fridge':
      return action(play.fridgeOpen ? off : on);
    case 'fridgeGpo':
      return action(play.fridgeSocketOn ? 'Switch fridge outlet off' : 'Switch fridge outlet on');
    case 'dwGpo':
      return action(
        play.dishwasherSocketOn ? 'Switch dishwasher outlet off' : 'Switch dishwasher outlet on'
      );
    case 'dishwasher-start':
      if (play.openById.dishwasher) return unavailable('Close the dishwasher door');
      if (!live.powerLive) return unavailable('Kitchen power is off');
      if (!play.dishwasherSocketOn) return unavailable('Switch the dishwasher outlet on');
      return action(play.dishwasherRunning ? off : on);
    case 'loungeDimmerA':
    case 'loungeDimmerB': {
      const next = nextDimmer(play.loungeDimmer);
      const label =
        next === 0
          ? 'Lounge lights off'
          : next === 0.35
            ? 'Lounge lights on'
            : 'Set lounge lights to ' + Math.round(next * 100) + '%';
      return action(label + (live.loungeLightLive ? '' : ' · circuit off'));
    }
    case 'tv':
      return !play.loungeSocketOn
        ? unavailable('Switch the lounge power point on')
        : !live.loungePowerLive
          ? unavailable('Lounge power is off')
          : action(play.tvOn ? off : on);
    case 'tvGpo':
      return action(play.loungeSocketOn ? 'Power point off' : 'Power point on');
    default:
      return action(play.openById[id] ? off : on);
  }
}
