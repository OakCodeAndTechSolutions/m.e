'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, MapPin, Moon, Sun, X } from 'lucide-react';
import type { RoomTimeOfDay } from '@/components/effects/house/lighting/room-lighting';
import { featuredProjects } from '@/lib/portfolio-projects';
import { portfolioStops, type PortfolioStopId } from '@/lib/portfolio-tour';
import { operatedPublications } from '@/lib/operated-sites';
import { cn } from '@/lib/utils';

export type RoomPanel =
  | { view: 'menu' | 'tour' | 'gallery' | 'help' | 'intro' | 'publications' }
  | { view: 'story'; slug: string; fromGallery?: boolean };

const titles = {
  menu: 'Room menu',
  tour: 'Tour the wired home',
  gallery: 'Selected work',
  help: 'Room controls',
  intro: 'Meet Ricky',
  publications: 'Sites I publish',
};

const action =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-sm font-medium text-stone-100 transition-colors hover:border-amber-200/60 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200';
const accent = 'border-amber-200 bg-amber-200 text-stone-950 hover:bg-amber-100';

export function RoomPortfolioPanel({
  panel,
  activeStop,
  visited,
  timeOfDay,
  onTimeOfDay,
  movementButtons,
  onMovementButtons,
  onClose,
  onExploreFreely,
  onPanel,
  onVisit,
}: {
  panel: RoomPanel;
  activeStop?: PortfolioStopId;
  visited: ReadonlySet<PortfolioStopId>;
  timeOfDay: RoomTimeOfDay;
  onTimeOfDay: (value: RoomTimeOfDay) => void;
  movementButtons: boolean;
  onMovementButtons: (value: boolean) => void;
  onClose: () => void;
  onExploreFreely: () => void;
  onPanel: (panel: RoomPanel) => void;
  onVisit: (id: PortfolioStopId) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const galleryPosition = useRef<{ slug: string; top: number } | null>(null);
  const story = panel.view === 'story' ? featuredProjects.find((p) => p.slug === panel.slug) : null;
  const title = panel.view === 'story' ? (story?.title ?? 'Project story') : titles[panel.view];
  const nextStop = portfolioStops[portfolioStops.findIndex((stop) => stop.id === activeStop) + 1];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (panel.view === 'gallery' && galleryPosition.current) {
      const { slug, top } = galleryPosition.current;
      galleryPosition.current = null;
      const card = dialog?.querySelector<HTMLButtonElement>(`[data-gallery-project="${slug}"]`);
      if (card) {
        dialog?.scrollTo({ top });
        card.focus({ preventScroll: true });
        return;
      }
    }
    dialog?.scrollTo({ top: 0 });
    titleRef.current?.focus({ preventScroll: true });
  }, [panel]);

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby="room-panel-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top)))] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-white/20 bg-[#1a1511] p-0 pb-[env(safe-area-inset-bottom)] text-stone-100 shadow-2xl backdrop:bg-black/65 sm:inset-y-0 sm:left-[max(0.75rem,env(safe-area-inset-left))] sm:right-[max(0.75rem,env(safe-area-inset-right))] sm:m-auto sm:max-h-[min(52rem,calc(100dvh-max(0.75rem,env(safe-area-inset-top))-max(0.75rem,env(safe-area-inset-bottom))))] sm:w-auto sm:max-w-[44rem] sm:rounded-2xl sm:pb-0"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#1a1511] py-2.5 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-7 sm:py-3">
        <div className="min-w-0">
          {panel.view === 'story' && panel.fromGallery && (
            <button
              type="button"
              onClick={() => onPanel({ view: 'gallery' })}
              className="inline-flex min-h-11 items-center gap-1 text-sm text-amber-200 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200"
            >
              <ArrowLeft size={14} aria-hidden /> Selected work
            </button>
          )}
          <h2
            ref={titleRef}
            tabIndex={-1}
            id="room-panel-title"
            className="font-display text-xl font-semibold tracking-tight outline-none sm:text-2xl"
          >
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel and return to the room"
          className={cn(action, 'min-w-11 shrink-0 px-3')}
        >
          <X size={19} aria-hidden />
        </button>
      </div>

      <div className="space-y-4 py-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:space-y-5 sm:px-7 sm:py-5">
        {panel.view === 'menu' && (
          <>
            <nav aria-label="Room options" className="grid gap-2 sm:grid-cols-3">
              {(['tour', 'gallery', 'help'] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  className={action}
                  onClick={() => onPanel({ view })}
                >
                  {titles[view]}
                </button>
              ))}
            </nav>
            <fieldset className="mt-2 border-t border-white/10 pt-4">
              <legend className="sr-only">Time of day</legend>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'daylight', label: 'Daylight', icon: Sun },
                    { id: 'dusk', label: 'Dusk', icon: Moon },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className={cn(
                      action,
                      timeOfDay === id && 'border-amber-200/65 bg-amber-200/15 text-amber-100'
                    )}
                    aria-pressed={timeOfDay === id}
                    onClick={() => onTimeOfDay(id)}
                  >
                    <Icon size={16} aria-hidden /> {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <Link href="/projects/interactive-house" className={action}>
              How I built the house <ArrowRight size={16} aria-hidden />
            </Link>
          </>
        )}
        {panel.view === 'tour' && (
          <>
            <div className="flex flex-wrap gap-2">
              {nextStop && (
                <button
                  type="button"
                  className={cn(action, accent)}
                  onClick={() => onVisit(nextStop.id)}
                >
                  {activeStop ? 'Next stop' : 'Start the tour'} <ArrowRight size={16} aria-hidden />
                </button>
              )}
              <button type="button" className={action} onClick={onExploreFreely}>
                Explore freely
              </button>
            </div>
            <p className="text-sm leading-relaxed text-stone-300">
              Pick a stop to jump there, then use its marker or Open exhibit to see the story.
            </p>
            <ol className="grid gap-2 sm:grid-cols-2">
              {portfolioStops.map((stop) => (
                <li key={stop.id}>
                  <button
                    type="button"
                    onClick={() => onVisit(stop.id)}
                    className={cn(
                      'flex h-full w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors hover:border-amber-200/65 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200',
                      activeStop === stop.id
                        ? 'border-amber-200/60 bg-amber-200/10'
                        : 'border-white/15'
                    )}
                    aria-current={activeStop === stop.id ? 'step' : undefined}
                  >
                    <span className="mt-0.5 shrink-0 text-amber-200">
                      {visited.has(stop.id) ? (
                        <Check size={16} aria-label="Visited" />
                      ) : (
                        <MapPin size={16} aria-hidden />
                      )}
                    </span>
                    <span>
                      <span className="block text-xs font-medium text-amber-200">
                        {stop.location}
                      </span>
                      <span className="mt-1 block text-sm font-semibold">{stop.title}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-stone-300">
                        {stop.description}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-2">
              <Link href="/projects" className={action}>
                Browse work on the website
              </Link>
              <Link href="/contact" className={action}>
                Get in touch
              </Link>
            </div>
          </>
        )}

        {panel.view === 'gallery' && (
          <>
            <ul className="grid gap-3 sm:grid-cols-2">
              {featuredProjects.map((project) => (
                <li key={project.slug}>
                  <button
                    type="button"
                    data-gallery-project={project.slug}
                    onClick={() => {
                      galleryPosition.current = {
                        slug: project.slug,
                        top: dialogRef.current?.scrollTop ?? 0,
                      };
                      onPanel({ view: 'story', slug: project.slug, fromGallery: true });
                    }}
                    className="group flex h-full min-h-[5.25rem] w-full overflow-hidden rounded-xl border border-white/15 text-left transition-colors hover:border-amber-200/65 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200 sm:flex-col"
                  >
                    <div className="relative w-24 shrink-0 self-stretch bg-black/40 sm:aspect-video sm:w-full">
                      <Image
                        src={project.image.src}
                        alt=""
                        fill
                        sizes="(min-width: 640px) 320px, 96px"
                        className="object-cover"
                      />
                    </div>
                    <span className="flex w-full items-center justify-between gap-2 p-3 text-sm font-medium">
                      <span>
                        <span className="block text-xs text-stone-400">{project.category}</span>
                        <span className="mt-1 block">{project.title}</span>
                      </span>
                      <ArrowRight size={16} className="shrink-0 text-amber-200" aria-hidden />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Link href="/projects" className={action}>
              View the full portfolio <ArrowRight size={16} aria-hidden />
            </Link>
          </>
        )}

        {story && (
          <>
            <figure>
              <Image
                src={story.image.src}
                alt={story.image.alt}
                width={story.image.width}
                height={story.image.height}
                sizes="(min-width: 768px) 650px, 90vw"
                className="h-auto w-full rounded-xl border border-white/10 bg-black/30"
              />
              {story.image.caption && (
                <figcaption className="mt-2 text-xs text-stone-400">
                  {story.image.caption}
                </figcaption>
              )}
            </figure>
            <p className="text-base leading-relaxed text-stone-200">{story.summary}</p>
            <dl className="space-y-3 text-sm leading-relaxed text-stone-300">
              <div>
                <dt className="font-semibold text-stone-100">The challenge</dt>
                <dd>{story.challenge}</dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-100">What I built</dt>
                <dd>{story.approach}</dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-100">The result</dt>
                <dd>{story.outcome}</dd>
              </div>
            </dl>
            <Link
              href={`/projects/${story.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={action}
            >
              Open project page <ArrowUpRight size={16} aria-hidden />
              <span className="sr-only"> (opens in a new tab)</span>
            </Link>
          </>
        )}

        {panel.view === 'intro' && (
          <>
            <p className="leading-relaxed text-stone-200">
              I’m Ricky Oakley, a Melbourne A-Grade electrician and developer. I built this room to
              bring my two trades together. Use the fittings, follow a circuit, or open a project to
              see the work behind it.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={cn(action, accent)}
                onClick={() => onVisit('wired-home')}
              >
                Visit the switchboard <ArrowRight size={16} aria-hidden />
              </button>
              <Link href="/about" className={action}>
                About me
              </Link>
            </div>
          </>
        )}

        {panel.view === 'publications' && (
          <>
            <p className="text-sm leading-relaxed text-stone-300">
              These are the Australian directories and guides I operate, covering local services,
              shopping, housing and home technology.
            </p>
            <ul className="divide-y divide-white/10">
              {operatedPublications.map(({ name, url }) => (
                <li key={url}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center justify-between gap-3 text-sm hover:text-amber-200"
                  >
                    {name} <ArrowUpRight size={16} aria-hidden />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
            <Link href="/publications" className={action}>
              Explore the collection
            </Link>
          </>
        )}

        {panel.view === 'help' && (
          <>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                checked={movementButtons}
                onChange={(event) => onMovementButtons(event.target.checked)}
                className="size-5 accent-amber-200"
              />
              Show step and turn buttons
            </label>
            <dl className="space-y-3 text-sm leading-relaxed text-stone-300">
              <div>
                <dt className="font-semibold text-stone-100">Keyboard and mouse</dt>
                <dd>
                  Use WASD to walk and drag to look around. Click an object or aim at it and press
                  F. Drag from a kitchen handle to pull the door or drawer.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-100">Touchscreen</dt>
                <dd>
                  Use the stick to walk, drag the room to look around, or tap objects to use them.
                  Tap a handle or drag it to open and close the door or drawer.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-100">Room menu</dt>
                <dd>
                  Take the tour or jump to any stop, open the project stories, or change the time of
                  day.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-100">Return to the website</dt>
                <dd>
                  Use Exit, or press Escape to close the current panel and then leave the room.
                </dd>
              </div>
            </dl>
            <Link href="/projects" className={action}>
              Browse work on the website
            </Link>
          </>
        )}
      </div>
    </dialog>
  );
}
