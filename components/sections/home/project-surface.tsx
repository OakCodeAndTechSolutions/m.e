'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './selected-work.module.css';

export function ProjectSurface({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = root.current;
    const surface = canvas.current;
    if (!element || !surface) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let generation = 0;
    let dispose: (() => void) | undefined;
    let visible = false;
    async function start() {
      const version = ++generation;
      dispose?.();
      dispose = undefined;
      delete element!.dataset.lens;
      if (media.matches || !visible) return;
      const { mountProjectSurface } = await import('./project-surface-renderer');
      if (version !== generation || media.matches || !visible) return;
      dispose = mountProjectSurface(element!, surface!);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        void start();
      },
      { rootMargin: '100px' }
    );
    observer.observe(element);
    media.addEventListener('change', start);
    return () => {
      ++generation;
      observer.disconnect();
      media.removeEventListener('change', start);
      dispose?.();
    };
  }, []);

  return (
    <div ref={root} className={styles.surface}>
      {children}
      <canvas ref={canvas} aria-hidden className={styles.surfaceCanvas} />
    </div>
  );
}
