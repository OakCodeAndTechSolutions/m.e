'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './film.module.css';

/** One project beside the object that carries it in the house. */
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
    const copy = surface?.querySelector<HTMLElement>('[data-film-copy]');
    if (!section || !surface || !copy) return;
    const motion = window.matchMedia(
      '(prefers-reduced-motion: no-preference) and (forced-colors: none)'
    );
    const header = document.querySelector('body header');

    function fit() {
      const previous = section!.dataset.pin;
      let pin = 'false';
      if (motion.matches && !section!.closest('[data-film-flow], [data-film-failed]')) {
        // Always judge the held layout: the scrolling one is wider and would flip the answer.
        section!.dataset.pin = 'true';
        const top = copy!.firstElementChild!.getBoundingClientRect().top;
        const bottom = copy!.lastElementChild!.getBoundingClientRect().bottom;
        const clear = surface!.clientHeight - (header?.getBoundingClientRect().height ?? 64) - 20;
        // Hold only a complete, readable chapter. Enlarged text and very short screens scroll.
        pin = String(bottom - top <= clear);
      }
      if (previous !== pin || section!.dataset.pin !== pin) section!.dataset.pin = pin;
    }

    const observer = new ResizeObserver(fit);
    observer.observe(copy);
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
      data-film-chapter="project"
      className={`${styles.chapter} ${styles.project}`}
    >
      <div ref={stage} className={styles.stage} data-film-stage>
        {children}
      </div>
    </article>
  );
}
