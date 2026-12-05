import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/ui/page-hero';
import { ServiceLinkCard } from '@/components/services/service-link-card';
import { contactHref, type ProjectType } from '@/lib/contact-form';
import type { ServicePageData } from '@/lib/services';

interface ServicePageLayoutProps {
  serviceData: ServicePageData;
  relatedServices: { slug: string; data: ServicePageData }[];
}

const additionalTypes: Partial<Record<string, ProjectType>> = {
  'iot-solutions-melbourne': 'embedded',
  'digital-marketing-melbourne': 'marketing',
  'seo-services-melbourne': 'marketing',
  'cybersecurity-melbourne': 'security',
  'cad-design-melbourne': 'design',
};

const includedTypes = {
  electrical: 'electrical',
  'web-dev': 'website',
  'app-dev': 'custom_app',
  other: 'other',
} as const satisfies Record<ServicePageData['category'], ProjectType>;

const sectionTitle = 'mb-3 font-display text-2xl font-semibold tracking-tight sm:mb-4 sm:text-3xl';

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li
          key={item}
          className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base"
        >
          <Check size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function ServicePageLayout({ serviceData, relatedServices }: ServicePageLayoutProps) {
  const { content, location, category, slug } = serviceData;
  const paragraphs = content.paragraphs ?? [];
  const commonJobs = content.commonJobs ?? [];
  const faqs = content.faqs ?? [];
  const proofItems = content.proofItems ?? [];
  const quoteHref = contactHref(additionalTypes[slug] ?? includedTypes[category]);
  const pricingSection =
    category === 'electrical'
      ? 'electrical'
      : slug === 'wordpress-developer-melbourne'
        ? 'wordpress'
        : category === 'web-dev' || category === 'app-dev'
          ? 'custom-development'
          : 'other-services';
  const pricingHref = `/pricing#${pricingSection}`;

  return (
    <>
      <PageHero
        title={location ? `${content.heading} in ${location}` : content.heading}
        description={content.intro}
      >
        <div className="mt-5 flex flex-wrap gap-2 sm:mt-7">
          <Button asChild className="flex-1 sm:flex-none">
            <Link href={quoteHref}>
              Request a quote <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild variant="outline" className="flex-1 sm:flex-none">
            <Link href={pricingHref}>View pricing</Link>
          </Button>
        </div>
      </PageHero>

      <div className="container max-w-5xl">
        <nav
          aria-label="On this page"
          className="flex flex-wrap items-center gap-x-4 border-b border-border py-2 text-sm"
        >
          {commonJobs.length > 0 && (
            <a
              className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
              href="#common-jobs"
            >
              Common jobs
            </a>
          )}
          <a
            className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
            href="#what-i-offer"
          >
            What I offer
          </a>
          {proofItems.length > 0 && (
            <a
              className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
              href="#examples"
            >
              Examples and advice
            </a>
          )}
          {faqs.length > 0 && (
            <a
              className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
              href="#questions"
            >
              FAQs
            </a>
          )}
        </nav>

        {(commonJobs.length > 0 || paragraphs.length > 0 || content.proofLink) && (
          <div className="grid gap-6 border-b border-border py-7 sm:py-10 md:grid-cols-2 md:gap-8">
            {(paragraphs.length > 0 || content.proofLink) && (
              <section
                aria-labelledby="service-overview"
                className={commonJobs.length === 0 ? 'md:col-span-2' : ''}
              >
                <h2 id="service-overview" className={sectionTitle}>
                  About this service
                </h2>
                <div className="max-w-prose space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                {content.proofLink && (
                  <Link
                    href={content.proofLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    {content.proofLink.label} <ArrowUpRight size={16} aria-hidden />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </Link>
                )}
              </section>
            )}
            {commonJobs.length > 0 && (
              <section
                id="common-jobs"
                aria-labelledby="common-jobs-title"
                className="rounded-2xl border border-border bg-surface-1 p-4 sm:p-5"
              >
                <h2 id="common-jobs-title" className={sectionTitle}>
                  Common jobs
                </h2>
                <CheckList items={commonJobs} />
              </section>
            )}
          </div>
        )}

        <div className="grid gap-6 border-b border-border py-7 sm:py-10 md:grid-cols-2 md:gap-8">
          <section id="what-i-offer" aria-labelledby="what-i-offer-title">
            <h2 id="what-i-offer-title" className={sectionTitle}>
              What I offer
            </h2>
            <CheckList items={content.features} />
          </section>
          <section aria-labelledby="why-work-with-me">
            <h2 id="why-work-with-me" className={sectionTitle}>
              Why work with me
            </h2>
            <CheckList items={content.benefits} />
          </section>
        </div>

        {proofItems.length > 0 && (
          <section
            id="examples"
            aria-labelledby="service-examples-title"
            className="border-b border-border py-7 sm:py-10"
          >
            <h2 id="service-examples-title" className={sectionTitle}>
              {content.proofHeading ?? 'Examples and advice'}
            </h2>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {proofItems.map((item) => {
                const preview = (
                  <>
                    <h3 className="font-display text-base font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                    {item.external && <span className="sr-only"> (opens in a new tab)</span>}
                  </>
                );
                return (
                  <li key={item.title}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="group flex h-full items-start gap-3 rounded-xl border border-border bg-card p-3.5 hover:border-primary/60 sm:p-4"
                        {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      >
                        <div className="min-w-0 flex-1">{preview}</div>
                        {item.external ? (
                          <ArrowUpRight
                            size={17}
                            className="mt-0.5 shrink-0 text-primary"
                            aria-hidden
                          />
                        ) : (
                          <ArrowRight
                            size={17}
                            className="mt-0.5 shrink-0 text-primary"
                            aria-hidden
                          />
                        )}
                      </Link>
                    ) : (
                      <div className="h-full rounded-xl border border-border bg-card p-3.5 sm:p-4">
                        {preview}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {faqs.length > 0 && (
          <section
            id="questions"
            aria-labelledby="questions-title"
            className="border-b border-border py-7 sm:py-10"
          >
            <h2 id="questions-title" className={sectionTitle}>
              Frequently asked questions
            </h2>
            <div className="divide-y divide-border rounded-2xl border border-border bg-card">
              {faqs.map((faq) => (
                <details key={faq.question} className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden sm:px-5 sm:text-base">
                    {faq.question}{' '}
                    <Plus
                      size={18}
                      className="shrink-0 text-primary group-open:rotate-45"
                      aria-hidden
                    />
                  </summary>
                  <p className="max-w-prose px-4 pb-4 text-sm leading-relaxed text-muted-foreground sm:px-5 sm:text-base">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        <section
          aria-labelledby="service-enquiry-title"
          className="my-7 flex flex-col gap-4 rounded-2xl border border-border bg-surface-1 p-4 sm:my-10 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div>
            <h2
              id="service-enquiry-title"
              className="font-display text-xl font-semibold sm:text-2xl"
            >
              Tell me what you need
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {content.cta}
            </p>
          </div>
          <Button asChild className="shrink-0">
            <Link href={quoteHref}>
              Request a quote <ArrowRight aria-hidden />
            </Link>
          </Button>
        </section>

        <section
          aria-labelledby="more-services-title"
          className="border-t border-border py-7 sm:py-10"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
            <h2
              id="more-services-title"
              className="font-display text-2xl font-semibold tracking-tight"
            >
              More services
            </h2>
            <Link
              href="/services"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              All services <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedServices.map(({ slug: relatedSlug, data }) => (
              <li key={relatedSlug}>
                <ServiceLinkCard
                  href={`/services/${relatedSlug}`}
                  title={data.title.split('|')[0].trim()}
                  description={data.description}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
