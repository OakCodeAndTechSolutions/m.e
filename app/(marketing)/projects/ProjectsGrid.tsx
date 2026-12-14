import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { operatedPublications } from '@/lib/operated-sites';
import { archiveProjects, featuredProjects, type ArchiveProject } from '@/lib/portfolio-projects';
import { cn } from '@/lib/utils';

export const categories = [
  { key: 'all', label: 'All' },
  { key: 'electrical', label: 'Electrical work' },
  { key: 'software', label: 'Software' },
  { key: 'web', label: 'Websites' },
  { key: 'iot', label: 'Hardware' },
] as const;

type Category = (typeof categories)[number]['key'];

const includesPublications = (category: Category) => category === 'all' || category === 'web';
const archiveCard = 'flex h-full min-w-0 flex-col rounded-xl border bg-card p-4 sm:p-6';
const archiveLink =
  'inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

function ArchiveCard({ project }: { project: ArchiveProject }) {
  return (
    <article className={archiveCard}>
      <h3 className="text-xl font-bold">{project.title}</h3>
      <p className="mt-2 flex-1 text-sm text-muted-foreground">{project.summary}</p>
      <p className="my-4 text-xs text-muted-foreground">{project.technology.join(' · ')}</p>
      <div className="flex flex-wrap gap-x-5">
        {project.links.map((link) =>
          link.href === '#' ? (
            <span key={link.label} className="py-2 text-sm font-medium text-muted-foreground">
              {link.label}
            </span>
          ) : (
            <Link
              key={link.href}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={
                link.external
                  ? link.nofollow
                    ? 'noopener noreferrer nofollow'
                    : 'noopener noreferrer'
                  : undefined
              }
              className={archiveLink}
            >
              {link.label}
              {link.external && (
                <>
                  <ArrowUpRight aria-hidden className="h-4 w-4" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </>
              )}
            </Link>
          )
        )}
      </div>
    </article>
  );
}

export function ProjectFilters({ category = 'all' }: { category?: Category }) {
  return (
    <nav aria-label="Filter projects" className="flex flex-wrap gap-2">
      {categories.map(({ key, label }) => (
        <Link
          key={key}
          href={key === 'all' ? '/projects' : `/projects/filter/${key}`}
          aria-current={category === key ? 'page' : undefined}
          className={cn(
            'inline-flex min-h-11 min-w-0 items-center justify-between gap-1 rounded-lg border px-3 py-2 text-left text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:justify-center sm:gap-2 sm:px-4',
            category === key
              ? 'border-primary bg-primary text-primary-foreground'
              : 'bg-card hover:border-primary/55'
          )}
        >
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function ProjectArchive({ category = 'all' }: { category?: Category }) {
  const archive = archiveProjects.filter(
    (project) => category === 'all' || category === project.categoryKey
  );
  // On the unfiltered page these projects appear once in the featured grid above.
  const selected = featuredProjects.filter((project) => category === project.categoryKey);
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {selected.map((project) => (
        <article key={project.slug} className={archiveCard}>
          <Image
            src={project.image.src}
            alt={project.image.alt}
            width={project.image.width}
            height={project.image.height}
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
            className="mb-4 aspect-video w-full rounded-lg border object-cover object-top"
          />
          <h3 className="text-xl font-bold">{project.title}</h3>
          <p className="mt-2 flex-1 text-sm text-muted-foreground">{project.summary}</p>
          <div className="mt-3 flex flex-wrap gap-x-5">
            <Link
              href={`/projects/${project.slug}`}
              aria-label={`View project – ${project.title}`}
              className={archiveLink}
            >
              View project <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
            {project.links[0]?.external && (
              <a
                href={project.links[0].href}
                className={archiveLink}
                target="_blank"
                rel={
                  project.links[0].nofollow ? 'noopener noreferrer nofollow' : 'noopener noreferrer'
                }
              >
                {project.links[0].label} <ArrowUpRight aria-hidden className="h-4 w-4" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </div>
        </article>
      ))}
      {archive.map((project) => (
        <ArchiveCard key={project.slug} project={project} />
      ))}
      {includesPublications(category) && (
        <article className={archiveCard}>
          <h3 className="text-xl font-bold">Australian directories and guides</h3>
          <p className="mt-2 flex-1 text-sm text-muted-foreground">
            A collection of {operatedPublications.length} independent publications I built and
            maintain, from Op Shops Hub to the Granny Flat Guide.
          </p>
          <Link href="/publications" className={`mt-3 ${archiveLink}`}>
            View the collection <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </article>
      )}
    </div>
  );
}
