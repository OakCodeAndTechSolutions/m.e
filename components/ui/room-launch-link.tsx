'use client';

import Link from 'next/link';
import { useRef, type ComponentProps } from 'react';

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'ref' | 'onNavigate'> & {
  launchesDialog?: boolean;
};

export function RoomLaunchLink({ launchesDialog = true, ...props }: Props) {
  const trigger = useRef<HTMLAnchorElement>(null);

  return (
    <Link
      {...props}
      ref={trigger}
      href="/#explore"
      data-room-launch={launchesDialog || undefined}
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
