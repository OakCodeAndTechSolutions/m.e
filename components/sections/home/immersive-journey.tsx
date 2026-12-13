import type { ReactNode } from 'react';
import { HouseScrollBackdrop } from './house-scroll-backdrop';
import styles from './film.module.css';

/** The house is filmed in the evening, so everything placed on it uses the dark palette. */
export function ImmersiveJourney({ children }: { children: ReactNode }) {
  return (
    <div className={`dark ${styles.journey}`} data-house-journey data-house-stop="Switchboard">
      <HouseScrollBackdrop />
      <div className={styles.chapters}>{children}</div>
    </div>
  );
}
