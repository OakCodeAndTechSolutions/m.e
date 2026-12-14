'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { isRoomShortcut } from '@/components/effects/scene/interaction';
import { RoomBoundary } from '@/components/effects/room-boundary';
import { HeroScene } from '@/components/effects/hero-scene';
import { HUD_PILL, HUD_TOP } from '@/components/effects/house/player/hud-style';
import type { RoomTimeOfDay } from '@/components/effects/house/lighting/room-lighting';
import { portfolioStops, type PortfolioStopId } from '@/lib/portfolio-tour';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { RoomPanel } from './room-portfolio-panel';

const RoomPortfolioPanel = dynamic(() =>
  import('./room-portfolio-panel').then((m) => m.RoomPortfolioPanel)
);

function hasRoomHash() {
  return ['#explore', '#switchboard-showcase'].includes(window.location.hash);
}

function MenuUnavailable({ onClose }: { onClose: () => void }) {
  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      aria-modal="true"
      aria-label="Room menu unavailable"
      onCancel={onClose}
      className="m-auto w-[min(22rem,92vw)] rounded-2xl bg-[#1a1511] p-6 text-stone-100 backdrop:bg-black/65"
    >
      <p>The room menu couldn’t load. You can keep exploring or browse the projects page.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className={HUD_PILL} onClick={onClose}>
          Return to room
        </button>
        <Link
          href="/projects"
          prefetch={false}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          View projects
        </Link>
      </div>
    </dialog>
  );
}

function panelForStop(id: PortfolioStopId): RoomPanel | null {
  if (id === 'wired-home') return null;
  if (id === 'intro' || id === 'gallery' || id === 'publications') return { view: id };
  return { view: 'story', slug: id };
}

