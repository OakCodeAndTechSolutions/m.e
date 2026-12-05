import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { FeaturedProject } from '@/lib/portfolio-projects';

export function FeaturedProjectCard({ project }: { project: FeaturedProject }) {
  return (
    <article className="group h-full min-w-0">
      <Link
        href={`/projects/${project.slug}`}
        className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-primary/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
          <Image
            src={project.image.src}
            alt=""
            fill
            sizes="(min-width: 1280px) 610px, (min-width: 768px) 48vw, 90vw"
            className="object-cover object-top transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start p-4 sm:p-5">
          <p className="mb-1.5 text-sm font-semibold text-primary">{project.category}</p>
          <h2 className="text-balance font-display text-xl font-bold sm:text-2xl">
            {project.title}
          </h2>
          <p className="mb-3 mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {project.summary}
          </p>
          <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-primary">
            Read the project story <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
          </span>
        </div>
      </Link>
    </article>
  );
}
