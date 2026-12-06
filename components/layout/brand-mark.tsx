import Link from 'next/link';
import { cn } from '@/lib/utils';

export function BrandMark({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href="/"
      className={cn(
        'group inline-flex min-h-11 min-w-11 items-center gap-2.5 rounded-md',
        compact && 'justify-center [@container(min-width:64rem)]:justify-start',
        className
      )}
      aria-label="Oak Code And Tech Solutions home"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-lg" />
      <span
        className={cn(
          'font-display text-sm font-semibold leading-tight tracking-tight text-foreground',
          compact &&
            'hidden [@container(min-width:64rem)]:inline group-data-[wide=true]/header:!inline group-data-[wide=false]/header:!hidden'
        )}
      >
        Oak Code And Tech Solutions
      </span>
    </Link>
  );
}
