'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, ChevronLeft, ChevronRight, MoveHorizontal } from 'lucide-react';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import type { PortfolioStopId } from '@/lib/portfolio-tour';
import styles from './room-panorama.module.css';

// Square 90-degree camera views captured at one point in the portfolio's wired home.
const faces = [
  ['north', 'rotateY(0deg)'],
  ['east', 'rotateY(-90deg)'],
  ['south', 'rotateY(180deg)'],
  ['west', 'rotateY(90deg)'],
  ['up', 'rotateX(-90deg)'],
  ['down', 'rotateX(90deg)'],
];
const corners: ReadonlyArray<{ name: string; stop?: PortfolioStopId }> = [
  { name: 'Kitchen' },
  { name: 'Dining table', stop: 'electrician-management-app' },
  { name: 'Lounge', stop: 'gallery' },
  { name: 'Switchboard', stop: 'wired-home' },
];
const control =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';

export function RoomPanorama() {
  const camera = useRef<HTMLDivElement>(null);
  const yaw = useRef(-20);
  const drag = useRef<{ id: number; x: number; yaw: number } | null>(null);
  const [direction, setDirection] = useState(0);
  const corner = corners[direction];

  function look(degrees: number) {
    yaw.current = degrees;
    camera.current?.style.setProperty('--yaw', `${degrees}deg`);
    setDirection(((Math.round(degrees / 90) % 4) + 4) % 4);
  }

  function turn(step: number) {
    look((Math.round(yaw.current / 90) + step) * 90);
  }

  return (
    <div className={styles.stage} role="group" aria-label="Panoramic view of the wired home">
      <div
        className={`${styles.view} focus-visible:outline focus-visible:-outline-offset-4 focus-visible:outline-primary`}
        tabIndex={0}
        role="group"
        aria-label="Look around the room. Drag horizontally or use the left and right arrow keys."
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          look(yaw.current + (event.key === 'ArrowLeft' ? -15 : 15));
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          drag.current = { id: event.pointerId, x: event.clientX, yaw: yaw.current };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (start?.id !== event.pointerId) return;
          look(start.yaw + ((start.x - event.clientX) / event.currentTarget.clientWidth) * 100);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <div ref={camera} className={styles.camera} aria-hidden>
          {faces.map(([face, rotation]) => (
            <Image
              key={face}
              src={`/images/room-panorama/${face}.webp`}
              alt=""
              width={1024}
              height={1024}
              unoptimized
              loading="eager"
              fetchPriority={face === 'north' ? 'high' : 'low'}
              draggable={false}
              className={styles.face}
              style={{ transform: `${rotation} translateZ(-512px)` }}
            />
          ))}
        </div>
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,hsl(var(--background)),transparent_14%)] lg:bg-[linear-gradient(to_right,hsl(var(--background)),hsl(var(--background)/.84)_12%,transparent_39%)]"
      />
      <div className="absolute bottom-4 right-4 flex items-center gap-1 rounded-full bg-black/75 px-1 text-white lg:bottom-8 lg:right-8">
        <button type="button" className={control} aria-label="Look left" onClick={() => turn(-1)}>
          <ChevronLeft size={20} />
        </button>
        <div className="relative flex min-h-11 min-w-[7.25rem] flex-col justify-center px-1 text-center">
          <span className="flex items-center justify-center gap-1 text-[11px] text-white/85">
            <MoveHorizontal size={13} aria-hidden /> Drag to look
          </span>
          <span aria-live="polite" className="block text-sm font-semibold">
            {corner.stop ? (
              <RoomLaunchLink
                stop={corner.stop}
                aria-label={`Visit the ${corner.name.toLowerCase()} in the walkthrough`}
                className="inline-flex items-center gap-1 underline underline-offset-2 before:absolute before:inset-0"
              >
                {corner.name}
                <ArrowUpRight size={13} aria-hidden />
              </RoomLaunchLink>
            ) : (
              corner.name
            )}
          </span>
        </div>
        <button type="button" className={control} aria-label="Look right" onClick={() => turn(1)}>
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
