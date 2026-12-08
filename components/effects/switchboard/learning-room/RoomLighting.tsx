'use client';

import { Environment } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, type RectAreaLight } from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { useSwitchboard } from '../SwitchboardContext';
import { BOARD_MOUNT, FIXTURES, ROOM } from './room-layout';
import type { RoomLightMode } from './room-lighting';
import { MINIMUM_DPR } from './frame-budget';

RectAreaLightUniformsLib.init();

/** Glazing in the far wall (see FinishedInterior): x = room width, z 1.32–5.48, y 0.72–2.34. */
const WINDOW = { z: 3.4, y: 1.53, width: 4.16, height: 1.62 } as const;
const ROOM_CENTRE: [number, number, number] = [ROOM.width / 2, 0.6, ROOM.depth / 2];
/** A low afternoon sun that reaches the floor through the actual window opening. */
const SUN_DIRECTION = [0.89, 0.42, -0.28] as const;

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
        color={daylight ? '#f1f5ff' : '#f6d7a6'}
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

/** Daylight and dusk share the room's simulated switch and fixture state. */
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
  const windowLight = useRef<RectAreaLight>(null);
  const { coverOpen } = useSwitchboard();
  const constrained = useThree((state) => state.viewport.dpr <= MINIMUM_DPR);
  const sunMapSize = constrained ? 1024 : 2048;
  const lit = mode === 'lit';
  const sky = daylight ? '#d7e0e6' : '#253747';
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
  const guideIntensity = daylight
    ? coverOpen
      ? 0.94
      : 0
    : mode === 'board'
      ? 8.2
      : coverOpen
        ? 6.5
        : switchTarget
          ? 0.92
          : 1.15;

  useLayoutEffect(() => {
    windowLight.current?.lookAt(ROOM_CENTRE[0], WINDOW.y - 0.2, WINDOW.z);
  }, []);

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
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, 18, 42]} />

      {/* Bounce: neutral from above, warm from the timber floor. */}
      <hemisphereLight
        args={[daylight ? '#e6ecf1' : '#b4c8e7', '#b9ab96', daylight ? 0.16 : lit ? 0.24 : 0.135]}
      />

      <primitive object={sunTarget} position={ROOM_CENTRE} />
      <directionalLight
        position={sunPosition}
        target={sunTarget}
        intensity={daylight ? 2.25 : 0}
        color="#fff7ed"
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

      <rectAreaLight
        ref={windowLight}
        position={[ROOM.width - 0.04, WINDOW.y, WINDOW.z]}
        width={WINDOW.width}
        height={WINDOW.height}
        intensity={daylight ? 3.3 : lit ? 0.52 : 0.2}
        color={daylight ? '#eff4fa' : '#a8bfdf'}
      />
      <LocatorLight
        from={guideFrom}
        at={switchTarget ?? BOARD_TARGET}
        intensity={guideIntensity}
        angle={switchTarget ? 0.28 : 0.32}
        boardOpen={coverOpen}
        daylight={daylight}
      />
      <Environment
        files="/models/learning-room/optimized/reference/walkthrough-interior.hdr"
        environmentIntensity={daylight ? 0.78 : lit ? 0.29 : 0.067}
      />
    </>
  );
}
