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
const mobileLinks = mainNav.filter(({ href }) => href !== '/about');
const mobileMoreLinks = [...companyLinks, { href: '/about', label: 'About' }];

export default function Header() {
  const isScrolled = useScrollPosition();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const moreToggleRef = useRef<HTMLButtonElement>(null);

  const closeMenus = () => {
    setMobileOpen(false);
    setMoreOpen(false);
  };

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
    if (href === '/#explore') return pathname === '/';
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
    return href === '/#explore' ? (
      <RoomLaunchLink key={href} {...props}>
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
        'sticky top-0 z-40 w-full border-b border-border bg-background pt-[env(safe-area-inset-top)] transition-shadow duration-300',
        isScrolled && 'shadow-sm'
      )}
    >
      <div className="container flex h-14 items-center justify-between gap-1 sm:h-16 sm:gap-3">
        <BrandMark compact className="shrink-0" />

        <nav className="hidden items-center gap-1 [@media(min-width:64em)]:flex" aria-label="Main navigation">
          {mainNav.map((item) => primaryLink(item))}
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
                (moreOpen || companyLinks.some((link) => isActive(link.href))) && 'text-primary'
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
              {companyLinks.map((item) => (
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
          className="ml-auto flex items-center gap-0.5 sm:gap-2 [@media(min-width:64em)]:hidden"
          aria-label="Main navigation"
        >
          <div className="hidden items-center gap-0.5 [@media(min-width:19em)]:flex sm:gap-2">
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
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain border-b border-border bg-background shadow-xl sm:max-h-[calc(100dvh-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] [@media(min-width:64em)]:hidden"
      >
        <div className="container space-y-4 py-4">
          <nav className="grid grid-cols-1 gap-2 [@media(min-width:17em)]:grid-cols-2" aria-label="More pages">
            <div className="contents [@media(min-width:19em)]:hidden">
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
