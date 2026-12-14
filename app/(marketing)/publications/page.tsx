import type { Metadata } from 'next';
import Link from 'next/link';
import { contactHref } from '@/lib/contact-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { operatedPublications } from '@/lib/operated-sites';
import { BASE_URL } from '@/lib/site';

export const metadata: Metadata = generateSeoMetadata({
  title: 'Publications | Independent Australian directories & guides | OakCodeAndTechSolutions',
  description:
    'Australian directories and guides built by Ricky Oakley, covering op shops, local services, EV charging and granny flats.',
  type: 'website',
  canonical: `${BASE_URL}/publications`,
});

export default function PublicationsPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Publications operated by OakCodeAndTechSolutions',
    url: `${BASE_URL}/publications`,
    description:
      'Independent Australian directories and guides built and maintained by OakCodeAndTechSolutions.',
    isPartOf: { '@id': `${BASE_URL}/#website` },
    publisher: { '@id': `${BASE_URL}/#organization` },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <section
        aria-labelledby="publications-heading"
        className="container pb-12 pt-4 sm:pb-20 sm:pt-8"
      >
        <Link
          href="/projects#project-index"
          className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline sm:mb-5"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden /> All work
        </Link>
        <header className="mb-6 max-w-2xl sm:mb-10">
          <h1 id="publications-heading" className="display-xl font-display font-bold">
            Publications
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
            I build directories for finding local services, from op shops to public EV chargers. I
            also publish The Granny Flat Guide for people comparing costs and suppliers.
          </p>
        </header>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {operatedPublications.map((pub, index) => (
            <li key={pub.url} className="min-w-0">
              <a
                href={pub.url}
                aria-labelledby={`publication-${index}`}
                aria-describedby={`publication-${index}-description`}
                className="group grid h-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 rounded-xl border bg-card p-4 transition-colors hover:border-primary/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-6"
              >
                <h2
                  id={`publication-${index}`}
                  className="break-words font-display text-xl font-bold leading-tight group-hover:underline group-hover:underline-offset-4"
                >
                  {pub.name}
                </h2>
                <ArrowUpRight className="mt-0.5 h-5 w-5 text-primary" aria-hidden />
                <p
                  id={`publication-${index}-description`}
                  className="col-span-2 text-sm leading-relaxed text-muted-foreground sm:text-base"
                >
                  {pub.description}
                </p>
                <span className="col-span-2 mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="min-w-0 break-words text-sm font-medium text-primary">
                    {new URL(pub.url).hostname}
                  </span>
                  <span className="text-xs text-muted-foreground">{pub.stack}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-muted-foreground">
          An earlier publication, Modern Home Tech, covered smart home compatibility, privacy and
          running costs.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3 border-t pt-5 sm:mt-10 sm:pt-6">
          <Button asChild className="min-h-11 w-full whitespace-normal sm:w-fit">
            <Link href={contactHref('website')}>
              Discuss a website project <ArrowRight className="ml-2 h-4 w-4 shrink-0" aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
