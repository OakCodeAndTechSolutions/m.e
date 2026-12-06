'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './selected-work.module.css';

export function ProjectStage({
  labelledBy,
  children,
}: {
  labelledBy: string;
  children: ReactNode;
}) {
  const chapter = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = chapter.current;
    const surface = stage.current;
    if (!section || !surface) return;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const header = document.querySelector('body header');
    const caption = surface.querySelector<HTMLElement>('[data-project-caption]');
    const supportsScroll = CSS.supports('animation-timeline: view()');

    function fit() {
      if (!section || !surface) return;
      const top = (header?.getBoundingClientRect().height ?? 64) + 12;
      const viewport = section
        .closest('[data-house-journey]')
        ?.querySelector<HTMLElement>('[data-house-mode]');
      const available = (viewport?.clientHeight || window.innerHeight) - top - 16;
      section.style.setProperty('--stage-top', `${top}px`);
      section.style.setProperty('--stage-space', `${available}px`);
      const scene = caption?.parentElement;
      const gap = scene ? parseFloat(getComputedStyle(scene).rowGap) || 0 : 0;
      const art = available - (caption?.offsetHeight ?? 250) - gap;
      const fits = art >= Math.max(180, Math.min(220, available * 0.34));
      section.style.setProperty('--stage-art', `${Math.max(0, art)}px`);
      // Pin only a complete, readable scene. Enlarged text and short screens use normal flow.
      const pin = String(supportsScroll && motion.matches && fits);
      if (section.dataset.pin !== pin) section.dataset.pin = pin;
    }

    const observer = new ResizeObserver(fit);
    observer.observe(surface);
    if (caption) observer.observe(caption);
    if (header) observer.observe(header);
    window.addEventListener('resize', fit);
    motion.addEventListener('change', fit);
    fit();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fit);
      motion.removeEventListener('change', fit);
    };
  }, []);

  return (
    <article
      ref={chapter}
      aria-labelledby={labelledBy}
      className={styles.chapter}
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse') return;
        const rect = event.currentTarget.getBoundingClientRect();
        const frame = event.currentTarget.firstElementChild?.getBoundingClientRect() ?? rect;
        event.currentTarget.style.setProperty(
          '--look-x',
          `${Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5)) * 7}deg`
        );
        event.currentTarget.style.setProperty(
          '--look-y',
          `${Math.max(-0.5, Math.min(0.5, (event.clientY - frame.top) / frame.height - 0.5)) * -5}deg`
        );
      }}
      onPointerLeave={(event) => {
        event.currentTarget.style.setProperty('--look-x', '0deg');
        event.currentTarget.style.setProperty('--look-y', '0deg');
      }}
    >
      <div ref={stage} className={styles.stage}>
        {children}
      </div>
    </article>
  );
}
