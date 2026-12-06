import Image from 'next/image';
import Link from 'next/link';
import { featuredProjects } from '@/lib/portfolio-projects';
import { ProjectStage } from './project-stage';
import { ProjectSurface } from './project-surface';
import styles from './selected-work.module.css';

export default function SelectedWork() {
  return (
    <section id="selected-work" aria-labelledby="selected-work-heading" className={styles.work}>
      <div className={`container ${styles.workIntro}`}>
        <header className={styles.header}>
          <h2 id="selected-work-heading">Selected work</h2>
          <div className={styles.navigation}>
            <Link href="/projects/filter/software">Software</Link>
            <Link href="/projects">View all work</Link>
          </div>
        </header>
        <article className={styles.trade} aria-labelledby="home-trade-title">
          <div>
            <p className={styles.category}>A-Grade electrician</p>
            <h3 id="home-trade-title">My electrical work</h3>
            <p className={styles.tradeScope}>
              Residential, commercial and industrial installations, repairs and maintenance.
            </p>
          </div>
          <Link href="/projects/filter/electrical">View my trade experience</Link>
        </article>
      </div>

      <div className={styles.features}>
        {featuredProjects.map((project, index) => {
          const titleId = 'home-' + project.slug;
          return (
            <ProjectStage key={project.slug} labelledBy={titleId}>
              <Link
                href={'/projects/' + project.slug}
                className={styles.scene}
                aria-labelledby={titleId}
                aria-describedby={titleId + '-summary'}
              >
                <div className={styles.artboard}>
                  <div className={styles.projectWord} aria-hidden>
                    {['Smythy', 'Perri', 'ZegaMame'][index]}
                  </div>
                  <div className={styles.screen}>
                    <ProjectSurface>
                      <Image
                        src={project.image.src}
                        alt={project.image.alt}
                        width={project.image.width}
                        height={project.image.height}
                        unoptimized
                        className={styles.screenImage}
                      />
                    </ProjectSurface>
                  </div>
                  {project.walkthroughImage && (
                    <div className={styles.secondScreen} aria-hidden>
                      <Image
                        src={project.walkthroughImage.src}
                        alt=""
                        width={project.walkthroughImage.width}
                        height={project.walkthroughImage.height}
                        unoptimized
                      />
                    </div>
                  )}
                </div>
                <div className={styles.caption} data-project-caption>
                  <div>
                    <p className={styles.category}>{project.category}</p>
                    <h3 id={titleId}>{project.title}</h3>
                    <p id={titleId + '-summary'} className={styles.summary}>
                      {project.summary}
                    </p>
                  </div>
                  <div className={styles.projectFoot}>
                    <p className={styles.technology}>{project.technology.join(' · ')}</p>
                    <span className={styles.readLink}>Read the build</span>
                  </div>
                </div>
              </Link>
            </ProjectStage>
          );
        })}
      </div>
    </section>
  );
}
