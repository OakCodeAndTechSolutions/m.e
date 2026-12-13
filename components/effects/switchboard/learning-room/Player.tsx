'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef } from 'react';
import {
  Group,
  MathUtils,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Vector2,
  Vector3,
} from 'three';
import { useCoarsePointer, useMediaQuery } from '@/lib/hooks';
import { CIRCUITS } from '../circuit-data';
import {
  BOARD_INSPECT,
  IDLE_CAMERA,
  PLAYER,
  PLAYER_SPAWN,
  nearBoard,
  resolvePlayerPosition,
} from './room-layout';
import { useGameInput } from './GameInputContext';
import { circuitView } from './circuit-installation';
import { isLookDragActive, markInteract, wasRecentInteract } from '../interaction';
import { useSwitchboard } from '../SwitchboardContext';
import {
  boardInspectCameraAnchor,
  mergeMoveKeys,
  moveIntent,
  playingCameraAnchor,
  shockShakeOffset,
  stepPlayerPoseBudget,
  type PlayerPose,
} from './player-motion';
import { boardControlTarget, roomTargetAtPointer, roomTargetAtView } from './room-target';
import type { RoomPlayState } from './room-play';
import { emptyKeys, usePlayerInput, type Zoom } from './use-player-input';
import { entryFilmView } from '@/lib/room-entry';
import { hasLeftBoardView, roomPortfolioPose, type RoomPortfolioControls } from './room-portfolio';

type Props = {
  enabled: boolean;
  onExit: () => void;
  onLeaveBoard?: () => void;
  play: RoomPlayState;
} & Pick<RoomPortfolioControls, 'portfolioStop' | 'portfolioPaused'>;

// The room appears on the film's camera, rests while the still clears, then walks in.
const ARRIVAL_REST = 0.5;
const ARRIVAL_TRAVEL = 1.9;
const FOV_DEFAULT = 64;
const FOV_ZOOM = 28;
// Ordered by increasing camera yaw, with positive Z towards the lounge.
const wallDirections = [
  'the lounge wall',
  'the lounge and window corner',
  'the window wall',
  'the kitchen and window corner',
  'the kitchen wall',
  'the kitchen and switchboard corner',
  'the switchboard wall',
  'the switchboard and lounge corner',
];
const FOV_BOARD = BOARD_INSPECT.fov;
const BOARD_DEVICES = ['main', ...CIRCUITS.map((circuit) => circuit.id)];

