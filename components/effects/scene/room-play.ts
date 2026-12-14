import type { RoomInteractId } from '../house/room-layout';

export type RoomPlayState = {
  lightSwitchOn: boolean;
  fridgeOpen: boolean;
  toasterPop: boolean;
  dishwasherRunning: boolean;
  isolatorOn: boolean;
  sinkOn: boolean;
  boiling: boolean;
  openById: Partial<Record<RoomInteractId, boolean>>;
  loungeDimmer: number;
  tvOn: boolean;
  kitchenSocketOn: boolean;
  fridgeSocketOn: boolean;
  dishwasherSocketOn: boolean;
  loungeSocketOn: boolean;
};

export const INITIAL_ROOM_PLAY: RoomPlayState = {
  lightSwitchOn: true,
  fridgeOpen: false,
  toasterPop: false,
  dishwasherRunning: false,
  isolatorOn: true,
  sinkOn: false,
  boiling: false,
  openById: {},
  /** The visitor arrives from the film with the house lit. */
  loungeDimmer: 0.7,
  tvOn: true,
  kitchenSocketOn: true,
  fridgeSocketOn: true,
  dishwasherSocketOn: true,
  loungeSocketOn: true,
};

export type RoomLive = {
  powerLive: boolean;
  hobLive: boolean;
  loungePowerLive: boolean;
};

export type RoomPlayAction =
  | { type: 'interact'; id: RoomInteractId; live: RoomLive }
  | { type: 'interact'; id: 'switch' }
  | { type: 'power-cut' }
  | { type: 'hob-cut' }
  | { type: 'lounge-power-cut' };

export function nextDimmer(v: number): number {
  if (v < 0.12) return 0.35;
  if (v < 0.52) return 0.7;
  if (v < 0.88) return 1;
  return 0;
}

export function roomPlayReducer(state: RoomPlayState, action: RoomPlayAction): RoomPlayState {
  switch (action.type) {
    case 'power-cut':
      return state.toasterPop || state.dishwasherRunning
        ? { ...state, toasterPop: false, dishwasherRunning: false }
        : state;
    case 'hob-cut':
      return state.boiling ? { ...state, boiling: false } : state;
    case 'lounge-power-cut':
      return state.tvOn ? { ...state, tvOn: false } : state;
    case 'interact':
      if (action.id === 'switch') return { ...state, lightSwitchOn: !state.lightSwitchOn };
      return applyInteract(state, action.id, action.live);
    default:
      return state;
  }
}

function applyInteract(state: RoomPlayState, id: RoomInteractId, live: RoomLive): RoomPlayState {
  if (id === 'fridgeGpo') return { ...state, fridgeSocketOn: !state.fridgeSocketOn };
  if (id === 'dwGpo')
    return { ...state, dishwasherSocketOn: !state.dishwasherSocketOn, dishwasherRunning: false };
  if (id === 'gpoDouble')
    return { ...state, kitchenSocketOn: !state.kitchenSocketOn, toasterPop: false };
  if (id === 'tvGpo') return { ...state, loungeSocketOn: !state.loungeSocketOn, tvOn: false };
  if (id === 'toaster') {
    if (!live.powerLive || !state.kitchenSocketOn) return state;
    return { ...state, toasterPop: !state.toasterPop };
  }
  if (id === 'fridge') return { ...state, fridgeOpen: !state.fridgeOpen };
  if (id === 'dishwasher-start') {
    if (!live.powerLive || !state.dishwasherSocketOn || state.openById.dishwasher) return state;
    return { ...state, dishwasherRunning: !state.dishwasherRunning };
  }
  if (id === 'dishwasher') {
    return {
      ...state,
      dishwasherRunning: false,
      openById: { ...state.openById, dishwasher: !state.openById.dishwasher },
    };
  }
  if (id === 'cookIsolator') return { ...state, isolatorOn: !state.isolatorOn };
  if (id === 'cooktop') {
    if (!live.hobLive) return state;
    return { ...state, boiling: !state.boiling };
  }
  if (id === 'sink') return { ...state, sinkOn: !state.sinkOn };
  if (id === 'loungeDimmerA' || id === 'loungeDimmerB') {
    return { ...state, loungeDimmer: nextDimmer(state.loungeDimmer) };
  }
  if (id === 'tv') {
    if (!live.loungePowerLive || !state.loungeSocketOn) return state;
    return { ...state, tvOn: !state.tvOn };
  }
  return { ...state, openById: { ...state.openById, [id]: !state.openById[id] } };
}
