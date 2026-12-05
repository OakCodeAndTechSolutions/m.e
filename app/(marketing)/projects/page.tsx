import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Suspense } from 'react';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { Button } from '@/components/ui/button';
import { featuredProjects } from '@/lib/portfolio-projects';
import { BASE_URL } from '@/lib/site';
import { FeaturedProjectCard } from './FeaturedProjectCard';
import { ProjectArchive, ProjectsGrid } from './ProjectsGrid';

export const metadata: Metadata = generateSeoMetadata({
  title: 'Projects & Portfolio | Websites, Apps & Hardware Melbourne',
  description:
    'See Ricky Oakley’s projects, from an interactive wired home to trade software, client websites and embedded hardware.',
  canonical: `${BASE_URL}/projects`,
});

const projectsSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Selected work by Ricky Oakley',
  url: `${BASE_URL}/projects`,
  itemListElement: featuredProjects.map((project, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    item: {
      '@type': 'CreativeWork',
      name: project.title,
      description: project.summary,
      url: `${BASE_URL}/projects/${project.slug}`,
    },
  })),
};

export default function ProjectsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectsSchema) }}
      />
      <section className="container pb-12 pt-8 sm:pb-20 sm:pt-16" aria-labelledby="work-heading">
        <div className="mb-6 flex flex-col gap-4 sm:mb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 id="work-heading" className="display-xl font-display font-bold">
              Selected work
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Websites, web apps and hardware projects I’ve built. For installations and repairs,
              see my{' '}
              <Link href="/services/electrician-melbourne" className="text-foreground underline decoration-primary/65 underline-offset-4 hover:text-primary">
                electrical services
              </Link>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 min-[390px]:gap-3 lg:shrink-0">
            <Button asChild variant="outline" className="min-h-11 min-w-0 px-3 sm:px-4">
              <Link href="#project-index">
                Browse all work <ArrowDown aria-hidden className="ml-2 h-4 w-4 shrink-0" />
              </Link>
            </Button>
            <Button asChild variant="ghost" className="min-h-11 min-w-0 px-3 sm:px-4">
              <Link href="/#explore">
                Explore the house <ArrowUpRight aria-hidden className="ml-2 h-4 w-4 shrink-0" />
              </Link>
            </Button>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3 lg:gap-6">
          {featuredProjects.map((project, index) => (
            <FeaturedProjectCard key={project.slug} project={project} lead={index === 0} />
          ))}
        </div>
      </section>
      <section
        id="project-index"
        aria-labelledby="project-index-heading"
        className="border-t bg-surface-1 py-10 sm:py-16"
      >
        <div className="container">
          <h2 id="project-index-heading" className="display-md mb-4 font-display font-bold">
            All work
          </h2>
          <Suspense fallback={<ProjectArchive />}>
            <ProjectsGrid />
          </Suspense>
        </div>
      </section>
    </>
  );
}