export function Player({
  enabled,
  onExit,
  onLeaveBoard,
  play,
  portfolioStop,
  portfolioPaused = false,
}: Props) {
  const { gl, events, invalidate, scene, camera, size } = useThree();
  const portrait = size.width / size.height < 0.72;
  const entryTarget = portrait ? IDLE_CAMERA.portraitTarget : IDLE_CAMERA.target;
  const { coverOpen, escutcheonRemoved, coverPromptOpen, denyCoverOpen, closeCover, setHovered } =
    useSwitchboard();
  const {
    traceCircuit,
    traceDetail,
    circuitVisit,
    setTraceDetail,
    mobileKeys,
    registerStepHandler,
    isStunned,
    setStunned,
    setActionPrompt,
    setPointerHintsEnabled,
    setPointerHint,
    setNearBoard,
  } = useGameInput();
  const { coarseRef } = useCoarsePointer();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const keysRef = useRef(emptyKeys());
  const zoomRef = useRef<Zoom>({ hold: false, amount: 0 });
  const pose = useRef<PlayerPose>({
    x: PLAYER_SPAWN.x,
    z: PLAYER_SPAWN.z,
    yaw: Math.atan2(entryTarget[0] - PLAYER_SPAWN.x, entryTarget[2] - PLAYER_SPAWN.z),
    pitch: Math.atan2(
      entryTarget[1] - PLAYER.height,
      Math.hypot(entryTarget[0] - PLAYER_SPAWN.x, entryTarget[2] - PLAYER_SPAWN.z)
    ),
    moving: false,
  });
  const dummyRef = useRef(new Group());
  const look = useRef({
    x: entryTarget[0],
    y: entryTarget[1],
    z: entryTarget[2],
  });
  const promptRef = useRef<string | null>(null);
  const boardNearRef = useRef(false);
  const aimRay = useRef(new Raycaster());
  const keyboardDevice = useRef<string | null>(null);
  const boardPan = useRef({ x: 0, y: 0 });
  const shake = useRef(0);
  const hoverRefresh = useRef(0);
  const promptRefresh = useRef(0);
  const cameraTransition = useRef(0);
  const arrival = useRef<{ eye: Vector3; facing: Quaternion; fov: number; at: number } | null>(
    null
  );
  const visitedStop = useRef<number | null>(null);
  const visitedCircuit = useRef<number | null>(null);
  const plugView = useRef<{ id: string; circuit: string } | null>(null);
  const lastPickPosition = useRef(new Vector3(Infinity, Infinity, Infinity));
  const lastPickRotation = useRef(new Quaternion());

  // DEV-ONLY camera hook for design screenshots; remove before commit.
  const devCam = useRef<{
    p: [number, number, number];
    t: [number, number, number];
    fov: number;
  } | null>(null);
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    const w = window as unknown as Record<string, unknown>;
    w.__roomCam = (p: [number, number, number], t: [number, number, number], fov = 64) => {
      devCam.current = { p, t, fov };
      invalidate();
    };
    w.__roomCamClear = () => {
      devCam.current = null;
      invalidate();
    };
    w.__roomPose = (x: number, z: number, yaw: number, pitch = 0) => {
      devCam.current = null;
      pose.current = { ...pose.current, x, z, yaw, pitch };
      cameraTransition.current = 0;
    };
  }, [invalidate]);

  useEffect(() => {
    cameraTransition.current = 0.8;
    boardPan.current = { x: 0, y: 0 };
    if (!coverOpen) {
      keyboardDevice.current = null;
      setHovered(null);
      setTraceDetail(false);
    }
    invalidate();
  }, [enabled, coverOpen, invalidate, setHovered, setTraceDetail]);

  useEffect(() => {
    // A label or trace focuses the selected breaker even after a manual pan.
    boardPan.current = { x: 0, y: 0 };
    invalidate();
  }, [traceDetail, traceCircuit, invalidate]);

  const entry = useRef({ stop: portfolioStop?.id, aspect: size.width / size.height });
  useLayoutEffect(() => {
    entry.current = { stop: portfolioStop?.id, aspect: size.width / size.height };
  }, [portfolioStop, size]);
  useLayoutEffect(() => {
    arrival.current = null;
    if (!enabled || reducedMotion) return;
    const view = entryFilmView(entry.current.stop, entry.current.aspect);
    const film = new PerspectiveCamera();
    film.position.set(...view.position);
    film.lookAt(...view.target);
    arrival.current = {
      eye: film.position.clone(),
      facing: film.quaternion.clone(),
      fov: view.fov,
      at: 0,
    };
    invalidate();
  }, [enabled, reducedMotion, invalidate]);

  useEffect(() => {
    invalidate();
  }, [invalidate, portfolioStop, portfolioPaused, circuitVisit, traceCircuit]);

  useEffect(() => {
    if (!coverOpen || !CIRCUITS.some((circuit) => circuit.id === traceCircuit)) return;
    keyboardDevice.current = traceCircuit;
    setHovered(traceCircuit);
  }, [coverOpen, traceCircuit, setHovered]);

  useEffect(() => {
    if (!enabled) {
      closeCover();
      denyCoverOpen();
      setActionPrompt(null);
      setPointerHintsEnabled(true);
      setPointerHint(null);
      setNearBoard(false);
      promptRef.current = null;
      boardNearRef.current = false;
    }
  }, [
    enabled,
    closeCover,
    denyCoverOpen,
    setActionPrompt,
    setNearBoard,
    setPointerHintsEnabled,
    setPointerHint,
  ]);

  useEffect(() => {
    const onShock = () => setStunned(1800);
    window.addEventListener('switchboard-shock', onShock);
    return () => window.removeEventListener('switchboard-shock', onShock);
  }, [setStunned]);

  const targetAtPointer = (x: number, y: number, margin: number) => {
    const rect = gl.domElement.getBoundingClientRect();
    camera.updateMatrixWorld();
    return roomTargetAtPointer(
      scene,
      camera,
      aimRay.current,
      new Vector2(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2),
      new Vector2((margin / rect.width) * 2, (margin / rect.height) * 2)
    );
  };

  usePlayerInput({
    enabled: enabled && !portfolioPaused,
    gl,
    pose,
    keysRef,
    zoomRef,
    coarseRef,
    coverOpen,
    coverPromptOpen,
    onExit,
    onUse: () => {
      if (isStunned() || wasRecentInteract()) return;
      setPointerHintsEnabled(false);
      camera.updateMatrixWorld();
      const target =
        coverOpen && keyboardDevice.current
          ? boardControlTarget(scene, keyboardDevice.current, 'toggle')
          : roomTargetAtView(scene, camera, aimRay.current);
      if (!target) return;
      markInteract();
      target.activate();
    },
    onTap: (x, y, pointerType) => {
      if (isStunned()) return;
      const target = targetAtPointer(x, y, pointerType === 'touch' ? 10 : 0);
      if (!target) return;
      markInteract();
      target.activate();
    },
    onGrabHandle: (x, y) => {
      if (coverOpen || isStunned()) return;
      const target = targetAtPointer(x, y, 0);
      if (!target?.pullable) return;
      return () => {
        if (isStunned()) return;
        markInteract();
        target.activate();
      };
    },
    onBoardLook: (dx, dy) => {
      boardPan.current.x = MathUtils.clamp(boardPan.current.x - dx * 0.00065, -0.22, 0.22);
      boardPan.current.y = MathUtils.clamp(boardPan.current.y - dy * 0.00065, -0.18, 0.18);
    },
    onBoardKey: (code) => {
      if (code === 'KeyT') {
        setPointerHintsEnabled(false);
        const id =
          keyboardDevice.current ?? roomTargetAtView(scene, camera, aimRay.current)?.device?.id;
        const test = id ? boardControlTarget(scene, id, 'test') : null;
        if (test && !wasRecentInteract()) {
          markInteract();
          test.activate();
        }
        return true;
      }
      if (code !== 'ArrowLeft' && code !== 'ArrowRight') return false;
      setPointerHintsEnabled(false);
      const devices = BOARD_DEVICES.filter((id) => boardControlTarget(scene, id, 'toggle'));
      if (!devices.length) return true;
      const index = keyboardDevice.current ? devices.indexOf(keyboardDevice.current) : -1;
      const offset = code === 'ArrowRight' ? 1 : -1;
      const nextIndex =
        index < 0
          ? offset > 0
            ? 0
            : devices.length - 1
          : (index + offset + devices.length) % devices.length;
      const selected = devices[nextIndex]!;
      keyboardDevice.current = selected;
      setHovered(selected);
      return true;
    },
    onPointerActivity: () => {
      setPointerHintsEnabled(true);
      if (keyboardDevice.current) {
        keyboardDevice.current = null;
        setHovered(null);
      }
    },
    denyCoverOpen,
    closeCover,
  });

  useEffect(() => {
    if (!enabled || portfolioPaused) return;
    return registerStepHandler((step) => {
      if (coverOpen || coverPromptOpen) return 'Close the switchboard to move around.';
      if (isStunned()) return 'Movement is paused.';
      const previous = pose.current;
      const turning = step === 'turnLeft' || step === 'turnRight';
      const duration = turning ? Math.PI / 4 / PLAYER.turnSpeed : 0.45 / PLAYER.speed;
      const next = stepPlayerPoseBudget(
        previous,
        { ...emptyKeys(), [step]: true },
        duration,
        false,
        {
          ...play.openById,
          fridge: play.fridgeOpen,
        }
      );
      pose.current = next;
      plugView.current = null;
      invalidate();
      const bearing = MathUtils.euclideanModulo(Math.round(next.yaw / (Math.PI / 4)), 8);
      const facing = `Facing ${wallDirections[bearing]}.`;
      const distance = Math.hypot(next.x - previous.x, next.z - previous.z);
      if (!turning && distance < 0.02) return `Path blocked. ${facing}`;
      return `${facing} ${next.x.toFixed(1)} metres from the switchboard wall, ${next.z.toFixed(1)} from the kitchen wall.`;
    });
  }, [
    enabled,
    portfolioPaused,
    registerStepHandler,
    coverOpen,
    coverPromptOpen,
    isStunned,
    play.openById,
    play.fridgeOpen,
    invalidate,
  ]);

  useFrame(({ camera, clock }, delta) => {
    // A tab resume or shader compilation must not fling the camera across the room.
    delta = Math.min(delta, 0.1);
    cameraTransition.current = Math.max(0, cameraTransition.current - delta);
    const circuitJump =
      enabled && circuitVisit && circuitVisit.sequence !== visitedCircuit.current
        ? circuitVisit
        : null;
    const tourJump =
      enabled && portfolioStop && portfolioStop.sequence !== visitedStop.current
        ? portfolioStop
        : null;
    const jump = circuitJump ?? tourJump;
    if (jump) {
      plugView.current = null;
      // Leave inspection first so the switchboard close-up can't override the tour camera.
      if (coverPromptOpen) denyCoverOpen();
      if (coverOpen) closeCover();
      if (coverPromptOpen || coverOpen) {
        invalidate();
        return;
      }
      if (circuitJump) {
        visitedCircuit.current = circuitJump.sequence;
        const view = circuitView(circuitJump.id, (camera as PerspectiveCamera).aspect);
        if (view.eye) plugView.current = { id: circuitJump.id, circuit: traceCircuit };
        const { x, z } = resolvePlayerPosition(...view.stand);
        const [tx, ty, tz] = view.target;
        pose.current = {
          x,
          z,
          yaw: Math.atan2(tx - x, tz - z),
          pitch: Math.atan2(ty - PLAYER.height, Math.hypot(tx - x, tz - z)),
          moving: false,
        };
      } else if (tourJump) {
        visitedStop.current = tourJump.sequence;
        pose.current = roomPortfolioPose(tourJump.id);
      }
      if (onLeaveBoard && hasLeftBoardView(pose.current)) onLeaveBoard();
      zoomRef.current = { hold: false, amount: 0 };
      cameraTransition.current = 0;
      shake.current = 0;
    }
    const dummy = dummyRef.current;
    const persp = camera as PerspectiveCamera;
    const stunned = isStunned();
    const m = mobileKeys.current;
    const p = pose.current;
    const inspecting = !portfolioPaused && !jump && (zoomRef.current.hold || m.inspect);
    const merged = mergeMoveKeys(keysRef.current, m);
    const aspect = persp.aspect > 0.2 ? persp.aspect : 16 / 9;
    if (
      !enabled ||
      coverOpen ||
      portfolioPaused ||
      traceCircuit !== plugView.current?.circuit ||
      moveIntent(merged) ||
      merged.turnLeft ||
      merged.turnRight ||
      isLookDragActive()
    ) {
      plugView.current = null;
    }
    const inspection = plugView.current ? circuitView(plugView.current.id, aspect) : null;

    if (devCam.current) {
      const d = devCam.current;
      camera.position.set(...d.p);
      camera.lookAt(...d.t);
      if (persp.fov !== d.fov) {
        persp.fov = d.fov;
        persp.updateProjectionMatrix();
      }
      return;
    }

    if (enabled && !portfolioPaused && !jump) {
      if (coverOpen && !coverPromptOpen && moveIntent(merged)) closeCover();
      const boardLocked = coverOpen || coverPromptOpen;
      const blocked = stunned || boardLocked;
      const next = stepPlayerPoseBudget(
        p,
        boardLocked ? { ...emptyKeys(), stickX: 0, stickY: 0 } : merged,
        Math.min(delta, 0.25),
        blocked,
        {
          ...play.openById,
          fridge: play.fridgeOpen,
        }
      );
      pose.current = next;
      if (!boardLocked && onLeaveBoard && hasLeftBoardView(next)) onLeaveBoard();
      if (stunned && !reducedMotion) shake.current = Math.max(shake.current, 0.35);

      const boardNear = coverOpen || nearBoard(next.x, next.z);
      if (boardNear !== boardNearRef.current) {
        boardNearRef.current = boardNear;
        setNearBoard(boardNear);
      }
    }

    if (zoomRef.current.amount > 0 && !zoomRef.current.hold) {
      zoomRef.current.amount = MathUtils.damp(zoomRef.current.amount, 0, 5.5, delta);
      if (zoomRef.current.amount < 0.02) zoomRef.current.amount = 0;
    }

    const zoomT = enabled && !coverOpen ? Math.max(inspecting ? 1 : 0, zoomRef.current.amount) : 0;
    const roomFov = portrait ? IDLE_CAMERA.portraitFov : enabled ? FOV_DEFAULT : IDLE_CAMERA.fov;
    const targetFov =
      inspection?.fov ??
      (coverOpen && enabled ? FOV_BOARD : MathUtils.lerp(roomFov, FOV_ZOOM, zoomT));
    // Any control takes over at once. The ordinary camera damping carries it from there.
    if (
      arrival.current &&
      (!enabled ||
        circuitJump ||
        coverOpen ||
        portfolioPaused ||
        moveIntent(merged) ||
        merged.turnLeft ||
        merged.turnRight ||
        isLookDragActive())
    ) {
      arrival.current = null;
      cameraTransition.current = 0.8;
    }
    if (arrival.current) cameraTransition.current = 0;
    else if (Math.abs(persp.fov - targetFov) > 0.05) {
      persp.fov =
        jump || reducedMotion
          ? targetFov
          : MathUtils.damp(persp.fov, targetFov, coverOpen ? 7 : 10, delta);
      persp.updateProjectionMatrix();
    }

    if (!enabled) {
      dummy.position.set(IDLE_CAMERA.position[0], IDLE_CAMERA.position[1], IDLE_CAMERA.position[2]);
      camera.position.lerp(dummy.position, 1 - Math.pow(0.04, delta));
      look.current.x = MathUtils.damp(look.current.x, entryTarget[0], 5, delta);
      look.current.y = MathUtils.damp(look.current.y, entryTarget[1], 5, delta);
      look.current.z = MathUtils.damp(look.current.z, entryTarget[2], 5, delta);
      camera.lookAt(look.current.x, look.current.y, look.current.z);
      if (
        camera.position.distanceToSquared(dummy.position) > 0.000001 ||
        Math.abs(look.current.x - entryTarget[0]) +
          Math.abs(look.current.y - entryTarget[1]) +
          Math.abs(look.current.z - entryTarget[2]) >
          0.001
      )
        invalidate();
      return;
    }

    const anchor = inspection?.eye
      ? {
          posX: inspection.eye[0],
          posY: inspection.eye[1],
          posZ: inspection.eye[2],
          lookX: inspection.target[0],
          lookY: inspection.target[1],
          lookZ: inspection.target[2],
        }
      : coverOpen
        ? boardInspectCameraAnchor(aspect, escutcheonRemoved, traceDetail ? traceCircuit : '')
        : playingCameraAnchor(pose.current, zoomT);
    if (coverOpen) {
      anchor.posZ += boardPan.current.x;
      anchor.lookZ += boardPan.current.x;
      anchor.posY += boardPan.current.y;
      anchor.lookY += boardPan.current.y;
    }
    dummy.position.set(anchor.posX, anchor.posY, anchor.posZ);

    if (!reducedMotion && shake.current > 0.01) {
      shake.current = MathUtils.damp(shake.current, 0, 4, delta);
      const off = shockShakeOffset(clock.elapsedTime, shake.current);
      dummy.position.x += off.x;
      dummy.position.y += off.y;
    } else {
      shake.current = 0;
    }

    const turning =
      keysRef.current.turnLeft || keysRef.current.turnRight || m.turnLeft || m.turnRight;
    if (
      jump ||
      reducedMotion ||
      isLookDragActive() ||
      (!coverOpen && cameraTransition.current === 0)
    ) {
      camera.position.copy(dummy.position);
      look.current.x = anchor.lookX;
      look.current.y = anchor.lookY;
      look.current.z = anchor.lookZ;
    } else {
      const camLambda = coverOpen ? 6.5 : turning ? 14 : 9;
      camera.position.x = MathUtils.damp(camera.position.x, dummy.position.x, camLambda, delta);
      camera.position.y = MathUtils.damp(camera.position.y, dummy.position.y, camLambda, delta);
      camera.position.z = MathUtils.damp(camera.position.z, dummy.position.z, camLambda, delta);
      const lookLambda = coverOpen ? 8 : turning ? 22 : 16;
      look.current.x = MathUtils.damp(look.current.x, anchor.lookX, lookLambda, delta);
      look.current.y = MathUtils.damp(look.current.y, anchor.lookY, lookLambda, delta);
      look.current.z = MathUtils.damp(look.current.z, anchor.lookZ, lookLambda, delta);
    }
    camera.lookAt(look.current.x, look.current.y, look.current.z);
    if (arrival.current) {
      const from = arrival.current;
      from.at += delta;
      const t = MathUtils.smootherstep(from.at, ARRIVAL_REST, ARRIVAL_REST + ARRIVAL_TRAVEL);
      camera.position.lerpVectors(from.eye, camera.position, t);
      camera.quaternion.slerpQuaternions(from.facing, camera.quaternion, t);
      persp.fov = MathUtils.lerp(from.fov, targetFov, t);
      persp.updateProjectionMatrix();
      if (t === 1) arrival.current = null;
    }
    if (portfolioPaused) return;
    promptRefresh.current += delta;
    if (promptRefresh.current > 0.12 && !isLookDragActive()) {
      promptRefresh.current = 0;
      camera.updateMatrixWorld();
      const selected = coverOpen ? keyboardDevice.current : null;
      const target = coverPromptOpen
        ? null
        : selected
          ? boardControlTarget(scene, selected, 'toggle')
          : roomTargetAtView(scene, camera, aimRay.current);
      const canTest = selected && boardControlTarget(scene, selected, 'test');
      const prompt = target
        ? coarseRef.current || target.actionable === false
          ? target.prompt
          : 'F · ' + target.prompt + (canTest ? ' · T test' : '')
        : coverOpen && !coverPromptOpen && !coarseRef.current
          ? '← / → Select breaker'
          : null;
      if (prompt !== promptRef.current) {
        promptRef.current = prompt;
        setActionPrompt(prompt);
      }
    }
    // Re-pick a stationary mouse as the camera moves. Touch picks on the tap itself.
    hoverRefresh.current += delta;
    if (!coarseRef.current && hoverRefresh.current > 0.1 && !isLookDragActive()) {
      hoverRefresh.current = 0;
      if (
        camera.position.distanceToSquared(lastPickPosition.current) > 0.000001 ||
        camera.quaternion.angleTo(lastPickRotation.current) > 0.001
      ) {
        // The event raycaster reads matrixWorld, which the renderer updates later.
        camera.updateMatrixWorld();
        events.update?.();
        lastPickPosition.current.copy(camera.position);
        lastPickRotation.current.copy(camera.quaternion);
      }
    }
  });

  return null;
}
