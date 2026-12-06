'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './immersive-journey.module.css';
import { HouseScrollBackdrop } from './house-scroll-backdrop';

export function ImmersiveJourney({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = root.current;
    const surface = canvas.current;
    if (!element || !surface) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cancelled = false;
    let generation = 0;
    let dispose: (() => void) | undefined;

    async function start() {
      const version = ++generation;
      dispose?.();
      dispose = undefined;
      delete element!.dataset.field;
      if (motion.matches || document.documentElement.classList.contains('room-playing')) return;
      const { mountJourneyField } = await import('./journey-field');
      if (cancelled || version !== generation || motion.matches) return;
      dispose = mountJourneyField(element!, surface!);
    }

    void start();
    motion.addEventListener('change', start);
    return () => {
      cancelled = true;
      dispose?.();
      motion.removeEventListener('change', start);
    };
  }, []);

  return (
    <div ref={root} className={styles.journey} data-house-journey>
      <HouseScrollBackdrop />
      <div className={styles.environment} aria-hidden>
        <div className={styles.viewport}>
          <canvas ref={canvas} className={styles.field} />
          <div className={styles.vignette} />
        </div>
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
