import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { featuredProjects } from '@/lib/portfolio-projects';
import { cn } from '@/lib/utils';

export default function SelectedWork() {
  // The room already has the first screen. Lead the gallery with the other work.
  const projects = [
    ...featuredProjects.filter((project) => project.slug !== 'wired-home'),
    ...featuredProjects.filter((project) => project.slug === 'wired-home'),
  ];
  return (
    <section
      id="selected-work"
      aria-labelledby="selected-work-heading"
      className="bg-background py-9 sm:py-16 lg:py-20"
    >
      <div className="container">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:mb-8">
          <h2
            id="selected-work-heading"
            className="font-display text-[clamp(1.8rem,7vw,3rem)] font-semibold leading-none tracking-[-0.05em]"
          >
            Selected work
          </h2>
          <div className="flex flex-wrap items-center gap-x-5">
            <Link
              href="/projects/filter/electrical"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
            >
              Electrical work
            </Link>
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
        <div className="grid gap-5 sm:grid-cols-2 lg:gap-6">
          {projects.map((project, index) => (
            <Link
              href={`/projects/${project.slug}`}
              key={project.slug}
              className={cn(
                'group relative flex h-full overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:flex-col',
                index === 0 && 'flex-col'
              )}
            >
              <div
                className={cn(
                  'relative shrink-0 overflow-hidden border-border bg-surface-2 sm:aspect-video sm:w-auto sm:border-b sm:border-r-0',
                  index === 0 ? 'aspect-video border-b' : 'w-[26%] border-r'
                )}
              >
                <Image
                  src={project.image.src}
                  alt=""
                  fill
                  sizes={`(min-width: 1280px) 610px, (min-width: 640px) 48vw, ${index === 0 ? '92vw' : '26vw'}`}
                  className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.035]"
                />
              </div>
              <div className="flex min-w-0 flex-1 items-start justify-between gap-2 p-3.5 sm:gap-4 sm:p-6">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-primary sm:text-sm">
                    {project.category}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-semibold leading-tight tracking-[-0.03em] sm:text-2xl">
                    {project.title}
                  </h3>
                  <p
                    className={cn(
                      'mt-2 max-w-[54ch] text-sm leading-relaxed text-muted-foreground',
                      index > 0 && 'hidden min-[390px]:block'
                    )}
                  >
                    {project.summary}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-border p-1.5 transition-colors group-hover:border-primary/40 group-hover:text-primary sm:p-2">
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
