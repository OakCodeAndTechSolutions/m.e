import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { featuredProjects } from '@/lib/portfolio-projects';
import { ProjectStage } from './project-stage';
import styles from './selected-work.module.css';

export default function SelectedWork() {
  return (
    <section id="selected-work" aria-labelledby="selected-work-heading" className={styles.work}>
      <div className="container">
        <header className={styles.header}>
          <h2 id="selected-work-heading">Selected work</h2>
          <div className={styles.navigation}>
            <Link href="/projects/filter/software">Software</Link>
            <Link href="/projects">
              View all work <ArrowRight size={16} aria-hidden />
            </Link>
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
          <Link href="/projects/filter/electrical">
            View my trade experience <ArrowUpRight size={17} aria-hidden />
          </Link>
        </article>
      </div>

      <div className={styles.features}>
        {featuredProjects.map((project) => {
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
                  <Image
                    src={project.image.src}
                    alt=""
                    fill
                    unoptimized
                    className={styles.ambient}
                    aria-hidden
                  />
                  <div className={styles.screen}>
                    <Image
                      src={project.image.src}
                      alt={project.image.alt}
                      width={project.image.width}
                      height={project.image.height}
                      unoptimized
                      className={styles.screenImage}
                    />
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
                <div className={styles.caption}>
                  <div>
                    <p className={styles.category}>{project.category}</p>
                    <h3 id={titleId}>{project.title}</h3>
                    <p id={titleId + '-summary'} className={styles.summary}>
                      {project.summary}
                    </p>
                  </div>
                  <span className={styles.readLink}>
                    Read the build <ArrowUpRight size={18} aria-hidden />
                  </span>
                </div>
              </Link>
            </ProjectStage>
          );
        })}
      </div>
    </section>
  );
}
