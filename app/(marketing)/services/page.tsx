import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowRight, Blocks, Code2, PanelsTopLeft, Zap } from 'lucide-react';
import { getAllServiceSlugs, getServicePageData, type ServicePageData } from '@/lib/services';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/ui/page-hero';
import { ServiceLinkCard } from '@/components/services/service-link-card';
import { BASE_URL, ELECTRICAL_CREDENTIALS } from '@/lib/site';

export const metadata: Metadata = generateSeoMetadata({
  title: 'Services | Electrical & Digital Melbourne | OakCodeAndTechSolutions',
  description:
    'Electrical, web, apps, IoT, cybersecurity, marketing, and CAD in Melbourne. Licensed A-Grade electrician and developer. View all services.',
  canonical: `${BASE_URL}/services`,
});

const groups = [
  {
    category: 'electrical',
    id: 'electrical',
    label: 'Electrical',
    heading: 'Electrical',
    icon: Zap,
  },
  {
    category: 'web-dev',
    id: 'websites',
    label: 'Websites',
    heading: 'Websites',
    icon: PanelsTopLeft,
  },
  { category: 'app-dev', id: 'apps', label: 'Apps', heading: 'Apps and software', icon: Code2 },
  {
    category: 'other',
    id: 'other-services',
    label: 'Other services',
    heading: 'Marketing, security, hardware and design',
    icon: Blocks,
  },
] as const satisfies Array<{
  category: ServicePageData['category'];
  id: string;
  label: string;
  heading: string;
  icon: typeof Zap;
}>;

export default function ServicesIndexPage() {
  const services = getAllServiceSlugs()
    .map(getServicePageData)
    .filter((service) => service !== null);
  const breadcrumbItems = [
    { name: 'Home', url: BASE_URL },
    { name: 'Services', url: `${BASE_URL}/services` },
  ];

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'OakCodeAndTechSolutions Services',
    description:
      'Electrical, web, apps, cybersecurity, marketing, and related services in Melbourne.',
    numberOfItems: services.length,
    itemListElement: services.map(({ slug, title }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Service',
        name: title.split('|')[0].trim(),
        url: `${BASE_URL}/services/${slug}`,
      },
    })),
  };

  return (
    <>
      <Breadcrumbs items={breadcrumbItems} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <PageHero
        title="Services"
        description="Electrical work, websites and software for Melbourne homes and businesses."
      >
        <nav
          aria-label="Jump to service category"
          className="mt-5 grid max-w-3xl grid-cols-2 gap-2 sm:mt-7 sm:grid-cols-4"
        >
          {groups.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              className="flex min-h-12 min-w-0 items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-sm font-medium leading-snug hover:border-primary/60 sm:px-3"
            >
              <Icon size={16} className="shrink-0 text-primary" aria-hidden />
              <span className="flex-1">{label}</span>
              <ArrowDown
                size={14}
                className="hidden shrink-0 text-muted-foreground sm:block"
                aria-hidden
              />
            </a>
          ))}
        </nav>
      </PageHero>
      <div className="container">
        {groups.map(({ category, id, heading }) => {
          const entries = services.filter((entry) => entry.category === category);
          if (entries.length === 0) return null;
          return (
            <section
              key={id}
              id={id}
              aria-labelledby={`${id}-title`}
              className="border-b border-border py-7 sm:py-10 lg:py-12"
            >
              <h2
                id={`${id}-title`}
                className="mb-3 font-display text-2xl font-semibold tracking-tight sm:mb-5 sm:text-3xl"
              >
                {heading}
              </h2>
              {category === 'electrical' && (
                <p className="mb-3 text-sm text-muted-foreground">{ELECTRICAL_CREDENTIALS}</p>
              )}
              <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
                {entries.map((entry) => (
                  <li key={entry.slug}>
                    <ServiceLinkCard
                      href={`/services/${entry.slug}`}
                      title={entry.title.split('|')[0].trim()}
                      description={entry.description}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        <section
          aria-labelledby="services-enquiry-title"
          className="my-7 flex flex-col gap-4 rounded-2xl border border-border bg-surface-1 p-4 sm:my-10 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div>
            <h2
              id="services-enquiry-title"
              className="font-display text-xl font-semibold sm:text-2xl"
            >
              Need help choosing a service?
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Tell me what you’re trying to get done and I’ll help you work out the next step.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="flex-1 sm:flex-none">
              <Link href="/contact">
                Get in touch <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" className="flex-1 sm:flex-none">
              <Link href="/pricing">View pricing</Link>
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
