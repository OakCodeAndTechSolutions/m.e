import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { BASE_URL, ELECTRICAL_CREDENTIALS } from '@/lib/site';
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
  [
    'Residential installations and repairs',
    'In homes and apartments, I work on lighting, power points and appliance circuits. When a circuit keeps tripping, I trace the fault and check what the existing installation can support.',
  ],
  [
    'Commercial fit-outs',
    'My commercial work covers lighting and power for shops and offices. In Melbourne CBD buildings, that includes coordinating switchboard access and shutdown windows with building management.',
  ],
  [
    'Industrial electrical work',
    'On industrial sites, my work includes maintenance and three-phase power for workshops and equipment.',
  ],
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
        <div className="mt-8 max-w-3xl sm:mt-12">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">My trade experience</h2>
          <p className="mt-3 text-muted-foreground">
            I’m Ricky Oakley, an A-Grade electrician and registered electrical contractor.
            I’ve worked in Melbourne homes, on commercial fit-outs and on industrial sites.
          </p>
          <p className="mt-2 text-sm font-medium">{ELECTRICAL_CREDENTIALS}</p>
          <dl className="my-6 divide-y border-y">
            {tradeExperience.map(([title, description]) => (
              <div key={title} className="py-5 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-6">
                <dt className="font-semibold">{title}</dt>
                <dd className="mt-2 leading-relaxed text-muted-foreground sm:mt-0">
                  {description}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-x-6">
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
