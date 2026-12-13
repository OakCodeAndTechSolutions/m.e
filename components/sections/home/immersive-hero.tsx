import Link from 'next/link';
import { ArrowDown, Scan } from 'lucide-react';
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
          <p className={styles.identity}>Ricky Oakley, Melbourne</p>
          <h1 id="home-heading" className={styles.headline}>
            <span className={styles.qualification}>A-Grade</span>{' '}
            <span className={styles.headlineLine}>
              <span>Electrician.</span>
            </span>{' '}
            <span className={styles.headlineLine}>
              <span className={styles.digital}>Developer.</span>
            </span>
          </h1>
          <p className={styles.lead}>
            My <Link href="/projects/filter/electrical">electrical work</Link> spans homes,
            commercial fit-outs and industrial sites. I also build{' '}
            <Link href="/services/web-developer-melbourne">websites</Link>,{' '}
            <Link href="/services/app-development-melbourne">software</Link> and connected hardware.
          </p>
          <div className={styles.actions}>
            <Link href="#selected-work" className={styles.primaryAction}>
              View selected work <ArrowDown size={16} aria-hidden />
            </Link>
            <RoomLaunchLink id="explore" data-room-enter className={styles.secondaryAction}>
              Explore the house
            </RoomLaunchLink>
          </div>
        </div>
      </div>
    </section>
  );
}
