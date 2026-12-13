import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import { houseScrollStops } from '@/lib/house-scroll-route';
import { featuredProjects } from '@/lib/portfolio-projects';
import { FilmStill } from './film-still';
import { ProjectStage } from './project-stage';
import styles from './film.module.css';

/** The camera stops where the featured projects are on display, in page order. */
const stops = houseScrollStops.filter((stop) => stop.project);

export default function SelectedWork() {
  return (
    <section id="selected-work" aria-labelledby="selected-work-heading" className={styles.work}>
      <div
        data-film-intro
        data-film-chapter="intro"
        className={`${styles.chapter} ${styles.intro}`}
      >
        <div className={styles.stage} data-film-stage>
          <div className={styles.still}>
            <FilmStill stop="lit-house" imageClassName={styles.cover} />
          </div>
          <div className={styles.copy} data-film-copy>
            <h2 id="selected-work-heading" className={styles.chapterTitle}>
              Selected work
            </h2>
            <article className={styles.trade} aria-labelledby="home-trade-title">
              <p className={styles.category}>A-Grade electrician</p>
              <h3 id="home-trade-title">My electrical work</h3>
              <p className={styles.summary}>
                Residential, commercial and industrial installations, repairs and maintenance.
              </p>
              <Link href="/projects/filter/electrical" className={styles.textLink}>
                View my trade experience <ArrowRight size={16} aria-hidden />
              </Link>
            </article>
            <nav className={styles.workLinks} aria-label="Browse projects">
              <Link href="/projects/filter/software" className={styles.textLink}>
                Software
              </Link>
              <Link href="/projects" className={styles.textLink}>
                View all work
              </Link>
            </nav>
          </div>
        </div>
      </div>

      {featuredProjects.map((project, index) => {
        const titleId = 'home-' + project.slug;
        const stop = stops[index];
        return (
          <ProjectStage key={project.slug} labelledBy={titleId}>
            <Link
              href={'/projects/' + project.slug}
              className={styles.scene}
              aria-labelledby={titleId}
              aria-describedby={titleId + '-summary'}
            >
              <div className={styles.still}>
                <FilmStill stop={stop.id} imageClassName={styles.cover} />
              </div>
              <div className={styles.copy} data-film-copy>
                <div className={styles.thumbnail}>
                  <Image
                    src={project.image.src}
                    alt={project.image.alt}
                    width={project.image.width}
                    height={project.image.height}
                    unoptimized
                  />
                </div>
                <div className={styles.projectHeading}>
                  <p className={styles.category}>{project.category}</p>
                  <h3 id={titleId}>{project.title}</h3>
                </div>
                <p id={titleId + '-summary'} className={styles.summary}>
                  {project.summary}
                </p>
                <div className={styles.projectFoot}>
                  <p className={styles.technology}>{project.technology.join(' · ')}</p>
                  <span className={styles.readLink}>
                    Read the build <ArrowRight size={16} aria-hidden />
                  </span>
                </div>
              </div>
            </Link>
            <RoomLaunchLink
              stop={stop.exhibit}
              className={styles.visitLink}
              aria-label={`Explore the house from the ${stop.location.toLowerCase()}`}
            >
              <span>{stop.location}</span>
              <span className={styles.visitAction}>Explore in 3D</span>
            </RoomLaunchLink>
          </ProjectStage>
        );
      })}
    </section>
  );
}
