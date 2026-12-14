import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { BASE_URL, ELECTRICAL_CREDENTIALS } from '@/lib/site';
import { contactHref } from '@/lib/contact-form';
import { ProjectPreview } from '@/components/sections/project-preview';
import { Button } from '@/components/ui/button';
import { categories, ProjectArchive, ProjectFilters } from '../../ProjectsGrid';

const filters = categories.filter(({ key }) => key !== 'all');
export const dynamicParams = false;

export function generateStaticParams() {
  return filters.map(({ key }) => ({ category: key }));
}

type PageProps = { params: Promise<{ category: string }> };

async function currentFilter(params: PageProps['params']) {
  const { category } = await params;
  return filters.find(({ key }) => key === category) ?? notFound();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { key, label } = await currentFilter(params);
  if (key === 'electrical') {
    return generateSeoMetadata({
      title: 'Electrical Trade Experience in Melbourne | Ricky Oakley',
      description:
        'Ricky Oakley’s experience as an A-Grade electrician across Melbourne homes, commercial fit-outs and industrial sites, from appliance circuits to three-phase power.',
      canonical: `${BASE_URL}/projects/filter/electrical`,
    });
  }
  return generateSeoMetadata({
    title: `${label} | Ricky Oakley’s Portfolio`,
    description: `Explore ${label.toLowerCase()} in Ricky Oakley’s Melbourne portfolio.`,
    canonical: `${BASE_URL}/projects`,
  });
}

const tradeExperience = [
  {
    area: 'Residential',
    title: 'Appliance circuits and fault finding',
    detail:
      'In houses and apartments I install lighting, power points and dedicated appliance circuits. For a replacement oven or cooktop, the first question is what the existing circuit can supply. For a circuit that keeps tripping, I ask what was running when the power went out. That gives the fault-finding visit a starting point.',
  },
  {
    area: 'Commercial',
    title: 'Fitting out a working tenancy',
    detail:
      'I work on lighting and power for shops and offices. The position of counters, workstations and equipment determines where outlets and lighting need to go. In CBD buildings I also coordinate access to shared switchboards and agree a shutdown window with building management before the visit.',
  },
  {
    area: 'Industrial',
    title: 'Maintenance and three-phase supplies',
    detail:
      'My industrial work includes electrical maintenance and three-phase power for workshops and equipment. When a machine is being added or replaced, I ask for its rating, its location and the available shutdown time. I check the existing supply before scoping changes.',
  },
];

export default async function WorkCategoryPage({ params }: PageProps) {
  const { key, label } = await currentFilter(params);
  return (
    <section id="project-index" className="container scroll-mt-20 py-8 sm:py-16">
      <Link href="/projects" className="text-sm text-muted-foreground underline underline-offset-4">
        Portfolio
      </Link>
      <h1 className="display-xl mb-6 mt-3 font-display font-bold">{label}</h1>
      <ProjectFilters category={key} />
      {key === 'electrical' && (
        <div className="mt-8 sm:mt-12">
          <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-12">
            <div>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                My trade experience
              </h2>
              <p className="mt-3 text-muted-foreground">
                I’m Ricky Oakley, an A-Grade electrician and registered electrical contractor. I’ve
                worked in Melbourne homes, on commercial fit-outs and on industrial sites.
              </p>
              <p className="mt-2 text-sm font-medium">{ELECTRICAL_CREDENTIALS}</p>
              <Button asChild className="mt-5">
                <Link href={contactHref('electrical')}>
                  Request an electrical quote <ArrowRight aria-hidden size={16} />
                </Link>
              </Button>
            </div>
            <ProjectPreview slug="interactive-house" />
          </div>
          <div className="my-6 divide-y border-y">
            {tradeExperience.map(({ area, title, detail }) => (
              <section
                key={area}
                className="py-5 sm:grid sm:grid-cols-[minmax(12rem,0.8fr)_1.5fr] sm:gap-6 sm:py-7"
              >
                <div>
                  <p className="mb-1 text-sm font-semibold text-primary">{area}</p>
                  <h3 className="font-display text-xl font-semibold">{title}</h3>
                </div>
                <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground sm:mt-0">
                  {detail}
                </p>
              </section>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/services/electrician-melbourne"
              className="inline-flex min-h-11 items-center gap-2 font-medium text-primary hover:underline"
            >
              Melbourne electrical services <ArrowRight aria-hidden size={16} />
            </Link>
            <Link
              href="/services/electrician-melbourne-cbd"
              className="inline-flex min-h-11 items-center gap-2 font-medium text-primary hover:underline"
            >
              Apartment and CBD work <ArrowRight aria-hidden size={16} />
            </Link>
          </div>
        </div>
      )}
      <div className="mt-8 empty:hidden">
        <ProjectArchive category={key} />
      </div>
    </section>
  );
}
