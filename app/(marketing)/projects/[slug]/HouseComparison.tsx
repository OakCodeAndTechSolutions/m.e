'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { FeaturedProject } from '@/lib/portfolio-projects';

export function HouseComparison({ finished }: { finished: FeaturedProject['image'] }) {
  const views = [
    { label: 'Finished', ...finished },
    {
      label: 'Clay',
      src: '/images/work/house-clay.webp',
      alt: 'The same board in grey clay, with shadows revealing the depth of the recessed switches',
      caption:
        'A single grey material makes the moulded edges, screw heads and cable bends easier to see.',
    },
    {
      label: 'Wireframe',
      src: '/images/work/house-mesh.webp',
      alt: 'Fine triangular mesh edges across the enclosure, wiring and individual breakers',
      caption:
        'The mesh is simple across flat panels and much denser around the curved cables and small moving parts.',
    },
  ];
  const [selected, setSelected] = useState(0);
  const view = views[selected];

  return (
    <section aria-labelledby="board-views" className="border-t pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="board-views" className="font-display text-2xl font-bold tracking-tight">
          Compare the switchboard views
        </h2>
        <div
          role="group"
          aria-labelledby="board-views"
          className="flex w-full flex-wrap gap-1 rounded-xl border bg-surface-1 p-1 sm:w-auto"
        >
          {views.map(({ label }, index) => (
            <button
              key={label}
              type="button"
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              className="min-h-11 flex-auto rounded-lg px-3 text-sm font-semibold hover:underline aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <figure>
        <Image
          src={view.src}
          alt={view.alt}
          width={finished.width}
          height={finished.height}
          sizes="(min-width: 1152px) 1040px, 94vw"
          loading="eager"
          className="aspect-video w-full rounded-2xl border bg-surface-2"
        />
        <figcaption
          aria-live="polite"
          className="mt-2 text-sm leading-relaxed text-muted-foreground"
        >
          {view.caption}
        </figcaption>
      </figure>
    </section>
  );
}
