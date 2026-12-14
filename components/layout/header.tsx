'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import { ThemeOptions, ThemeToggle } from '@/components/theme-toggle';
import { BrandMark } from '@/components/layout/brand-mark';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import { useScrollPosition } from '@/lib/hooks';
import { companyLinks, mainNav, type NavLink } from '@/lib/navigation';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const linkClass =
  'inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
const topServices = companyLinks.filter(({ href }) => href === '/services' || href === '/pricing');
const desktopLinks = [...topServices, ...mainNav];
const moreLinks = companyLinks.filter((item) => !topServices.includes(item));
const mobileLinks = mainNav.filter(({ href }) => href !== '/about');
const mobileMoreLinks = [...companyLinks, { href: '/about', label: 'About' }];

type Surface = 'film' | 'evening' | 'page';

/**
 * The homepage film runs underneath the header. Report what is behind it: the picture,
 * a plain section of the same evening page, or ordinary themed content.
 */
function useHeaderSurface(home: boolean): Surface {
  const [surface, setSurface] = useState<Surface>('film');
  useEffect(() => {
    const journey = home ? document.querySelector('[data-house-journey]') : null;
    if (!journey) return;
    const behind = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) behind.add(entry.target);
          else behind.delete(entry.target);
        }
        const chapters = Array.from(behind).some((element) => element !== journey);
        setSurface(chapters ? 'film' : behind.has(journey) ? 'evening' : 'page');
      },
      // Only the strip of the page that passes behind the header counts.
      { rootMargin: '-28px 0px -94% 0px' }
    );
    observer.observe(journey);
    journey.querySelectorAll('[data-film-chapter]').forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, [home]);
  return home ? surface : 'page';
}

