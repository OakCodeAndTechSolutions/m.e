import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ContactCta() {
  return (
    <section className="pb-9 sm:pb-16 lg:pb-20" aria-labelledby="home-contact-title">
      <div className="container">
        <div className="grid gap-5 rounded-2xl border border-border bg-surface-1 px-5 py-6 text-foreground sm:px-8 sm:py-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10 lg:px-10">
          <div>
            <h2
              id="home-contact-title"
              className="font-display text-[clamp(1.8rem,7vw,3rem)] font-semibold leading-tight tracking-[-0.05em]"
            >
              Have a project in mind?
            </h2>
            <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
              Tell me what you need done and when. I’ll get back to you with availability and next
              steps.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button size="lg" asChild>
              <Link href="/contact">
                Get a quote <ArrowRight size={16} aria-hidden />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
            >
              <Link href="/pricing">See pricing</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
