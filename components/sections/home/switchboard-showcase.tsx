'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowRight, Briefcase, DoorOpen, HelpCircle, Map, Moon, Play, Sun } from 'lucide-react';
import { HeroScene } from '@/components/effects/hero-scene';
import type { RoomTimeOfDay } from '@/components/effects/switchboard/learning-room/room-lighting';
import { Button } from '@/components/ui/button';
import { portfolioStops, type PortfolioStopId } from '@/lib/portfolio-tour';
import { cn } from '@/lib/utils';
import { RoomPortfolioPanel, type RoomPanel } from './room-portfolio-panel';

const roomButton =
  'pointer-events-auto min-h-11 min-w-0 touch-manipulation gap-1 border-white/30 bg-[#202824]/95 px-1.5 text-xs text-stone-100 hover:bg-[#303b34] hover:text-white focus-visible:ring-amber-200 sm:gap-1.5 sm:px-3 sm:text-sm';

function RoomPortal({ active, children }: { active: boolean; children: ReactNode }) {
  const mount = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => {
    mount.current = node;
    if (!node) return;
    const element = document.createElement('div');
    element.style.display = 'contents';
    setHost(element);
    return () => element.remove();
  }, []);

  useLayoutEffect(() => {
    if (!host) return;
    (active ? document.body : mount.current)?.appendChild(host);
  }, [active, host]);

  // Reparent the host without replacing the canvas or the state it owns.
  return (
    <>
      <div ref={attach} style={{ display: 'contents' }} />
      {host && createPortal(children, host)}
    </>
  );
}

function panelForStop(id: PortfolioStopId): RoomPanel {
  if (id === 'intro' || id === 'gallery' || id === 'publications') return { view: id };
  return { view: 'story', slug: id };
}

