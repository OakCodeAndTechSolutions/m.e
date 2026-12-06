import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import { RoomPanorama } from './room-panorama';
import styles from './room-panorama.module.css';

export default function ImmersiveHero() {
  return (
    <section
      id="immersive-hero"
      className={`${styles.hero} bg-background text-foreground`}
      aria-labelledby="home-heading"
    >
      <RoomPanorama />
      <div className={`container ${styles.heroContent}`}>
        <p className={styles.identity}>
          Ricky Oakley{' '}
          <span className="mx-1.5" aria-hidden>
            ·
          </span>{' '}
          Melbourne
        </p>
        <h1 id="home-heading" className={styles.headline}>
          <span className={styles.qualification}>A-Grade</span>{' '}
          <span className={styles.headlineLine}>Electrician.</span>{' '}
          <span className={`${styles.headlineLine} ${styles.digitalLine}`}>Developer.</span>
        </h1>
        <div className={styles.heroDetails}>
          <p className="max-w-[32rem] text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            My{' '}
            <Link
              href="/projects/filter/electrical"
              className="text-foreground underline decoration-primary/65 underline-offset-4 hover:text-primary"
            >
              electrical work
            </Link>{' '}
            spans homes, commercial fit-outs and industrial sites across Melbourne. I also build{' '}
            <Link
              href="/services/web-developer-melbourne"
              className="text-foreground underline decoration-primary/65 underline-offset-4 hover:text-primary"
            >
              websites
            </Link>
            ,{' '}
            <Link
              href="/services/app-development-melbourne"
              className="text-foreground underline decoration-primary/65 underline-offset-4 hover:text-primary"
            >
              software
            </Link>{' '}
            and connected hardware.
          </p>
          <div className={styles.heroActions}>
            <Link
              href="#selected-work"
              className={`${styles.primaryAction} inline-flex min-h-12 items-center justify-center gap-3 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90`}
            >
              View selected work
              <ArrowDown size={16} aria-hidden />
            </Link>
            <RoomLaunchLink
              id="explore"
              data-room-enter
              className="inline-flex min-h-12 scroll-mt-20 items-center justify-center gap-2 rounded-md border border-foreground/35 bg-background/90 px-5 py-3 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
            >
              Explore the house
              <ArrowUpRight size={16} className="hidden min-[370px]:block" aria-hidden />
            </RoomLaunchLink>
          </div>
        </div>
      </div>
    </section>
  );
}