export default function Header() {
  const isScrolled = useScrollPosition();
  const pathname = usePathname();
  const home = pathname === '/';
  const surface = useHeaderSurface(home);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const fontSizeRef = useRef<HTMLSpanElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const moreToggleRef = useRef<HTMLButtonElement>(null);

  const closeMenus = () => {
    setMobileOpen(false);
    setMoreOpen(false);
  };

  useEffect(() => {
    const header = headerRef.current;
    const fontSize = fontSizeRef.current;
    if (!header || !fontSize) return;

    // Observe an em as well as width: Firefox can retain stale container-query
    // results when visitors enlarge text without resizing their viewport.
    const measure = () => {
      const unit = fontSize.getBoundingClientRect().width;
      if (!unit) return;
      const wide = String(header.clientWidth >= 64 * unit);
      if (header.dataset.wide && header.dataset.wide !== wide) {
        setMobileOpen(false);
        setMoreOpen(false);
      }
      header.dataset.wide = wide;
      header.dataset.quickLinks = String(header.clientWidth >= 19 * unit);
      header.dataset.columns = String(header.clientWidth >= 17 * unit);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(fontSize);
    measure();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileOpen && !moreOpen) return;

    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) closeMenus();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      (mobileOpen ? mobileToggleRef : moreToggleRef).current?.focus();
      closeMenus();
    };
    const breakpoint = window.matchMedia('(min-width: 64em)');
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('popstate', closeMenus);
    breakpoint.addEventListener('change', closeMenus);

    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', closeMenus);
      breakpoint.removeEventListener('change', closeMenus);
    };
  }, [mobileOpen, moreOpen]);

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const linkAppearance = (href: string) => {
    if (href === '/contact') {
      return cn(
        'border border-primary/30 text-primary hover:bg-primary/10',
        isActive(href) && 'border-primary/55 bg-primary/10'
      );
    }
    return isActive(href)
      ? 'bg-primary/10 text-primary'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground';
  };

  const primaryLink = ({ href, label }: NavLink, compact = false) => {
    const props = {
      'aria-current': isActive(href) ? ('page' as const) : undefined,
      className: cn(
        linkClass,
        compact && 'min-w-11 justify-center px-2 text-[13px] sm:px-3 sm:text-sm',
        linkAppearance(href)
      ),
    };
    if (home && href === '/projects') {
      return (
        <a key={href} href="#selected-work" aria-label="View selected work" {...props}>
          {label}
        </a>
      );
    }
    return href === '/#explore' ? (
      <RoomLaunchLink key={href} aria-label="Explore the house" {...props}>
        {label}
      </RoomLaunchLink>
    ) : (
      <Link key={href} href={href} {...props}>
        {label}
      </Link>
    );
  };

  return (
    <header
      ref={headerRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closeMenus();
      }}
      onClick={(event) => {
        if ((event.target as Element).closest('a')) closeMenus();
      }}
      className={cn(
        'group/header [container-type:inline-size] sticky top-0 z-40 w-full border-b pt-[env(safe-area-inset-top)] transition-[background-color,border-color,box-shadow] duration-300',
        // The film starts at the top of the window, so the header takes no room above it.
        home &&
          'mb-[calc(-3.5rem-1px-env(safe-area-inset-top))] sm:mb-[calc(-4rem-1px-env(safe-area-inset-top))]',
        surface !== 'page' && !mobileOpen && 'dark',
        surface === 'film' && !mobileOpen
          ? 'film-header border-transparent bg-transparent text-foreground'
          : surface === 'evening' && !mobileOpen
            ? 'border-white/10 bg-[hsl(24_12%_5%)] text-foreground'
            : 'border-border bg-background text-foreground',
        isScrolled && surface === 'page' && 'shadow-sm'
      )}
    >
      <span
        ref={fontSizeRef}
        aria-hidden
        className="pointer-events-none invisible absolute h-px w-[1em]"
      />
      <div className="container flex h-14 items-center justify-between gap-1 sm:h-16 sm:gap-3">
        <BrandMark compact className="shrink-0" />

        <nav
          className="hidden items-center gap-1 [@container(min-width:64rem)]:flex group-data-[wide=true]/header:!flex group-data-[wide=false]/header:!hidden"
          aria-label="Main navigation"
        >
          {desktopLinks.map((item) => primaryLink(item))}
          <div
            className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setMoreOpen(false);
            }}
          >
            <button
              ref={moreToggleRef}
              type="button"
              onClick={() => setMoreOpen((open) => !open)}
              className={cn(
                linkClass,
                'gap-1.5 text-muted-foreground hover:bg-muted hover:text-foreground',
                (moreOpen || moreLinks.some((link) => isActive(link.href))) && 'text-primary'
              )}
              aria-label="More pages"
              aria-expanded={moreOpen}
              aria-controls="more-pages"
            >
              More <ChevronDown size={15} aria-hidden />
            </button>
            <ul
              id="more-pages"
              hidden={!moreOpen}
              className="absolute right-0 top-[calc(100%+0.5rem)] min-w-44 rounded-lg border border-border bg-popover p-1.5 shadow-xl"
            >
              {moreLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? 'page' : undefined}
                    className={cn(linkClass, 'w-full', linkAppearance(item.href))}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <ThemeToggle />
        </nav>

        <nav
          className="ml-auto flex items-center gap-0.5 sm:gap-2 [@container(min-width:64rem)]:hidden group-data-[wide=true]/header:!hidden group-data-[wide=false]/header:!flex"
          aria-label="Main navigation"
        >
          <div className="hidden items-center gap-0.5 [@container(min-width:19rem)]:flex sm:gap-2 group-data-[quick-links=true]/header:!flex group-data-[quick-links=false]/header:!hidden">
            {mobileLinks.map((item) => primaryLink(item, true))}
          </div>
          <button
            ref={mobileToggleRef}
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-muted"
            aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            {mobileOpen ? <X size={23} aria-hidden /> : <Menu size={23} aria-hidden />}
          </button>
        </nav>
      </div>

      <div
        id="mobile-navigation"
        hidden={!mobileOpen}
        className={cn(
          'absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain border-b border-border bg-background shadow-xl sm:max-h-[calc(100dvh-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] [@container(min-width:64rem)]:hidden group-data-[wide=true]/header:!hidden',
          mobileOpen && 'group-data-[wide=false]/header:!block'
        )}
      >
        <div className="container space-y-4 py-4">
          <nav
            className="grid grid-cols-1 gap-2 [@container(min-width:17rem)]:grid-cols-2 group-data-[columns=true]/header:!grid-cols-2 group-data-[columns=false]/header:!grid-cols-1"
            aria-label="More pages"
          >
            <div className="contents [@container(min-width:19rem)]:hidden group-data-[quick-links=true]/header:!hidden group-data-[quick-links=false]/header:!contents">
              {mobileLinks.map((item) => primaryLink(item))}
            </div>
            {mobileMoreLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={cn(
                  linkClass,
                  'min-w-0 justify-between gap-1.5 border border-border',
                  linkAppearance(item.href)
                )}
              >
                {item.label}
                <ChevronRight size={14} className="shrink-0" aria-hidden />
              </Link>
            ))}
          </nav>
          <ThemeOptions />
        </div>
      </div>
    </header>
  );
}
