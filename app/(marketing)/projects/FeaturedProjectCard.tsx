import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { FeaturedProject } from '@/lib/portfolio-projects';
import { cn } from '@/lib/utils';

export function FeaturedProjectCard({
  project,
  lead = false,
}: {
  project: FeaturedProject;
  lead?: boolean;
}) {
  return (
    <article className={cn('group h-full min-w-0', lead && 'md:col-span-3')}>
      <Link
        href={`/projects/${project.slug}`}
        className={cn(
          'flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-primary/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          lead && 'border-[#344238] bg-[#17221d] text-[#f7f2e9] md:grid md:grid-cols-[1.55fr_1fr]'
        )}
      >
        <div
          className={cn(
            'relative aspect-[16/10] overflow-hidden bg-surface-2',
            lead && 'aspect-[16/9] md:aspect-auto md:min-h-72'
          )}
        >
          <Image
            src={project.image.src}
            alt=""
            fill
            sizes={
              lead
                ? '(min-width: 1280px) 725px, (min-width: 768px) 56vw, 90vw'
                : '(min-width: 1280px) 392px, (min-width: 768px) 30vw, 90vw'
            }
            preload={lead}
            className={cn(
              'object-cover object-top transition-transform duration-500 motion-safe:group-hover:scale-[1.03]',
              lead && 'object-center'
            )}
          />
        </div>
        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col items-start p-4 sm:p-5',
            lead && 'justify-center sm:p-8 lg:p-10'
          )}
        >
          <p className={cn('mb-1.5 text-sm font-semibold text-primary', lead && 'text-[#f4cc98]')}>
            {project.category}
          </p>
          <h2
            className={cn(
              'text-balance font-display text-xl font-bold sm:text-2xl',
              lead && 'sm:text-4xl'
            )}
          >
            {project.title}
          </h2>
          <p
            className={cn(
              'mb-3 mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base',
              lead && 'text-[#e0e4db]'
            )}
          >
            {project.summary}
          </p>
          <span
            className={cn(
              'mt-auto inline-flex items-center gap-2 text-sm font-semibold text-primary',
              lead && 'mt-2 text-[#f4cc98]'
            )}
          >
            Read the project story <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
          </span>
        </div>
      </Link>
    </article>
  );
}
