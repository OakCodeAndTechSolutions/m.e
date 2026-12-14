import Link from 'next/link';
import { Scan } from 'lucide-react';
import { ELECTRICAL_REGISTRATION } from '@/lib/site';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import { FilmStill } from './film-still';
import styles from './film.module.css';

export default function ImmersiveHero() {
  return (
    <section
      id="immersive-hero"
      data-film-chapter="opening"
      className={`${styles.chapter} ${styles.opening}`}
      aria-labelledby="home-heading"
    >
      <div className={styles.stage} data-film-stage>
        <RoomLaunchLink
          id="explore"
          stop="wired-home"
          className={styles.boardLaunch}
          aria-label="Inspect in 3D — switchboard and timber wall"
        >
          <div className={styles.still}>
            <FilmStill
              stop="last-light"
              alt="A closed switchboard on an unlined timber wall in the last sunlight of the day."
              priority
              imageClassName={styles.cover}
            />
          </div>
          <span className={styles.boardCue}>
            <Scan size={17} aria-hidden />
            Inspect in 3D
          </span>
        </RoomLaunchLink>
        <div className={styles.copy} data-film-copy>
          <p className={styles.identity}>
            Ricky Oakley &nbsp;·&nbsp; A-Grade electrician &nbsp;·&nbsp; REC{' '}
            {ELECTRICAL_REGISTRATION.contractor}
          </p>
          <h1 id="home-heading" className={styles.headline}>
            <span className={styles.headlineLine}>
              <span>Electrician.</span>
            </span>{' '}
            <span className={styles.headlineLine}>
              <span className={styles.digital}>Developer.</span>
            </span>
          </h1>
          <p className={styles.lead}>
            I wire homes and businesses across Melbourne. I also build websites and apps like
            Smythy, my toolkit for electricians.
          </p>
          <div className={styles.actions}>
            <Link href="/services/electrician-melbourne" className={styles.primaryAction}>
              Electrical services
            </Link>
            <Link href="/services/web-developer-melbourne" className={styles.secondaryAction}>
              Web development
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
