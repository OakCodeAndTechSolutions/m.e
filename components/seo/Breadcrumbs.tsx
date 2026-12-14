import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema, type BreadcrumbItem } from '@/lib/seo/structured-data';
import { BASE_URL } from '@/lib/site';

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <>
      <JsonLd data={breadcrumbSchema(items)} />
      <nav
        aria-label="Breadcrumb"
        className="container py-4 border-b border-border/40 bg-surface-1/30"
      >
        <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;

            return (
              <li key={item.url} className="flex items-center gap-1">
                {index > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50" aria-hidden />
                )}
                {isLast ? (
                  <span className="font-medium text-foreground line-clamp-1" aria-current="page">
                    {item.name}
                  </span>
                ) : (
                  <Link
                    href={item.url.replace(BASE_URL, '') || '/'}
                    className="hover:text-primary transition-colors line-clamp-1"
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
