import Link from 'next/link';
import { ArrowRight, Code, Zap } from 'lucide-react';

const panels = [
  {
    href: '/services/electrician-melbourne',
    icon: Zap,
    title: 'Electrical',
    description:
      'Installations, switchboards, lighting, repairs and fault finding across Melbourne.',
  },
  {
    href: '/services#websites',
    icon: Code,
    title: 'Websites & Technology',
    description: 'Business websites, custom apps, WordPress and connected hardware.',
  },
];

export default function DualTradeTeaser() {
  return (
    <section className="py-9 sm:py-16 lg:py-20" aria-labelledby="home-services-title">
      <div className="container">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:mb-8">
          <h2
            id="home-services-title"
            className="font-display text-[clamp(1.8rem,7vw,3rem)] font-semibold leading-none tracking-[-0.05em]"
          >
            How I can help
          </h2>
          <Link
            href="/services"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            All services <ArrowRight size={17} aria-hidden />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
          {panels.map(({ href, icon: Icon, title, description }) => (
            <Link
              key={href}
              href={href}
              className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 sm:gap-4 sm:p-6"
            >
              <span className="rounded-lg bg-primary/10 p-2 text-primary sm:p-2.5">
                <Icon size={20} aria-hidden />
              </span>
              <div>
                <h3 className="font-display text-xl font-semibold leading-tight tracking-tight group-hover:text-primary sm:text-2xl">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
              <ArrowRight size={17} className="mt-2 text-primary" aria-hidden />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
