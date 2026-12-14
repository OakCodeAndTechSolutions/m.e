import Link from 'next/link';
import { ArrowUpRight, Coffee, Github } from 'lucide-react';
import { BrandMark } from '@/components/layout/brand-mark';
import { ELECTRICAL_REGISTRATION } from '@/lib/site';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import {
  companyLinks,
  featuredElectricalLinks,
  featuredWebDevLinks,
  mainNav,
} from '@/lib/navigation';

const groups = [
  { heading: 'Explore', links: [...mainNav, ...companyLinks] },
  { heading: 'Electrical', links: featuredElectricalLinks },
  {
    heading: 'Digital',
    links: [
      ...featuredWebDevLinks,
      { href: '/projects/interactive-house', label: 'How I built the house' },
    ],
  },
];

const footerLink =
  'inline-flex min-h-11 items-center gap-2 rounded-sm py-2 text-sm leading-snug text-muted-foreground underline-offset-4 hover:text-foreground hover:underline';

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface-1 pb-[env(safe-area-inset-bottom)]">
      <div className="container py-8 sm:py-12">
        <div className="grid gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-x-10">
          <div>
            <BrandMark />
            <p className="mt-2 max-w-[32ch] text-sm text-muted-foreground">
              Ricky Oakley · Melbourne
              <br />
              A-Grade electrician and developer
              <br />
              REC {ELECTRICAL_REGISTRATION.contractor} · Licence{' '}
              {ELECTRICAL_REGISTRATION.electrician}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5">
              <a href="https://github.com/Sleuth420" className={footerLink}>
                <Github size={15} aria-hidden /> GitHub <ArrowUpRight size={13} aria-hidden />
              </a>
              <a href="https://www.buymeacoffee.com/oakcodeandtechsolutions" className={footerLink}>
                <Coffee size={15} aria-hidden /> Buy me a coffee{' '}
                <ArrowUpRight size={13} aria-hidden />
              </a>
            </div>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
            {groups.map(({ heading, links }, index) => (
              <div key={heading} className={index === 0 ? 'col-span-2 sm:col-span-1' : undefined}>
                <h2 className="border-t border-border pt-3 text-sm font-semibold sm:border-t-0 sm:pt-0">
                  {heading}
                </h2>
                <ul
                  className={index === 0 ? 'mt-1 grid grid-cols-2 gap-x-4 sm:grid-cols-1' : 'mt-1'}
                >
                  {links.map(({ href, label }) => (
                    <li key={href}>
                      {href === '/#explore' ? (
                        <RoomLaunchLink className={footerLink} prefetch={false}>
                          {label}
                        </RoomLaunchLink>
                      ) : (
                        <Link href={href} className={footerLink} prefetch={false}>
                          {label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="mt-6 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground sm:mt-8">
          OakCodeAndTechSolutions is a trading name of Richard Steven Oakley (ABN 48 113 774 962),
          who is an undischarged bankrupt under the Bankruptcy Act 1966 (Cth).
        </p>
      </div>
    </footer>
  );
}
