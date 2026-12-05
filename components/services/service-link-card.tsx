import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

interface ServiceLinkCardProps {
  href: string;
  title: string;
  description: string;
}

export function ServiceLinkCard({ href, title, description }: ServiceLinkCardProps) {
  return (
    <Link
      href={href}
      className="group flex h-full items-start gap-3 rounded-xl border border-border bg-card p-3.5 hover:border-primary/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-4 lg:p-5"
    >
      <div className="min-w-0 flex-1">
        <h3 className="font-display font-semibold leading-snug group-hover:text-primary">
          {title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <ArrowRight size={17} className="mt-0.5 shrink-0 text-primary" aria-hidden />
    </Link>
  );
}
