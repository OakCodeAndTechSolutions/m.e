'use client';

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { MathUtils, type WebGLRenderer } from 'three';
import { isRoomShortcut } from '../../scene/interaction';
import { PLAYER } from '../room-layout';
import type { PlayerPose } from './player-motion';

export type Keys = {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  turnLeft: boolean;
  turnRight: boolean;
};

export type Zoom = {
  hold: boolean;
  amount: number;
};

export function emptyKeys(): Keys {
  return {
    forward: false,
    back: false,
    left: false,
    right: false,
    turnLeft: false,
    turnRight: false,
  };
}

type Args = {
  enabled: boolean;
  gl: WebGLRenderer;
  pose: RefObject<PlayerPose>;
  keysRef: RefObject<Keys>;
  zoomRef: RefObject<Zoom>;
  coverOpen: boolean;
  onBack: () => void;
  onUse: () => void;
  onBoardKey: (code: string) => boolean;
  onPointerActivity: () => void;
  onTap: (x: number, y: number, pointerType: string) => void;
  onGrabHandle: (x: number, y: number) => (() => void) | undefined;
  onBoardLook: (dx: number, dy: number) => void;
};

function applyKey(keys: Keys, zoom: Zoom, code: string, down: boolean) {
  if (code === 'KeyW' || code === 'ArrowUp') keys.forward = down;
  if (code === 'KeyS' || code === 'ArrowDown') keys.back = down;
  if (code === 'KeyA') keys.left = down;
  if (code === 'KeyD') keys.right = down;
  if (code === 'ArrowLeft' || code === 'KeyQ') keys.turnLeft = down;
  if (code === 'ArrowRight' || code === 'KeyE') keys.turnRight = down;
  if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyZ') zoom.hold = down;
}

/** Keyboard, wheel zoom, look-drag and taps picked from the room's shared targets. */
export function usePlayerInput(options: Args) {
  const { enabled, gl, pose, keysRef, zoomRef } = options;
  // Read current scene state without tearing down a captured drag or held keys.
  const latest = useRef(options);
  const dragging = useRef(false);
  useLayoutEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    if (!enabled) {
      keysRef.current = emptyKeys();
      zoomRef.current = { hold: false, amount: 0 };
      return;
    }

    const onDown = (e: KeyboardEvent) => {
      if (!isRoomShortcut(e)) return;
      if (e.code === 'Tab') {
        zoomRef.current.hold = false;
        return;
      }
      const { coverOpen, onBack, onUse, onBoardKey } = latest.current;
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) onBack();
        return;
      }
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input, select, textarea, [contenteditable]')) return;
      if (target?.closest('button, a[href]') && (e.code === 'Enter' || e.code === 'Space')) return;
      if (e.repeat && e.code === 'KeyT') return;
      if (coverOpen && onBoardKey(e.code)) {
        e.preventDefault();
        return;
      }
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space' ||
        e.code === 'KeyZ' ||
        e.code.startsWith('Shift')
      ) {
        e.preventDefault();
      }
      applyKey(keysRef.current, zoomRef.current, e.code, true);
      if (e.repeat) return;
      if (e.code === 'KeyF' || e.code === 'Enter' || e.code === 'Space') {
        onUse();
      }
    };
    const onUp = (e: KeyboardEvent) => applyKey(keysRef.current, zoomRef.current, e.code, false);

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      zoomRef.current.amount = MathUtils.clamp(
        zoomRef.current.amount + (e.deltaY > 0 ? -0.08 : 0.08),
        0,
        1
      );
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 2 || e.button === 1) {
        e.preventDefault();
        zoomRef.current.hold = true;
      }
    };
    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2 || e.button === 1) zoomRef.current.hold = false;
    };
    const onContext = (e: MouseEvent) => e.preventDefault();

    const canvas = gl.domElement;
    document.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('contextmenu', onContext);

    const look = {
      id: -1,
      x: 0,
      y: 0,
      pull: undefined as (() => void) | undefined,
      pulled: false,
    };
    const TAP_PX = 5;
    const PULL_PX = 12;

    function onPointerMove(e: PointerEvent) {
      if (look.id !== e.pointerId) return;
      const dx = e.clientX - look.x;
      const dy = e.clientY - look.y;
      if (!dragging.current && dx * dx + dy * dy < TAP_PX * TAP_PX) return;
      if (!dragging.current) {
        dragging.current = true;
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          /* capture is optional — window listeners still track */
        }
      }
      if (look.pull) {
        // A drag beginning on a handle belongs to that appliance. Keep the camera
        // still and wait for a deliberate pull before toggling the panel on release.
        if (dx * dx + dy * dy >= PULL_PX * PULL_PX) look.pulled = true;
        return;
      }
      const direction = e.pointerType === 'touch' ? -1 : 1;
      if (latest.current.coverOpen) {
        latest.current.onBoardLook(dx * direction, dy * direction);
        look.x = e.clientX;
        look.y = e.clientY;
        return;
      }
      // Touch drags the pictured surface, as in the landing panorama. Mouse steers the camera.
      const sens = e.pointerType === 'touch' ? -0.004 : 0.0028;
      pose.current.yaw -= dx * sens;
      pose.current.pitch = MathUtils.clamp(
        pose.current.pitch - dy * sens,
        PLAYER.pitchMin,
        PLAYER.pitchMax
      );
      look.x = e.clientX;
      look.y = e.clientY;
    }
    function unbindLookWindow() {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerUp, true);
    }
    function releaseLook(pointerId: number) {
      look.id = -1;
      dragging.current = false;
      look.pull = undefined;
      look.pulled = false;
      unbindLookWindow();
      if (canvas.hasPointerCapture(pointerId)) {
        canvas.releasePointerCapture(pointerId);
      }
    }
    function onPointerUp(e: PointerEvent) {
      if (look.id !== e.pointerId) return;
      const dragged = dragging.current;
      const pulled =
        look.pull && (look.pulled || Math.hypot(e.clientX - look.x, e.clientY - look.y) >= PULL_PX)
          ? look.pull
          : undefined;
      releaseLook(e.pointerId);
      if (e.type === 'pointercancel') return;
      if (pulled) pulled();
      else if (!dragged) latest.current.onTap(e.clientX, e.clientY, e.pointerType);
    }
    const onPointerDown = (e: PointerEvent) => {
      if (look.id !== -1) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      latest.current.onPointerActivity();
      look.id = e.pointerId;
      look.x = e.clientX;
      look.y = e.clientY;
      dragging.current = false;
      look.pull = latest.current.onGrabHandle(e.clientX, e.clientY);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp, true);
      window.addEventListener('pointercancel', onPointerUp, true);
    };
    const clearHeld = () => {
      keysRef.current = emptyKeys();
      zoomRef.current.hold = false;
      if (look.id !== -1) releaseLook(look.id);
    };
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') clearHeld();
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    const onCursorMove = () => latest.current.onPointerActivity();
    canvas.addEventListener('pointermove', onCursorMove, true);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearHeld();
      unbindLookWindow();
      document.removeEventListener('keydown', onDown, true);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('contextmenu', onContext);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onCursorMove, true);
    };
  }, [enabled, gl, pose, keysRef, zoomRef]);
  return dragging;
}
