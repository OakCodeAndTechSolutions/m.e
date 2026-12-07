import Image from 'next/image';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import styles from './switchboard-view.module.css';

export default function SwitchboardView() {
  return (
    <section
      id="switchboard-view"
      className={styles.section}
      aria-labelledby="switchboard-view-title"
    >
      <h2 id="switchboard-view-title" className="sr-only">
        Inside the switchboard
      </h2>
      <div className={styles.stage}>
        <div className={styles.picture}>
          <picture>
            <source
              media="(orientation: portrait) and (max-width: 1023px)"
              srcSet="/images/room-panorama/open-switchboard-portrait.webp"
            />
            <Image
              src="/images/room-panorama/open-switchboard.webp"
              alt="The house switchboard with its door open and inner cover removed, showing the circuit breakers, terminal bars and dressed wiring."
              fill
              unoptimized
              sizes="100vw"
              className={styles.image}
            />
          </picture>
        </div>
        <RoomLaunchLink stop="wired-home" className={styles.inspect}>
          Inspect switchboard
        </RoomLaunchLink>
      </div>
    </section>
  );
}
