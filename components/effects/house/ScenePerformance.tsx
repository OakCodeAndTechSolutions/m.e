'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { useProgress } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useSwitchboard } from '../switchboard/SwitchboardContext';
import { useGameInput } from '../scene/GameInputContext';
import { MINIMUM_DPR, createFrameBudget, sampleFrameBudget } from './frame-budget';

/** Static shadows while walking; refresh when geometry arrives or a door moves. */
export function ScenePerformance({
  daylight,
  onDprChange,
}: {
  daylight: boolean;
  onDprChange: (dpr: number) => void;
}) {
  const { gl, invalidate } = useThree();
  const constrained = useThree((state) => state.viewport.dpr <= MINIMUM_DPR);
  const renderer = useRef(gl);
  const { play, wallFinished } = useGameInput();
  const { coverOpen, escutcheonRemoved, mainOn, rcboOn } = useSwitchboard();
  // Poll the loader store from the frame loop. Subscribing here would synchronously
  // set React state when a newly revealed useTexture starts loading during render.
  const loaded = useRef(0);
  const refreshAt = useRef(0);
  const door = useRef({ open: coverOpen, movingUntil: 0 });
  const sample = useRef(createFrameBudget(gl.getPixelRatio()));
  const settleUntil = useRef(0);
  const statsAt = useRef(0);

  useEffect(() => {
    const shadowMap = renderer.current.shadowMap;
    const previous = shadowMap.autoUpdate;
    shadowMap.autoUpdate = false;
    return () => {
      shadowMap.autoUpdate = previous;
    };
  }, [gl]);

  // Switching the hour or pointing the guide elsewhere changes the shadow camera.
  // Give it the correct depth map before the first colour pass.
  useLayoutEffect(() => {
    renderer.current.shadowMap.needsUpdate = true;
    invalidate();
    const now = performance.now();
    if (door.current.open !== coverOpen) {
      door.current = { open: coverOpen, movingUntil: now + 720 };
    }
    settleUntil.current = now + 1000;
    refreshAt.current = now + 100;
    const settled = window.setTimeout(() => {
      renderer.current.shadowMap.needsUpdate = true;
      invalidate();
    }, 1000);
    return () => window.clearTimeout(settled);
  }, [
    gl,
    invalidate,
    daylight,
    constrained,
    wallFinished,
    play.fridgeOpen,
    play.openById,
    play.lightSwitchOn,
    play.loungeDimmer,
    coverOpen,
    escutcheonRemoved,
    mainOn,
    rcboOn,
  ]);

  useFrame((state, delta) => {
    const now = performance.now();
    const progress = useProgress.getState();
    if (process.env.NODE_ENV === 'development' && now - statsAt.current > 1000) {
      statsAt.current = now;
      renderer.current.domElement.dataset.roomPerformance = JSON.stringify({
        loading: progress.active,
        loop: state.frameloop,
        qualityLevel: sample.current.level,
        dpr: renderer.current.getPixelRatio(),
        calls: renderer.current.info.render.calls,
        triangles: renderer.current.info.render.triangles,
        geometries: renderer.current.info.memory.geometries,
        textures: renderer.current.info.memory.textures,
      });
    }
    if (progress.loaded !== loaded.current) {
      loaded.current = progress.loaded;
      refreshAt.current = now + 100;
      settleUntil.current = now + 1000;
    }
    if (refreshAt.current && now >= refreshAt.current) {
      renderer.current.shadowMap.needsUpdate = true;
      // Follow the hinge with the small board map. Avoid repeatedly drawing the full
      // sun map or adding extra passes at the lowest pixel budget.
      refreshAt.current =
        !daylight && !constrained && now < door.current.movingUntil ? now + 70 : 0;
    }
    if (now < settleUntil.current) invalidate();
    if (progress.active || state.frameloop !== 'always' || document.hidden) return;
    const dpr = sampleFrameBudget(sample.current, delta);
    // Keep Canvas's prop in sync: imperative setDpr alone is overwritten on resize
    // and context updates, silently undoing adaptation while leaving the sample reduced.
    if (dpr !== null) onDprChange(Math.min(window.devicePixelRatio, dpr));
  });
  return null;
}
