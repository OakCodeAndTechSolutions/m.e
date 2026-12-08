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
  sofa: house('sofa', 14),
  'coffee-table': house('coffee-table', 6),
  'media-console': reference('media-console', 6),
  pendant: house('pendant', 3),
  'potted-plant': reference('potted-plant'),
  'board-door': house('board-door', 3),
  'board-chassis': house('board-chassis', 3),
  'rcbo-body': house('rcbo-body', 4),
  'isolator-body': house('isolator-body', 4),
  'rcbo-toggle': house('rcbo-toggle', 3),
  'isolator-toggle': house('isolator-toggle', 3),
  'rcbo-test': house('rcbo-test', 3),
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
];

// At the board the visitor can reach the door, switch and dimmer before turning
// to face the furniture. Keep the breaker bodies ready for an immediate tap.
export const boardEntryModelPaths: readonly string[] = [
  HOUSE_GLB['board-door'],
  HOUSE_GLB['rcbo-body'],
  HOUSE_GLB['isolator-body'],
  HOUSE_GLB['rcbo-toggle'],
  HOUSE_GLB['isolator-toggle'],
  HOUSE_GLB['rcbo-test'],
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
  marble: {
    diff: '/models/learning-room/optimized/polyhaven/textures/marble/marble_01_diff_1k.jpg',
    nor: '/models/learning-room/optimized/polyhaven/textures/marble/marble_01_nor_gl_1k.jpg',
    arm: '/models/learning-room/optimized/polyhaven/textures/marble/marble_01_arm_1k.jpg',
  },
  /** The island, perimeter slab and upstand are cut from the same honed stone. */
  marbleSlab: {
    diff: '/models/learning-room/optimized/ambientcg/marble-019/color.jpg',
    nor: '/models/learning-room/optimized/ambientcg/marble-019/normal.jpg',
    rough: '/models/learning-room/optimized/ambientcg/marble-019/roughness.jpg',
  },
  laminate: {
    diff: '/models/learning-room/optimized/polyhaven/textures/laminate/laminate_floor_02_diff_1k.jpg',
    nor: '/models/learning-room/optimized/polyhaven/textures/laminate/laminate_floor_02_nor_gl_1k.jpg',
    arm: '/models/learning-room/optimized/polyhaven/textures/laminate/laminate_floor_02_arm_1k.jpg',
  },
  oakVeneer: {
    diff: '/models/learning-room/optimized/polyhaven/textures/oak-veneer/oak_veneer_01_diff_1k.jpg',
    nor: '/models/learning-room/optimized/polyhaven/textures/oak-veneer/oak_veneer_01_nor_gl_1k.jpg',
    arm: '/models/learning-room/optimized/polyhaven/textures/oak-veneer/oak_veneer_01_arm_1k.jpg',
  },
  /** Poly Haven CC0 — charcoal rib knit for the lounge rug. */
  knittedFleece: {
    diff: '/models/learning-room/optimized/polyhaven/textures/knitted-fleece/knitted_fleece_diff_1k.jpg',
    nor: '/models/learning-room/optimized/polyhaven/textures/knitted-fleece/knitted_fleece_nor_gl_1k.jpg',
    rough:
      '/models/learning-room/optimized/polyhaven/textures/knitted-fleece/knitted_fleece_rough_1k.jpg',
  },
  pine: {
    diff: '/models/learning-room/optimized/polyhaven/textures/pine/coated_pine_diff_1k.jpg',
    nor: '/models/learning-room/optimized/polyhaven/textures/pine/coated_pine_nor_gl_1k.jpg',
    arm: '/models/learning-room/optimized/polyhaven/textures/pine/coated_pine_arm_1k.jpg',
  },
  /**
   * Fresh MGP10 radiata for the open frame: Poly Haven Plywood face veneer, its diffuse
   * re-toned pale and yellow (scripts/optimize-room-assets.mjs), normal and ARM as-is.
   */
  mgpPine: {
    diff: '/models/learning-room/optimized/polyhaven/textures/plywood/mgp-pine_diff_1k.jpg',
    nor: '/models/learning-room/optimized/polyhaven/textures/plywood/plywood_nor_gl_1k.jpg',
    arm: '/models/learning-room/optimized/polyhaven/textures/plywood/plywood_arm_1k.jpg',
  },
  /** ambientCG Wood048 — pale construction pine, not furniture stain. */
  treatedPine: {
    diff: '/models/learning-room/optimized/ambientcg/wood-048/color.jpg',
    nor: '/models/learning-room/optimized/ambientcg/wood-048/normal.jpg',
    rough: '/models/learning-room/optimized/ambientcg/wood-048/roughness.jpg',
  },
  /** ambientCG Foil001 — silver sisalation behind the open frame. */
  foilSarking: {
    diff: '/models/learning-room/optimized/ambientcg/foil-001/color.jpg',
    nor: '/models/learning-room/optimized/ambientcg/foil-001/normal.jpg',
    rough: '/models/learning-room/optimized/ambientcg/foil-001/roughness.jpg',
    metal: '/models/learning-room/optimized/ambientcg/foil-001/metalness.jpg',
  },
} as const;
