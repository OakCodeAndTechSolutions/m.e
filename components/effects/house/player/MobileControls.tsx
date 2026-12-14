'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, RotateCcw, RotateCw } from 'lucide-react';
import { useCoarsePointer } from '@/lib/hooks';
import { analogFromDelta } from './player-motion';
import { useGameInput, type MovementStep } from '../../scene/GameInputContext';

type Props = {
  visible: boolean;
  movementButtons: boolean;
};

const steps = [
  { step: 'turnLeft', label: 'Turn left', Icon: RotateCcw },
  { step: 'forward', label: 'Step forward', Icon: ArrowUp },
  { step: 'back', label: 'Step back', Icon: ArrowDown },
  { step: 'turnRight', label: 'Turn right', Icon: RotateCw },
] as const satisfies ReadonlyArray<{ step: MovementStep; label: string; Icon: typeof ArrowUp }>;

export function MobileControls({ visible, movementButtons }: Props) {
  const { coarse } = useCoarsePointer();
  const { mobileKeys: mobileKeysRef, takeStep } = useGameInput();
  const [position, setPosition] = useState('');
  const knobRef = useRef<HTMLDivElement>(null);
  const pointerId = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0, radius: 42 });

  useEffect(() => {
    const reset = () => {
      pointerId.current = null;
      if (knobRef.current) knobRef.current.style.transform = 'translate(-50%, -50%)';
      Object.assign(mobileKeysRef.current, {
        forward: false,
        back: false,
        left: false,
        right: false,
        turnLeft: false,
        turnRight: false,
        inspect: false,
        stickX: 0,
        stickY: 0,
      });
    };
    const onVisibility = () => {
      if (document.hidden) reset();
    };
    if (!visible) reset();
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      reset();
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [visible, mobileKeysRef]);

  if (!visible) return null;
  if (movementButtons) {
    return (
      <div
        role="group"
        aria-label="Movement controls"
        className="absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-[max(0.5rem,env(safe-area-inset-left))] z-40 flex max-w-[calc(100%-1rem)] flex-wrap gap-1 rounded-full border border-white/15 bg-[#15110d]/80 p-1 text-white"
      >
        {steps.map(({ step, label, Icon }) => (
          <button
            type="button"
            key={step}
            aria-label={label}
            title={label}
            className="flex size-11 touch-manipulation items-center justify-center rounded-full hover:bg-white/10 active:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            onClick={() => setPosition(takeStep(step))}
          >
            <Icon size={18} aria-hidden />
          </button>
        ))}
        <span className="sr-only" role="status">
          {position}
        </span>
      </div>
    );
  }
  if (!coarse) return null;

  const resetKnob = () => {
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate(-50%, -50%)';
    }
    Object.assign(mobileKeysRef.current, {
      forward: false,
      back: false,
      left: false,
      right: false,
      stickX: 0,
      stickY: 0,
    });
  };

  const applyStick = (clientX: number, clientY: number) => {
    const { x, y, radius } = origin.current;
    const analog = analogFromDelta(clientX - x, clientY - y, radius);
    mobileKeysRef.current.stickX = analog.x;
    mobileKeysRef.current.stickY = analog.y;
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(calc(-50% + ${analog.x * radius}px), calc(-50% + ${analog.y * radius}px))`;
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    pointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    origin.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      radius: rect.width / 2 - 2,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture is optional */
    }
    applyStick(e.clientX, e.clientY);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== e.pointerId) return;
    e.preventDefault();
    applyStick(e.clientX, e.clientY);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== e.pointerId) return;
    pointerId.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetKnob();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-40" aria-hidden="true">
      <div
        data-room-stick
        className="pointer-events-auto absolute bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+1.5rem)] left-[max(0.75rem,env(safe-area-inset-left))] h-[5.5rem] w-[5.5rem] touch-none [@media(max-height:430px)]:size-[4.5rem]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={onPointerUp}
      >
        <div className="absolute inset-0 rounded-full border border-white/30 bg-[#15110d]/40" />
        <div
          ref={knobRef}
          className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/75 shadow-[0_1px_6px_rgb(0_0_0/0.35)] [@media(max-height:430px)]:size-8"
        />
        <span className="pointer-events-none absolute left-1/2 top-full mt-1.5 -translate-x-1/2 text-xs font-medium leading-none text-white [text-shadow:0_1px_4px_rgb(0_0_0/0.8)]">
          Move
        </span>
      </div>
    </div>
  );
}
