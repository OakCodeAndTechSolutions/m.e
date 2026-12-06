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
    const supportsScroll = CSS.supports('animation-timeline: view()');

    function fit() {
      if (!section || !surface) return;
      const top = (header?.getBoundingClientRect().height ?? 64) + 12;
      const available = window.innerHeight - top - 16;
      section.style.setProperty('--stage-top', `${top}px`);
      section.style.setProperty('--stage-space', `${available}px`);
      // Pin only a complete, readable scene. Enlarged text and short screens use normal flow.
      const pin = String(supportsScroll && motion.matches && surface.offsetHeight <= available + 2);
      if (section.dataset.pin !== pin) section.dataset.pin = pin;
    }

    const observer = new ResizeObserver(fit);
    observer.observe(surface);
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
    <article ref={chapter} aria-labelledby={labelledBy} className={styles.chapter}>
      <div ref={stage} className={styles.stage}>
        {children}
      </div>
    </article>
  );
}
