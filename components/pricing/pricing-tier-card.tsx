import type { ProjectType } from '@/lib/contact-form';
import { TierQuoteLink } from './tier-quote-link';
import { ArrowUpRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PricingTier } from '@/lib/pricing-data';

interface PricingTierCardProps {
  tier: PricingTier;
  services: ProjectType[];
}

export function PricingTierCard({ tier, services }: PricingTierCardProps) {
  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-card p-4 sm:p-5 lg:p-6">
      <h3 className="font-display text-xl font-semibold">{tier.name}</h3>
      <p className="mt-3 flex items-baseline gap-2">
        <span className="text-3xl font-semibold tracking-tight text-primary">{tier.price}</span>
        {tier.priceNote && <span className="text-sm text-muted-foreground">{tier.priceNote}</span>}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{tier.subtitle}</p>
      <ul className="my-4 flex-1 space-y-2 border-t border-border pt-4">
        {tier.features.map((feature) => (
          <li key={feature} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
            <Check size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden />
            {feature}
          </li>
        ))}
      </ul>
      <Button
        asChild
        variant={tier.highlighted ? 'default' : 'outline'}
        className="w-full justify-between"
      >
        <TierQuoteLink
          services={services}
          offerId={tier.id}
          aria-label={`Request a quote for ${tier.name}`}
        >
          Request a quote <ArrowUpRight aria-hidden />
        </TierQuoteLink>
      </Button>
    </article>
  );
}
