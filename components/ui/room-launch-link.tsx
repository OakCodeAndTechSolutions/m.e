'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, type ComponentProps } from 'react';
import type { PortfolioStopId } from '@/lib/portfolio-tour';

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'ref' | 'onNavigate'> & {
  stop?: PortfolioStopId;
};

export function RoomLaunchLink({ stop, ...props }: Props) {
  const trigger = useRef<HTMLAnchorElement>(null);
  const launchesDialog = usePathname() === '/';

  return (
    <Link
      {...props}
      ref={trigger}
      href="/#explore"
      data-room-launch={launchesDialog || undefined}
      data-room-stop={stop}
      aria-haspopup={launchesDialog ? 'dialog' : undefined}
      onNavigate={(navigation) => {
        if (!launchesDialog) return;
        const unhandled = window.dispatchEvent(
          new CustomEvent('portfolio:enter-room', { cancelable: true, detail: trigger.current })
        );
        if (!unhandled) navigation.preventDefault();
      }}
    />
  );
}
