/** Kitchen product models. Sources: public/models/learning-room/CREDITS.md */
export const ROOM_GLB = {
  fridge: '/models/learning-room/optimized/reference/fridge.glb?v=16',
  oven: '/models/learning-room/optimized/real/oven.glb?v=15',
  cooktop: '/models/learning-room/optimized/real/cooktop-lutz.glb?v=12',
  /** One wall canopy — never stack a second chimney mesh on top. */
  hood: '/models/learning-room/optimized/real/hood-wall.glb?v=3',
  toaster: '/models/learning-room/optimized/real/toaster.glb?v=8',
  switch: '/models/learning-room/optimized/switch.glb?v=13',
  isolator: '/models/learning-room/optimized/isolator.glb?v=13',
  dimmer: '/models/learning-room/optimized/dimmer.glb?v=2',
  television: '/models/learning-room/optimized/real/tv-samsung.glb?v=1',
} as const;

const house = (name: string, version = 1) =>
  '/models/learning-room/optimized/house/' + name + '.glb?v=' + version;
const reference = (name: string, version?: number) =>
  '/models/learning-room/optimized/reference/' + name + '.glb' + (version ? `?v=${version}` : '');

export const HOUSE_GLB = {
  'sink-mixer': house('sink-mixer', 5),
  dishwasher: house('dishwasher', 6),
  casserole: house('casserole', 2),
  'bread-slice': house('bread-slice'),
  'oven-roast': house('oven-roast', 2),
  'hardwood-floor': house('hardwood-floor', 6),
  'kitchen-island': house('kitchen-island', 9),
  'dining-table': house('dining-table', 7),
  'dining-chair': house('dining-chair', 7),
  tableware: house('tableware'),
  sofa: house('sofa', 14),
  'coffee-table': house('coffee-table', 6),
  'media-console': reference('media-console', 6),
  pendant: house('pendant', 3),
  'potted-plant': reference('potted-plant'),
  'board-shell': house('board-shell', 4),
  'board-door': house('board-door', 6),
  'board-cover': house('board-cover', 3),
  'board-devices': house('board-devices', 3),
  'board-chassis': house('board-chassis', 6),
  'portfolio-tablet': house('portfolio-tablet', 3),
  'portfolio-hardware': house('portfolio-hardware', 3),
  'publications-shelf': house('publications-shelf', 4),
  'window-curtain': house('window-curtain', 7),
  'room-mouldings': house('room-mouldings', 3),
  'window-joinery': house('window-joinery', 4),
} as const;

export const diningModelPaths: string[] = [
  HOUSE_GLB['potted-plant'],
  HOUSE_GLB['dining-table'],
  HOUSE_GLB['dining-chair'],
  HOUSE_GLB.tableware,
];

// At the board the visitor can reach the door, switch and dimmer before turning
// to face the furniture. Keep the breaker bodies ready for an immediate tap.
export const boardEntryModelPaths: readonly string[] = [
  HOUSE_GLB['board-shell'],
  HOUSE_GLB['board-door'],
  HOUSE_GLB['board-cover'],
  HOUSE_GLB['board-devices'],
  HOUSE_GLB['hardwood-floor'],
  ROOM_GLB.switch,
  ROOM_GLB.dimmer,
];

export function preloadRoomModelPaths(): string[] {
  return [...Object.values(ROOM_GLB), ...Object.values(HOUSE_GLB)].filter(
    (path) => path !== HOUSE_GLB['board-chassis'] && !diningModelPaths.includes(path)
  );
}

/** Poly Haven and ambientCG CC0 materials. */
export const POLYHAVEN = {
  whitePlaster: {
    diff: '/models/learning-room/optimized/reference/finishes/painted-plaster.jpg?v=2',
    nor: '/models/learning-room/optimized/reference/white-plaster/normal.jpg',
    arm: '/models/learning-room/optimized/reference/white-plaster/arm.jpg',
  },
  tiles: {
    diff: '/models/learning-room/optimized/reference/finishes/chalk-glaze.jpg',
    nor: '/models/learning-room/optimized/reference/finishes/celadon-tile-normal.jpg',
    rough: '/models/learning-room/optimized/reference/finishes/celadon-tile-rough.jpg',
  },
  /** The island, perimeter slab and upstand are cut from the same honed stone. */
  marbleSlab: {
    diff: '/models/learning-room/optimized/ambientcg/marble-019/color.jpg',
    nor: '/models/learning-room/optimized/ambientcg/marble-019/normal.jpg',
    rough: '/models/learning-room/optimized/ambientcg/marble-019/roughness.jpg',
  },
  oakVeneer: {
    diff: '/models/learning-room/optimized/polyhaven/textures/oak-veneer/oak_veneer_01_diff_1k.jpg',
    nor: '/models/learning-room/optimized/polyhaven/textures/oak-veneer/oak_veneer_01_nor_gl_1k.jpg',
    arm: '/models/learning-room/optimized/polyhaven/textures/oak-veneer/oak_veneer_01_arm_1k.jpg',
  },
} as const;
