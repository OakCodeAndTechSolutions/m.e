'use client';

import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { BoxGeometry, Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useSwitchboard } from '../SwitchboardContext';
import { BOARD_MOUNT, FIXTURES, ROOM } from './room-layout';
import { DAYLIGHT_LEVEL, type RoomLightMode } from './room-lighting';
import { MINIMUM_DPR } from './frame-budget';

const ROOM_CENTRE: [number, number, number] = [ROOM.width / 2, 0.6, ROOM.depth / 2];
/** A low afternoon sun that reaches the floor through the actual window opening. */
const SUN_DIRECTION = [0.89, 0.42, -0.28] as const;
/** Direct sun in the bake's units. Its bounce is already in the daylight layer. */
const SUN = 60 * DAYLIGHT_LEVEL;

type Point = [number, number, number];

const BOARD_TARGET: Point = [0, BOARD_MOUNT.y, BOARD_MOUNT.z];
const BOARD_GUIDE: Point = [1.14, 1.94, BOARD_MOUNT.z + 0.16];
const BOARD_SIDE_LIGHT: Point = [0.71, BOARD_MOUNT.y + 0.39, BOARD_MOUNT.z - 0.44];
const KITCHEN_TARGET: Point = [
  FIXTURES.lightSwitch.x,
  FIXTURES.lightSwitch.y,
  FIXTURES.lightSwitch.z,
];
const LOUNGE_TARGET: Point = [
  FIXTURES.loungeDimmerA.x,
  FIXTURES.loungeDimmerA.y,
  FIXTURES.loungeDimmerA.z,
];

function LocatorLight({
  from,
  at,
  intensity,
  angle = 0.28,
  boardOpen = false,
  daylight = false,
}: {
  from: Point;
  at: Point;
  intensity: number;
  angle?: number;
  boardOpen?: boolean;
  daylight?: boolean;
}) {
  const target = useMemo(() => new Object3D(), []);
  return (
    <>
      <primitive object={target} position={at} />
      <spotLight
        position={from}
        target={target}
        angle={angle}
        penumbra={0.98}
        decay={2}
        distance={2.5}
        intensity={intensity}
        color={daylight ? '#f1f5ff' : '#ffdcc4'}
        castShadow={boardOpen}
        shadow-mapSize={[512, 512]}
        shadow-camera-near={0.12}
        shadow-camera-far={2.5}
        shadow-bias={-0.00012}
        shadow-normalBias={0.0002}
      />
    </>
  );
}

/** Structure outside the linings: [x, y, z] minimum then maximum. The window stays open. */
const SHELL: readonly [Point, Point][] = [
  [
    [-0.2, 2.705, -0.2],
    [8.6, 2.95, 7.2],
  ],
  [
    [-0.2, -0.1, -0.25],
    [8.6, 2.95, -0.015],
  ],
  [
    [-0.2, -0.1, 7.015],
    [8.6, 2.95, 7.25],
  ],
  [
    [-0.35, -0.1, -0.25],
    [-0.095, 2.95, 7.25],
  ],
  [
    [8.43, -0.1, -0.25],
    [8.6, 0.72, 7.25],
  ],
  [
    [8.43, 2.34, -0.25],
    [8.6, 2.95, 7.25],
  ],
  [
    [8.43, -0.1, -0.25],
    [8.6, 2.95, 1.32],
  ],
  [
    [8.43, -0.1, 5.48],
    [8.6, 2.95, 7.25],
  ],
];

/** The linings are only millimetres thick, too thin for a shadow map. This stops the sun behind them. */
function SunShell() {
  const geometry = useMemo(() => {
    const boxes = SHELL.map(([min, max]) =>
      new BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]).translate(
        (min[0] + max[0]) / 2,
        (min[1] + max[1]) / 2,
        (min[2] + max[2]) / 2
      )
    );
    const merged = mergeGeometries(boxes);
    boxes.forEach((box) => box.dispose());
    return merged;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow raycast={() => null}>
      <meshBasicMaterial colorWrite={false} depthWrite={false} />
    </mesh>
  );
}

/**
 * The lights that still move: the sun with its window shadows, and one guide at the board.
 * Sky, bounce and every fitted lamp come from the Cycles bake (RoomGi.tsx).
 */
export function RoomLighting({
  mode,
  daylight,
  guideKitchen,
  guideLounge,
}: {
  mode: RoomLightMode;
  daylight: boolean;
  guideKitchen: boolean;
  guideLounge: boolean;
}) {
  const sunTarget = useMemo(() => new Object3D(), []);
  const { coverOpen } = useSwitchboard();
  const constrained = useThree((state) => state.viewport.dpr <= MINIMUM_DPR);
  const sunMapSize = constrained ? 1024 : 2048;
  const switchTarget =
    !coverOpen && mode === 'switches'
      ? guideKitchen
        ? KITCHEN_TARGET
        : guideLounge
          ? LOUNGE_TARGET
          : null
      : null;
  const guideFrom: Point = switchTarget
    ? [0.51, switchTarget[1] + 0.16, switchTarget[2]]
    : daylight && coverOpen
      ? BOARD_SIDE_LIGHT
      : BOARD_GUIDE;
  // Candela in the bake's units, so a guide reads the same at every exposure.
  const guideIntensity = daylight
    ? coverOpen
      ? 1
      : 0
    : mode === 'board'
      ? 0.05
      : mode === 'switches'
        ? coverOpen
          ? 0.05
          : 0.014
        : coverOpen
          ? 1.5
          : 0.35;

  const sunPosition = useMemo<[number, number, number]>(
    () => [
      ROOM_CENTRE[0] + SUN_DIRECTION[0] * 9,
      ROOM_CENTRE[1] + SUN_DIRECTION[1] * 9,
      ROOM_CENTRE[2] + SUN_DIRECTION[2] * 9,
    ],
    []
  );

  return (
    <>
      {/* The garden dome is the sky. This only fills hairline joints between linings. */}
      <color attach="background" args={['#17120d']} />

      {daylight && <SunShell />}
      <primitive object={sunTarget} position={ROOM_CENTRE} />
      <directionalLight
        position={sunPosition}
        target={sunTarget}
        visible={daylight}
        intensity={SUN}
        color="#fff0da"
        castShadow
        shadow-mapSize={[sunMapSize, sunMapSize]}
        shadow-radius={4}
        shadow-camera-near={2}
        shadow-camera-far={20}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0003}
        shadow-normalBias={0.009}
      />

      <LocatorLight
        from={guideFrom}
        at={switchTarget ?? BOARD_TARGET}
        intensity={guideIntensity}
        angle={switchTarget ? 0.28 : 0.32}
        boardOpen={coverOpen}
        daylight={daylight}
      />
    </>
  );
}