export default function SwitchboardShowcase() {
  const [explore, setExplore] = useState(false);
  const [live, setLive] = useState(false);
  const [panel, setPanel] = useState<RoomPanel | null>(null);
  const [stop, setStop] = useState<{ id: PortfolioStopId; sequence: number }>();
  const [guiding, setGuiding] = useState(false);
  const [movementButtons, setMovementButtons] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<RoomTimeOfDay>('dusk');
  const [visited, setVisited] = useState<ReadonlySet<PortfolioStopId>>(() => new Set());
  const roomRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const tourRef = useRef<HTMLButtonElement>(null);
  const panelOpenerRef = useRef<HTMLElement | null>(null);
  const stopIndex = portfolioStops.findIndex((item) => item.id === stop?.id);
  const currentStop = portfolioStops[stopIndex];
  const currentExhibit = currentStop && panelForStop(currentStop.id);
  const nextStop = portfolioStops[stopIndex + 1];

  const enter = useCallback((opener?: HTMLElement | null) => {
    openerRef.current = opener ?? document.getElementById('explore');
    panelOpenerRef.current = null;
    setLive(true);
    setExplore(true);
    setPanel(null);
    const destination = portfolioStops.find(({ id }) => id === opener?.dataset.roomStop);
    setGuiding(Boolean(destination && destination.id !== 'wired-home'));
    if (destination) {
      setStop((previous) => ({ id: destination.id, sequence: (previous?.sequence ?? 0) + 1 }));
      setVisited((previous) => new Set([...previous, destination.id]));
    }
  }, []);

  const dismiss = useCallback(() => {
    setExplore(false);
    setPanel(null);
  }, []);

  const exit = useCallback(() => {
    if (hasRoomHash()) {
      // A local launch owns one history entry. A shared link has no parent to return to.
      if (window.history.state?.roomLaunch) window.history.back();
      else window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    dismiss();
  }, [dismiss]);

  useEffect(() => {
    const onEnter = (event: Event) => {
      event.preventDefault();
      const opener = (event as CustomEvent<HTMLElement>).detail;
      if (!hasRoomHash()) window.history.pushState({ roomLaunch: true }, '', '#explore');
      const focused = document.activeElement;
      enter(
        opener instanceof HTMLElement
          ? opener
          : focused instanceof HTMLElement && focused.matches('[data-room-launch]')
            ? focused
            : document.querySelector<HTMLElement>('[data-room-launch]')
      );
    };
    const syncRoom = () => {
      if (!hasRoomHash()) {
        dismiss();
        return;
      }
      const opener = window.history.state?.roomLaunch ? openerRef.current : null;
      enter(opener ?? document.getElementById('explore'));
    };
    if (hasRoomHash()) syncRoom();
    window.addEventListener('portfolio:enter-room', onEnter);
    window.addEventListener('hashchange', syncRoom);
    return () => {
      window.removeEventListener('portfolio:enter-room', onEnter);
      window.removeEventListener('hashchange', syncRoom);
    };
  }, [dismiss, enter]);

  useLayoutEffect(() => {
    if (!explore) return;

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.classList.add('room-playing');
    const shell = document.querySelector<HTMLElement>('[data-site-shell]');
    const previousInert = shell?.inert ?? false;
    if (shell) shell.inert = true;
    roomRef.current?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || roomRef.current?.querySelector('[aria-modal="true"]')) return;
      if (event.key === 'Escape') {
        if (!isRoomShortcut(event) || event.repeat) return;
        event.preventDefault();
        exit();
      }
      if (event.key !== 'Tab') return;
      const targets = Array.from(
        roomRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]'
        ) ?? []
      ).filter(
        (element) =>
          element.getClientRects().length > 0 &&
          !element.closest('[aria-hidden="true"], [inert]') &&
          getComputedStyle(element).visibility === 'visible'
      );
      const first = targets[0];
      const last = targets.at(-1);
      if (!first || !last) return;
      const focused = document.activeElement;
      if (
        !roomRef.current?.contains(focused) ||
        (event.shiftKey ? focused === first : focused === last)
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    // Defer Escape so the scene's window handler can
    // close an open switchboard first, and handle Escape during the 3D loading fallback as well.
    const onWindowKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') queueMicrotask(() => onKey(event));
      else onKey(event);
    };
    window.addEventListener('keydown', onWindowKey);
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.classList.remove('room-playing');
      if (shell) shell.inert = previousInert;
      window.removeEventListener('keydown', onWindowKey);
      const opener = openerRef.current;
      const menuId = opener?.closest<HTMLElement>('[hidden][id]')?.id;
      const menuToggle =
        menuId && document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(menuId)}"]`);
      const target = opener?.getClientRects().length
        ? opener
        : menuToggle ||
          Array.from(document.querySelectorAll<HTMLElement>('[data-room-launch]')).find(
            (link) => link.getClientRects().length > 0
          );
      (target ?? document.getElementById('explore'))?.focus({ preventScroll: true });
    };
  }, [explore, exit]);

  const showPanel = useCallback((next: RoomPanel, opener?: HTMLElement) => {
    const focused = opener ?? document.activeElement;
    panelOpenerRef.current = focused instanceof HTMLElement ? focused : null;
    setPanel(next);
  }, []);

  const browseWork = useCallback(
    (opener: HTMLElement) => {
      showPanel({ view: 'gallery' }, opener);
    },
    [showPanel]
  );

  const closePanel = useCallback(() => {
    setPanel(null);
    requestAnimationFrame(() => {
      const opener = panelOpenerRef.current;
      if (opener && roomRef.current?.contains(opener)) {
        opener.focus({ preventScroll: true });
        if (document.activeElement === opener) return;
      }
      tourRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const markVisited = useCallback((id: PortfolioStopId) => {
    setVisited((previous) => (previous.has(id) ? previous : new Set([...previous, id])));
  }, []);

  const openHotspot = useCallback(
    (id: PortfolioStopId) => {
      const exhibit = panelForStop(id);
      if (!exhibit) return;
      markVisited(id);
      const marker = roomRef.current?.querySelector<HTMLElement>(`[data-room-exhibit="${id}"]`);
      showPanel(exhibit, marker ?? undefined);
    },
    [markVisited, showPanel]
  );

  const visit = (id: PortfolioStopId) => {
    setGuiding(true);
    markVisited(id);
    setStop((previous) => ({ id, sequence: (previous?.sequence ?? 0) + 1 }));
    if (panel) closePanel();
  };

  if (!live) return null;
  const tourControls = guiding && currentStop && (
    <div
      role="group"
      aria-label="Tour"
      className="pointer-events-none ml-auto flex flex-wrap items-center justify-end gap-2"
    >
      {currentExhibit && (
        <button
          type="button"
          className={cn(
            HUD_PILL,
            'border-transparent bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80'
          )}
          aria-haspopup="dialog"
          onClick={(event) => showPanel(currentExhibit, event.currentTarget)}
        >
          Open exhibit
        </button>
      )}
      <button
        type="button"
        className={HUD_PILL}
        onClick={() => {
          if (nextStop) visit(nextStop.id);
          else {
            setGuiding(false);
            tourRef.current?.focus({ preventScroll: true });
          }
        }}
      >
        {nextStop ? 'Next stop' : 'Finish tour'}
        <span className="tabular-nums text-white/65" aria-live="polite">
          {stopIndex + 1}/{portfolioStops.length}
          <span className="sr-only"> {currentStop.location}</span>
        </span>
      </button>
    </div>
  );

  return createPortal(
    <div
      ref={roomRef}
      tabIndex={explore ? -1 : undefined}
      className={explore ? 'fixed inset-0 z-[60] h-dvh w-full overscroll-none' : 'contents'}
      role={explore ? 'dialog' : undefined}
      aria-modal={explore || undefined}
      aria-label={explore ? 'Explore the wired home' : undefined}
    >
      <div
        className={cn('absolute inset-0 overflow-hidden', !explore && 'hidden')}
        aria-hidden={!explore}
      >
        <HeroScene
          tourControls={tourControls}
          controlsEnabled={explore}
          onExit={exit}
          onBrowseWork={browseWork}
          portfolioStop={stop}
          onPortfolioStop={openHotspot}
          portfolioPaused={panel !== null}
          timeOfDay={timeOfDay}
          movementButtons={movementButtons}
          className="!relative h-full max-w-full min-h-0"
        />
      </div>

      {explore && (
        <>
          <div role="group" aria-label="Room navigation">
            <button
              type="button"
              aria-label="Exit"
              title="Exit"
              className={cn(
                HUD_PILL,
                HUD_TOP,
                'fixed left-[max(0.75rem,env(safe-area-inset-left))] z-[70] size-11 px-0'
              )}
              onClick={exit}
            >
              <X size={18} aria-hidden />
            </button>
            <div
              className={cn(
                HUD_TOP,
                'pointer-events-none fixed right-[max(0.75rem,env(safe-area-inset-right))] z-[70] flex gap-2'
              )}
            >
              <button
                type="button"
                className={cn(HUD_PILL, 'hidden size-11 px-0 sm:inline-flex')}
                aria-label={timeOfDay === 'daylight' ? 'Switch to dusk' : 'Switch to daylight'}
                title={timeOfDay === 'daylight' ? 'Switch to dusk' : 'Switch to daylight'}
                onClick={() => setTimeOfDay(timeOfDay === 'daylight' ? 'dusk' : 'daylight')}
              >
                {timeOfDay === 'daylight' ? (
                  <Moon size={17} aria-hidden />
                ) : (
                  <Sun size={17} aria-hidden />
                )}
              </button>
              <button
                ref={tourRef}
                type="button"
                className={cn(HUD_PILL, 'max-[359px]:size-11 max-[359px]:px-0')}
                aria-haspopup="dialog"
                aria-label="Room menu"
                onClick={(event) => showPanel({ view: 'menu' }, event.currentTarget)}
              >
                <Menu size={17} aria-hidden />
                <span className="max-[359px]:hidden">Menu</span>
              </button>
            </div>
          </div>
          {panel && (
            <RoomBoundary fallback={<MenuUnavailable onClose={closePanel} />}>
              <RoomPortfolioPanel
                panel={panel}
                activeStop={stop?.id}
                visited={visited}
                timeOfDay={timeOfDay}
                onTimeOfDay={setTimeOfDay}
                movementButtons={movementButtons}
                onMovementButtons={setMovementButtons}
                onClose={closePanel}
                onExploreFreely={() => {
                  setGuiding(false);
                  closePanel();
                }}
                onPanel={setPanel}
                onVisit={visit}
              />
            </RoomBoundary>
          )}
        </>
      )}
    </div>,
    document.body
  );
}
