import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

const tradeAreas = [
  ['Residential', 'Lighting, appliance circuits and fault finding'],
  ['Commercial', 'Power and lighting for shop and office fit-outs'],
  ['Industrial', 'Maintenance and three-phase power for equipment'],
];

export function ElectricalExperienceCard({ heading: Heading }: { heading: 'h2' | 'h3' }) {
  return (
    <article className="h-full rounded-xl border border-border bg-card">
      <Link
        href="/projects/filter/electrical"
        className="group flex h-full flex-col rounded-xl p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring sm:p-6"
      >
        <p className="text-sm font-semibold text-primary">A-Grade electrician</p>
        <Heading className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          My electrical work
        </Heading>
        <dl className="my-4 grid flex-1 divide-y divide-border border-y border-border text-sm sm:text-base">
          {tradeAreas.map(([area, work]) => (
            <div key={area} className="flex flex-col justify-center py-2.5 sm:gap-1">
              <dt className="font-semibold">{area}</dt>
              <dd className="text-muted-foreground">{work}</dd>
            </div>
          ))}
        </dl>
        <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:underline">
          View my trade experience <ArrowUpRight size={16} aria-hidden />
        </span>
      </Link>
    </article>
  );
}
