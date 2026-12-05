'use client';

import { Suspense, type ComponentProps } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { contactHref, type ProjectType } from '@/lib/contact-form';

type Props = Omit<ComponentProps<typeof Link>, 'href'> & {
  services: ProjectType[];
  offerId: string;
};

function ContextualQuoteLink({ services, offerId, ...link }: Props) {
  const requested = useSearchParams().get('service');
  const service = services.find((value) => value === requested) ?? services[0];
  return <Link {...link} href={contactHref(service, offerId)} />;
}

export function TierQuoteLink({ services, offerId, ...link }: Props) {
  const fallback = <Link {...link} href={contactHref(services[0], offerId)} />;
  if (services.length === 1) return fallback;
  return (
    <Suspense fallback={fallback}>
      <ContextualQuoteLink {...link} services={services} offerId={offerId} />
    </Suspense>
  );
}
