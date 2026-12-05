import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, Check, Code2, PanelsTopLeft, Shapes, Zap } from 'lucide-react';
import { PricingTierCard } from '@/components/pricing/pricing-tier-card';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/ui/page-hero';
import { contactHref } from '@/lib/contact-form';
import {
  electricalRates,
  electricalServicesList,
  otherServiceOfferings,
  packageSections,
  pricingNavItems,
  type OtherServiceOffering,
} from '@/lib/pricing-data';
import { BASE_URL } from '@/lib/site';

export const metadata: Metadata = generateSeoMetadata({
  title: 'Pricing & Packages | Web Development & Electrical Services Melbourne',
  description:
    'Compare WordPress packages and hourly rates for web development, electrical work and technical services in Melbourne. Request a quote for your project.',
  type: 'website',
  canonical: `${BASE_URL}/pricing`,
});

const pricingIcons = {
  wordpress: PanelsTopLeft,
  'custom-development': Code2,
  electrical: Zap,
  'other-services': Shapes,
};

const offeringServices = {
  camera: 'marketing',
  palette: 'design',
  shield: 'security',
  database: 'it_setup',
  microchip: 'embedded',
} as const satisfies Record<OtherServiceOffering['icon'], Parameters<typeof contactHref>[0]>;

const sectionHeading = 'font-display text-2xl font-semibold tracking-tight sm:text-3xl';

export default function PricingPage() {
  return (
    <>
      <PageHero
        title="Pricing"
        description="Compare packages and rates in AUD. I’ll confirm the scope, cost and timing in your quote."
      >
        <nav
          aria-label="Jump to pricing"
          className="mt-5 grid max-w-3xl grid-cols-2 gap-2 sm:mt-7 sm:grid-cols-4"
        >
          {pricingNavItems.map(({ id, label }) => {
            const Icon = pricingIcons[id];
            return (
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
            );
          })}
        </nav>
      </PageHero>

      {packageSections.map((section) => {
        const quoteHref = contactHref(section.id === 'wordpress' ? 'website' : 'custom_app');
        return (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
            className="border-b border-border py-8 sm:py-12 lg:py-16"
          >
            <div className="container space-y-4 sm:space-y-6">
              <header>
                <h2 id={`${section.id}-title`} className={sectionHeading}>
                  {section.title}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {section.description}
                </p>
              </header>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
                {section.tiers.map((tier) => (
                  <PricingTierCard key={tier.name} tier={tier} quoteHref={quoteHref} />
                ))}
              </div>
              {section.callout && (
                <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-1 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{section.callout.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {section.callout.description}
                    </p>
                  </div>
                  <Button asChild variant="outline" className="shrink-0 justify-between">
                    <Link href={quoteHref}>
                      {section.callout.ctaLabel} <ArrowUpRight aria-hidden />
                    </Link>
                  </Button>
                </div>
              )}
              {section.infoCards && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {section.infoCards.map((card) => (
                    <div
                      key={card.title}
                      className="rounded-2xl border border-border bg-surface-1 p-4 sm:p-5"
                    >
                      <h3 className="font-display text-lg font-semibold">{card.title}</h3>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
                        {card.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}

      <section
        id="electrical"
        aria-labelledby="electrical-title"
        className="border-b border-border bg-surface-1/60 py-8 sm:py-12 lg:py-16"
      >
        <div className="container space-y-4 sm:space-y-6">
          <header>
            <h2 id="electrical-title" className={sectionHeading}>
              Electrical rates
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Residential, commercial and industrial work. Include your suburb when requesting a
              quote.
            </p>
          </header>
          <div className="grid items-start gap-3 md:grid-cols-2 lg:gap-4">
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <dl className="divide-y divide-border">
                {electricalRates.map(({ label, rate }) => (
                  <div
                    key={label}
                    className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm"
                  >
                    <dt>{label}</dt>
                    <dd className="text-right font-semibold text-primary">
                      {rate.replace('*', '')}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Rates vary with job complexity, location and materials. Urgent appointments depend
                on availability.
              </p>
              <Button asChild className="mt-4 w-full justify-between sm:w-auto">
                <Link href={contactHref('electrical')}>
                  Request an electrical quote <ArrowUpRight aria-hidden />
                </Link>
              </Button>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <h3 className="font-display text-lg font-semibold">Common electrical jobs</h3>
              <ul className="mt-3 space-y-2">
                {electricalServicesList.map((service) => (
                  <li
                    key={service}
                    className="flex gap-2 text-sm leading-relaxed text-muted-foreground"
                  >
                    <Check size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden />{' '}
                    {service}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="other-services" aria-labelledby="other-title" className="py-8 sm:py-12 lg:py-16">
        <div className="container space-y-4 sm:space-y-6">
          <header>
            <h2 id="other-title" className={sectionHeading}>
              Marketing, design and technical support
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Starting rates for projects with an agreed scope.
            </p>
          </header>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            {otherServiceOfferings.map((offering) => (
              <article
                key={offering.name}
                className="flex flex-col rounded-2xl border border-border bg-card p-4 sm:p-5"
              >
                <h3 className="font-display text-lg font-semibold">{offering.name}</h3>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-primary">{offering.price}</span>
                  <span className="text-sm text-muted-foreground">{offering.priceNote}</span>
                </p>
                <ul className="my-4 flex-1 list-disc space-y-1 border-t border-border pl-5 pt-4 text-sm leading-relaxed text-muted-foreground">
                  {offering.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
                <Button asChild variant="outline" className="w-full justify-between">
                  <Link
                    href={contactHref(offeringServices[offering.icon])}
                    aria-label={`Request a quote for ${offering.name}`}
                  >
                    Request a quote <ArrowUpRight aria-hidden />
                  </Link>
                </Button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="pricing-enquiry-title"
        className="border-t border-border bg-surface-1 py-8 sm:py-12"
      >
        <div className="container flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="pricing-enquiry-title" className={sectionHeading}>
              Need a different scope?
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Tell me what you need, your preferred timing and any budget you have in mind.
            </p>
          </div>
          <Button asChild className="shrink-0">
            <Link href="/contact">
              Discuss a project <ArrowUpRight aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
