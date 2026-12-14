'use client';

import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BoxGeometry,
  DataTexture,
  MathUtils,
  Object3D,
  TextureLoader,
  type SpotLight,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useMediaQuery } from '@/lib/hooks';
import { useSwitchboard } from '../../switchboard/SwitchboardContext';
import { BOARD_MOUNT, FIXTURES, ROOM } from '../room-layout';
import { DAYLIGHT_LEVEL, type RoomLightMode } from './room-lighting';
import { MINIMUM_DPR } from '../frame-budget';

const ROOM_CENTRE: [number, number, number] = [ROOM.width / 2, ROOM.height / 2, ROOM.depth / 2];
/** A low afternoon sun that reaches the floor through the actual window opening. */
const SUN_DIRECTION = [0.89, 0.42, -0.28] as const;
/** Direct sun in the bake's units. Its bounce is already in the daylight layer. */
const SUN = 60 * DAYLIGHT_LEVEL;

type Point = [number, number, number];

const BOARD_TARGET: Point = [0, BOARD_MOUNT.y, BOARD_MOUNT.z];
const BOARD_GUIDE: Point = [1.14, 1.94, BOARD_MOUNT.z + 0.16];
const BOARD_SIDE_LIGHT: Point = [0.71, BOARD_MOUNT.y + 0.39, BOARD_MOUNT.z - 0.44];
// Follow the low window light across the face of the cabinet. The wider pool also
// lights the framing and throws the cables' shadows back onto the lining.
const BOARD_EVENING: Point = [2.4, BOARD_MOUNT.y + 0.34, BOARD_MOUNT.z - 0.65];
// A higher side angle separates the lever grips from their cast shadows.
const BOARD_INSPECTION: Point = [1.94, BOARD_MOUNT.y + 0.81, BOARD_MOUNT.z - 0.88];
// Generated from the film's actual leaf geometry by scripts/house-film/board_shadow.py.
const WINDOW_MASK = '/models/learning-room/optimized/gi/board-window.webp';
// Swapping the mask for clear light avoids recompiling every material when the door opens.
const CLEAR_LIGHT = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
CLEAR_LIGHT.needsUpdate = true;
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
  daylight = false,
  evening = false,
  boardOpen = false,
  boardEntry,
}: {
  from: Point;
  at: Point;
  intensity: number;
  angle?: number;
  daylight?: boolean;
  evening?: boolean;
  boardOpen?: boolean;
  boardEntry: boolean;
}) {
  const target = useMemo(() => new Object3D(), []);
  const lamp = useRef<SpotLight>(null);
  const [enteredAtBoard] = useState(boardEntry);
  const [mask] = useLoader(TextureLoader, enteredAtBoard ? [WINDOW_MASK] : []);
  const windowLight = evening && !boardOpen;
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const lastEvening = useRef(false);
  useFrame(({ invalidate }, delta) => {
    const light = lamp.current;
    if (!light) return;
    // Let the last sun recede as the visitor leaves the opening view or opens the door.
    // Changing the supply or time of day must still switch the guide immediately.
    const fade = evening && lastEvening.current && !reducedMotion;
    lastEvening.current = evening;
    if (fade && Math.abs(light.intensity - intensity) > 0.01) {
      light.intensity = MathUtils.damp(light.intensity, intensity, 4, Math.min(delta, 0.1));
      invalidate();
    } else light.intensity = intensity;
  });
  return (
    <>
      <primitive object={target} position={at} />
      <spotLight
        ref={lamp}
        position={from}
        target={target}
        angle={angle}
        penumbra={evening ? 0.73 : 0.98}
        decay={2}
        distance={evening ? 6 : 2.5}
        color={daylight ? '#f1f5ff' : boardOpen ? '#e6f3ff' : '#fff8ec'}
        map={boardEntry && mask ? (windowLight ? mask : CLEAR_LIGHT) : null}
        castShadow
        shadow-mapSize={[1024, 1024]}
        // Include the nearby frame so door shadows do not clip at the trimmers.
        shadow-focus={evening && boardOpen ? 0.62 : 1}
        shadow-radius={windowLight ? 1.3 : 1.8}
        shadow-camera-near={0.12}
        shadow-bias={-0.000035}
        shadow-normalBias={0.00045}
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
  boardEntry,
  guideKitchen,
  guideLounge,
}: {
  mode: RoomLightMode;
  daylight: boolean;
  boardEntry: boolean;
  guideKitchen: boolean;
  guideLounge: boolean;
}) {
  const sunTarget = useMemo(() => new Object3D(), []);
  const { coverOpen, escutcheonRemoved } = useSwitchboard();
  const constrained = useThree((state) => state.viewport.dpr <= MINIMUM_DPR);
  const sunMapSize = constrained ? 1024 : 2048;
  const evening = mode === 'lit' && !daylight;
  const switchTarget =
    !coverOpen && mode === 'switches'
      ? guideKitchen
        ? KITCHEN_TARGET
        : guideLounge
          ? LOUNGE_TARGET
          : null
      : null;
  // Candela in the bake's units, so a guide reads the same at every exposure.
  let guideFrom: Point = BOARD_GUIDE;
  let guideIntensity = 0.05;
  if (switchTarget) {
    guideFrom = [0.51, switchTarget[1] + 0.16, switchTarget[2]];
    guideIntensity = 0.014;
  } else if (daylight) {
    guideFrom = BOARD_SIDE_LIGHT;
    guideIntensity = coverOpen ? 1 : 0;
  } else if (evening) {
    // The deeper terminal recesses are easier to read from a shallower angle.
    guideFrom = coverOpen && !escutcheonRemoved ? BOARD_INSPECTION : BOARD_EVENING;
    guideIntensity = coverOpen ? 9 : boardEntry ? 19 : 1.6;
  }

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
        color="#fff9f0"
        castShadow
        shadow-mapSize={[sunMapSize, sunMapSize]}
        shadow-radius={constrained ? 1.5 : 3}
        shadow-camera-near={2}
        shadow-camera-far={20}
        shadow-camera-left={-4.9}
        shadow-camera-right={4.9}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-3.6}
        shadow-bias={-0.00012}
        shadow-normalBias={0.004}
      />

      <LocatorLight
        from={guideFrom}
        at={switchTarget ?? BOARD_TARGET}
        intensity={guideIntensity}
        angle={evening ? 0.58 : switchTarget ? 0.28 : 0.32}
        evening={evening}
        daylight={daylight}
        boardOpen={coverOpen}
        boardEntry={boardEntry}
      />
    </>
  );
}