export default function SwitchboardShowcase() {
  const [explore, setExplore] = useState(false);
  const [live, setLive] = useState(false);
  const [panel, setPanel] = useState<RoomPanel | null>(null);
  const [stop, setStop] = useState<{ id: PortfolioStopId; sequence: number }>();
  const [guiding, setGuiding] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<RoomTimeOfDay>('daylight');
  const [visited, setVisited] = useState<ReadonlySet<PortfolioStopId>>(() => new Set());
  const roomRef = useRef<HTMLDivElement>(null);
  const enterRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const tourRef = useRef<HTMLButtonElement>(null);
  const panelOpenerRef = useRef<HTMLElement | null>(null);
  const stopIndex = portfolioStops.findIndex((item) => item.id === stop?.id);
  const currentStop = portfolioStops[stopIndex];
  const nextStop = portfolioStops[stopIndex + 1];

  const enter = useCallback((opener?: HTMLElement | null) => {
    openerRef.current = opener ?? enterRef.current;
    panelOpenerRef.current = null;
    setLive(true);
    setExplore(true);
    const destination = portfolioStops.find(({ id }) => id === opener?.dataset.roomStop);
    if (destination) {
      setGuiding(true);
      setStop((previous) => ({ id: destination.id, sequence: (previous?.sequence ?? 0) + 1 }));
      setVisited((previous) => new Set([...previous, destination.id]));
      setPanel(null);
      requestAnimationFrame(() => tourRef.current?.focus({ preventScroll: true }));
    } else {
      setPanel({ view: 'tour' });
    }
  }, []);

  const exit = useCallback(() => {
    setExplore(false);
    setPanel(null);
  }, []);

  useEffect(() => {
    const onEnter = (event: Event) => {
      event.preventDefault();
      const opener = (event as CustomEvent<HTMLElement>).detail;
      const focused = document.activeElement;
      enter(
        opener instanceof HTMLElement
          ? opener
          : focused instanceof HTMLElement && focused.matches('[data-room-launch]')
            ? focused
            : document.querySelector<HTMLElement>('[data-room-launch]')
      );
    };
    window.addEventListener('portfolio:enter-room', onEnter);
    return () => window.removeEventListener('portfolio:enter-room', onEnter);
  }, [enter]);

  useLayoutEffect(() => {
    if (!explore) return;

    const html = document.documentElement;
    const body = document.body;
    const sectionEntry = enterRef.current;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.classList.add('room-playing');
    const shell = document.querySelector<HTMLElement>('[data-site-shell]');
    const previousInert = shell?.inert ?? false;
    if (shell) shell.inert = true;

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || roomRef.current?.querySelector('[aria-modal="true"]')) return;
      if (event.key === 'Escape') {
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
      const target = opener?.getClientRects().length
        ? opener
        : Array.from(document.querySelectorAll<HTMLElement>('[data-room-launch]')).find(
            (link) => link.getClientRects().length > 0
          );
      (target ?? sectionEntry)?.focus({ preventScroll: true });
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
      markVisited(id);
      const marker = roomRef.current?.querySelector<HTMLElement>(`[data-room-exhibit="${id}"]`);
      showPanel(panelForStop(id), marker ?? undefined);
    },
    [markVisited, showPanel]
  );

  const visit = (id: PortfolioStopId) => {
    setGuiding(true);
    markVisited(id);
    setStop((previous) => ({ id, sequence: (previous?.sequence ?? 0) + 1 }));
    if (panel) closePanel();
  };

  return (
    <section
      id="explore"
      aria-labelledby="switchboard-showcase-title"
      className="scroll-mt-20 border-y border-border/50 bg-surface-1/50"
    >
      <div id="switchboard-showcase" className="container scroll-mt-20 py-10 sm:py-14">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2
              id="switchboard-showcase-title"
              className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              Walk through the wired home
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Follow the wiring, try the fittings and find projects tucked around the house.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              ref={enterRef}
              data-room-enter
              type="button"
              aria-haspopup="dialog"
              className="min-h-11 gap-2"
              onClick={(event) => enter(event.currentTarget)}
            >
              <Play size={16} aria-hidden /> Enter the room
            </Button>
            <Button asChild variant="outline" className="min-h-11">
              <Link href="/projects">Browse work</Link>
            </Button>
          </div>
        </div>
      </div>

      <RoomPortal active={explore}>
        <div
          ref={roomRef}
          className={explore ? 'fixed inset-0 z-[60] h-dvh w-full overscroll-none' : 'contents'}
          role={explore ? 'dialog' : undefined}
          aria-modal={explore || undefined}
          aria-label={explore ? 'Explore the wired home' : undefined}
        >
          {live && (
            <div
              className={cn('absolute inset-0 overflow-hidden', !explore && 'hidden')}
              aria-hidden={!explore}
            >
              <HeroScene
                controlsEnabled={explore}
                onExit={exit}
                onBrowseWork={browseWork}
                portfolioStop={stop}
                onPortfolioStop={openHotspot}
                portfolioPaused={panel !== null}
                timeOfDay={timeOfDay}
                className="!relative h-full max-w-full min-h-0"
              />
            </div>
          )}

          {explore && (
            <>
              <div
                role="group"
                aria-label="Room navigation"
                className="pointer-events-none fixed inset-x-0 top-0 z-[70] grid grid-cols-4 gap-1 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] sm:flex sm:justify-end sm:gap-1.5 sm:pl-[max(0.75rem,env(safe-area-inset-left))] sm:pr-[max(0.75rem,env(safe-area-inset-right))] sm:pt-[max(0.75rem,env(safe-area-inset-top))]"
              >
                <Button
                  ref={tourRef}
                  type="button"
                  size="sm"
                  variant="outline"
                  className={roomButton}
                  aria-haspopup="dialog"
                  onClick={(event) => showPanel({ view: 'tour' }, event.currentTarget)}
                >
                  <Map size={15} aria-hidden /> Tour
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={roomButton}
                  aria-haspopup="dialog"
                  onClick={(event) => browseWork(event.currentTarget)}
                >
                  <Briefcase size={15} aria-hidden /> Work
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={roomButton}
                  aria-haspopup="dialog"
                  onClick={(event) => showPanel({ view: 'help' }, event.currentTarget)}
                >
                  <HelpCircle size={15} aria-hidden /> Help
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={roomButton}
                  onClick={exit}
                >
                  <DoorOpen size={15} aria-hidden /> Exit
                </Button>
              </div>
              <div className="fixed right-[max(0.5rem,env(safe-area-inset-right))] top-[calc(max(0.5rem,env(safe-area-inset-top))+3.25rem)] z-[70] flex items-center gap-1 sm:right-[max(0.75rem,env(safe-area-inset-right))] sm:top-[calc(max(0.75rem,env(safe-area-inset-top))+3.25rem)] sm:gap-1.5">
                {guiding && currentStop ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className={cn(roomButton, 'px-2')}
                      aria-haspopup="dialog"
                      onClick={(event) =>
                        showPanel(panelForStop(currentStop.id), event.currentTarget)
                      }
                    >
                      Open exhibit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className={cn(roomButton, 'border-amber-200/55 px-1.5 sm:px-2.5')}
                      onClick={() => {
                        if (nextStop) visit(nextStop.id);
                        else {
                          setGuiding(false);
                          tourRef.current?.focus({ preventScroll: true });
                        }
                      }}
                    >
                      <span className="text-left leading-tight">
                        <span className="block">{nextStop ? 'Next stop' : 'Finish tour'}</span>
                        <span className="sr-only text-[0.6875rem] text-stone-300 sm:not-sr-only sm:block">
                          {currentStop.location}
                        </span>
                      </span>
                      <span
                        className="text-[0.6875rem] tabular-nums text-amber-200"
                        aria-live="polite"
                      >
                        {stopIndex + 1}/{portfolioStops.length}
                      </span>
                      <span className="sr-only"> stops</span>
                      {nextStop && <ArrowRight className="hidden sm:block" size={14} aria-hidden />}
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={roomButton}
                    aria-label={timeOfDay === 'daylight' ? 'Switch to dusk' : 'Switch to daylight'}
                    onClick={() => setTimeOfDay(timeOfDay === 'daylight' ? 'dusk' : 'daylight')}
                  >
                    {timeOfDay === 'daylight' ? (
                      <Sun size={15} aria-hidden />
                    ) : (
                      <Moon size={15} aria-hidden />
                    )}
                    <span aria-live="polite">{timeOfDay === 'daylight' ? 'Daylight' : 'Dusk'}</span>
                  </Button>
                )}
              </div>
              {panel && (
                <RoomPortfolioPanel
                  panel={panel}
                  activeStop={stop?.id}
                  visited={visited}
                  timeOfDay={timeOfDay}
                  onTimeOfDay={setTimeOfDay}
                  onClose={closePanel}
                  onExploreFreely={() => {
                    setGuiding(false);
                    closePanel();
                  }}
                  onPanel={setPanel}
                  onVisit={visit}
                />
              )}
            </>
          )}
        </div>
      </RoomPortal>
    </section>
  );
}
