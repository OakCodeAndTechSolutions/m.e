import { cn } from '@/lib/utils';
import styles from './page-hero.module.css';

interface PageHeroProps {
  badge?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}

export function PageHero({ badge, title, description, children, className }: PageHeroProps) {
  return (
    <section
      className={cn(
        'relative isolate overflow-x-clip border-b border-border bg-surface-1 py-9 sm:py-14 lg:py-20',
        className
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/.12),transparent_58%)]"
        aria-hidden
      />
      <div className={`container ${styles.content}`}>
        {badge && <p className="mb-3 text-sm font-semibold text-primary sm:mb-4">{badge}</p>}
        <h1 className="max-w-4xl text-balance font-display text-[clamp(2.125rem,6vw,4.5rem)] font-semibold leading-[1.06] tracking-[-0.045em] text-foreground">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-[64ch] text-pretty text-base leading-relaxed text-muted-foreground sm:mt-4 sm:text-lg">
            {description}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
