'use client';

import { useRef, useState, type CSSProperties } from 'react';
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
const corners: ReadonlyArray<{ name: string; yaw: number; stop?: PortfolioStopId }> = [
  { name: 'Switchboard', yaw: -54, stop: 'wired-home' },
  { name: 'Kitchen', yaw: 20 },
  { name: 'Dining table', yaw: 59, stop: 'electrician-management-app' },
  { name: 'Lounge', yaw: 115, stop: 'gallery' },
  { name: 'Lounge portrait', yaw: 155, stop: 'intro' },
];
const openingYaw = corners[0].yaw;
const clockwise = (angle: number) => ((angle % 360) + 360) % 360;
const control =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';

export function RoomPanorama() {
  const camera = useRef<HTMLDivElement>(null);
  const yaw = useRef(openingYaw);
  const drag = useRef<{ id: number; x: number; yaw: number } | null>(null);
  const [corner, setCorner] = useState<(typeof corners)[number] | undefined>(corners[0]);

  function look(degrees: number, snap = false) {
    yaw.current = degrees;
    const element = camera.current;
    if (!element) return;
    element.dataset.snap = String(snap);
    element.style.setProperty('--yaw', `${degrees}deg`);
    const distance = (angle: number) => Math.abs(clockwise(angle - degrees + 180) - 180);
    const nearest = corners.reduce((a, b) => (distance(a.yaw) <= distance(b.yaw) ? a : b));
    setCorner(distance(nearest.yaw) < 34 ? nearest : undefined);
  }

  function turn(step: number) {
    const distances = corners.map((item) => clockwise(step * (item.yaw - yaw.current)));
    const next = Math.min(...distances.filter((distance) => distance > 0.5));
    look(yaw.current + step * next, true);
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
          if (start?.id !== event.pointerId) {
            if (event.pointerType === 'mouse') {
              const rect = event.currentTarget.getBoundingClientRect();
              event.currentTarget.style.setProperty(
                '--tilt-x',
                `${((event.clientX - rect.left) / rect.width - 0.5) * 3}deg`
              );
              event.currentTarget.style.setProperty(
                '--tilt-y',
                `${((event.clientY - rect.top) / rect.height - 0.5) * -3}deg`
              );
            }
            return;
          }
          look(start.yaw + ((start.x - event.clientX) / event.currentTarget.clientWidth) * 100);
        }}
        onPointerLeave={(event) => {
          event.currentTarget.style.setProperty('--tilt-x', '0deg');
          event.currentTarget.style.setProperty('--tilt-y', '0deg');
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <div
          ref={camera}
          className={styles.camera}
          style={{ '--yaw': `${openingYaw}deg` } as CSSProperties}
          aria-hidden
        >
          <div className={styles.scrollTurn}>
            {faces.map(([face, rotation]) => (
              <Image
                key={face}
                src={`/images/room-panorama/${face}.webp`}
                alt=""
                width={1152}
                height={1152}
                unoptimized
                loading="eager"
                fetchPriority={face === 'west' || face === 'north' ? 'high' : 'low'}
                draggable={false}
                className={styles.face}
                style={{ transform: `${rotation} translateZ(-512px)` }}
              />
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden className={styles.roomShade} />
      <div
        className={`${styles.panoramaControls} flex items-center gap-1 rounded-full bg-black/80 px-1 text-white`}
      >
        <button type="button" className={control} aria-label="Look left" onClick={() => turn(-1)}>
          <ChevronLeft size={20} />
        </button>
        <div className="relative flex min-h-11 w-[7.25rem] min-w-0 flex-col justify-center px-1 text-center">
          <span className="flex items-center justify-center gap-1 text-[11px] text-white/85">
            <MoveHorizontal size={13} aria-hidden /> Drag to look
          </span>
          <span aria-live="polite" className="block text-sm font-semibold">
            {corner?.stop ? (
              <RoomLaunchLink
                stop={corner.stop}
                aria-label={`Visit the ${corner.name.toLowerCase()} in the walkthrough`}
                className="inline-flex items-center gap-1 underline underline-offset-2 before:absolute before:inset-0"
              >
                {corner.name}
                <ArrowUpRight size={13} aria-hidden />
              </RoomLaunchLink>
            ) : (
              (corner?.name ?? 'Room view')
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
