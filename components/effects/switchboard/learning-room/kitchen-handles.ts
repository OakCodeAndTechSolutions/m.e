export type CupboardId =
  | 'sink-base'
  | 'cabL-base'
  | 'cabR-base'
  | 'sink-upper'
  | 'cabA-upper'
  | 'cabL-upper'
  | 'dw-upper'
  | 'cabR-upper';

export const CUTLERY_DRAWER_IDS = [
  'cabA-base',
  'drawer-second',
  'drawer-third',
  'drawer-top',
] as const;

export type KitchenHandleId =
  | `${CupboardId}-right`
  | (typeof CUTLERY_DRAWER_IDS)[number]
  | 'oven-drawer'
  | 'fridge-overhead-left'
  | 'fridge-overhead-right';

/** Closed handle centres relative to the Blender hinge/slide roots, in metres. */
export const FRIDGE_HANDLE = {
  fridge: { position: [0.164, 0.014, 0.059], size: [0.332, 0.045, 0.065] },
  'fridge-right': { position: [-0.26, 0.014, 0.059], size: [0.523, 0.045, 0.065] },
  'freezer-upper': { position: [0, 0.0915, 0.055], size: [0.843, 0.041, 0.067] },
  'freezer-lower': { position: [0, 0.242, 0.055], size: [0.843, 0.041, 0.067] },
} satisfies Record<string, { position: [number, number, number]; size: [number, number, number] }>;
