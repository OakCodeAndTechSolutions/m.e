import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { featuredProjects } from '@/lib/portfolio-projects';
import { ElectricalExperienceCard } from '@/components/sections/electrical-experience-card';
import styles from './room-panorama.module.css';

export default function SelectedWork() {
  return (
    <section
      id="selected-work"
      aria-labelledby="selected-work-heading"
      className={`${styles.workSection} bg-background py-9 sm:py-16 lg:py-20`}
    >
      <div className="container">
        <div className={styles.workHeader}>
          <h2 id="selected-work-heading" className={styles.workTitle}>
            Selected work
          </h2>
          <div className={styles.workNav}>
            <Link
              href="/projects/filter/software"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
            >
              Software
            </Link>
            <Link
              href="/projects"
              className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View all work
              <ArrowRight size={17} aria-hidden />
            </Link>
          </div>
        </div>
        <div className={styles.workGrid}>
          <ElectricalExperienceCard heading="h3" />
          {featuredProjects.map((project) => (
            <Link
              href={`/projects/${project.slug}`}
              key={project.slug}
              className={`${styles.project} group rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ring`}
            >
              <div className={styles.projectMedia}>
                <div className={styles.projectImagePlane}>
                  <Image
                    src={project.image.src}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 720px, (min-width: 1024px) 58vw, 92vw"
                    className={styles.projectImage}
                  />
                </div>
              </div>
              <div className={styles.projectDetails}>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-primary sm:text-sm">
                    {project.category}
                  </p>
                  <h3 className={styles.projectTitle}>{project.title}</h3>
                  <p className="mt-3 max-w-[48ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {project.summary}
                  </p>
                </div>
                <span className={styles.projectArrow}>
                  <ArrowUpRight size={18} aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
