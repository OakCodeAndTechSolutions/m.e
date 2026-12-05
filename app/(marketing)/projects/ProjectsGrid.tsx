'use client';

import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { projects, type Project } from '@/lib/data';
import { operatedSites } from '@/lib/operated-sites';
import { featuredProjects } from '@/lib/portfolio-projects';
import { cn } from '@/lib/utils';

const categories = [
  { key: 'all', label: 'All' },
  { key: 'web', label: 'Web and apps' },
  { key: 'electrical', label: 'Electrical' },
  { key: 'iot', label: 'Hardware' },
] as const;

type Category = (typeof categories)[number]['key'];

const curatedTitles = new Set([
  'Electrician Management App',
  'Perri Electrics',
  'ZegaMame Pokedex',
  ...operatedSites.map((site) => site.name),
]);
const additionalProjects = projects.filter((project) => !curatedTitles.has(project.title));
const includesPublications = (category: Category) => category === 'all' || category === 'web';
const matchesCategory = (category: Category, key: Project['category']) =>
  category === 'all' || category === key;

function projectCount(category: Category) {
  return (
    additionalProjects.filter((project) => matchesCategory(category, project.category)).length +
    featuredProjects.filter((project) => matchesCategory(category, project.categoryKey)).length +
    Number(includesPublications(category))
  );
}

const archiveCard = 'flex h-full min-w-0 flex-col rounded-xl border bg-card p-4 sm:p-6';
const archiveLink =
  'inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

function ArchiveProject({ project }: { project: Project }) {
  return (
    <article className={archiveCard}>
      <h3 className="text-xl font-bold">{project.title}</h3>
      <p className="mt-2 flex-1 text-sm text-muted-foreground">{project.description}</p>
      <p className="my-4 text-xs text-muted-foreground">{project.technologies.join(' · ')}</p>
      <div className="flex flex-wrap gap-x-5">
        {project.links.map((link) =>
          link.url === '#' ? (
            <span key={link.label} className="py-2 text-sm font-medium text-muted-foreground">
              {link.label}
            </span>
          ) : (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel={link.nofollow ? 'noopener noreferrer nofollow' : 'noopener noreferrer'}
              className={archiveLink}
            >
              {link.label}
              <ArrowUpRight aria-hidden className="h-4 w-4" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )
        )}
      </div>
    </article>
  );
}

export function ProjectArchive({ category = 'all' }: { category?: Category }) {
  const archive = additionalProjects.filter((project) =>
    matchesCategory(category, project.category)
  );
  const selected = featuredProjects.filter((project) =>
    matchesCategory(category, project.categoryKey)
  );
  const count = projectCount(category);
  const activeCategory = categories.find(({ key }) => key === category)?.label;

  return (
    <>
      <nav aria-label="Filter projects" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {categories.map(({ key, label }) => (
          <Link
            key={key}
            href={
              key === 'all' ? '/projects#project-index' : `/projects?category=${key}#project-index`
            }
            scroll={false}
            aria-current={category === key ? 'true' : undefined}
            className={cn(
              'inline-flex min-h-11 min-w-0 items-center justify-between gap-1 rounded-lg border px-3 py-2 text-left text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:justify-center sm:gap-2 sm:px-4',
              category === key
                ? 'border-primary bg-primary text-primary-foreground'
                : 'bg-card hover:border-primary/55'
            )}
          >
            <span>{label}</span>
            <span
              aria-hidden
              className="rounded-full bg-black/5 px-1.5 text-xs tabular-nums dark:bg-white/10"
            >
              {projectCount(key)}
            </span>
          </Link>
        ))}
      </nav>
      <p role="status" className="mb-4 mt-3 text-sm text-muted-foreground">
        {count} {count === 1 ? 'project' : 'projects'}
        {category !== 'all' && ` · ${activeCategory}`}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {selected.map((project) => (
          <article key={project.slug} className={archiveCard}>
            <h3 className="text-xl font-bold">{project.title}</h3>
            <p className="mt-2 flex-1 text-sm text-muted-foreground">{project.summary}</p>
            <Link
              href={`/projects/${project.slug}`}
              aria-label={`Read the project story for ${project.title}`}
              className={`mt-3 ${archiveLink}`}
            >
              Read the project story <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </article>
        ))}
        {archive.map((project) => (
          <ArchiveProject key={project.title} project={project} />
        ))}
        {includesPublications(category) && (
          <article className={archiveCard}>
            <h3 className="text-xl font-bold">Australian directories and guides</h3>
            <p className="mt-2 flex-1 text-sm text-muted-foreground">
              A collection of {operatedSites.length} independent publications I built and maintain,
              from Op Shops Hub to the Granny Flat Guide.
            </p>
            <Link href="/publications" className={`mt-3 ${archiveLink}`}>
              View the collection <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </article>
        )}
      </div>
    </>
  );
}

export function ProjectsGrid() {
  const categoryParam = useSearchParams().get('category');
  const category = categories.find(({ key }) => key === categoryParam)?.key ?? 'all';

  return <ProjectArchive category={category} />;
}
