import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { Button } from '@/components/ui/button';
import { featuredProjects } from '@/lib/portfolio-projects';
import { BASE_URL } from '@/lib/site';
import { FeaturedProjectCard } from './FeaturedProjectCard';
import { ProjectArchive, ProjectFilters } from './ProjectsGrid';
import { ElectricalExperienceCard } from '@/components/sections/electrical-experience-card';

export const metadata: Metadata = generateSeoMetadata({
  title: 'Portfolio | Electrical Work, Software, Websites & Hardware',
  description:
    'Explore Ricky Oakley’s Melbourne electrical work, software projects, client websites and embedded hardware builds.',
  canonical: `${BASE_URL}/projects`,
});

const projectsSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Selected work by Ricky Oakley',
  url: `${BASE_URL}/projects`,
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'My electrical work',
      url: `${BASE_URL}/projects/filter/electrical`,
    },
    ...featuredProjects.map((project, index) => ({
      '@type': 'ListItem',
      position: index + 2,
      item: {
        '@type': 'CreativeWork',
        name: project.title,
        description: project.summary,
        url: `${BASE_URL}/projects/${project.slug}`,
      },
    })),
  ],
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
              My electrical trade experience, software, client websites and hardware builds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 min-[390px]:gap-3 lg:shrink-0">
            <Button asChild variant="outline" className="min-h-11 min-w-0 px-3 sm:px-4">
              <Link href="#project-index">
                More projects <ArrowDown aria-hidden className="ml-2 h-4 w-4 shrink-0" />
              </Link>
            </Button>
          </div>
        </div>
        <ProjectFilters />
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:gap-6">
          <ElectricalExperienceCard heading="h2" />
          {featuredProjects.map((project, index) => (
            <FeaturedProjectCard
              key={project.slug}
              project={project}
              wide={index === featuredProjects.length - 1 && index % 2 === 1}
            />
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
            More projects
          </h2>
          <ProjectArchive />
        </div>
      </section>
    </>
  );
}
