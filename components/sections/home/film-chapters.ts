import { houseFramingMedia, houseScrollStops } from '@/lib/house-scroll-route';
import { chapterOpacity, smooth } from './film-motion';

type Chapter = {
  top: number;
  element: HTMLElement;
  enter: readonly [number, number];
  leave: readonly [number, number];
  /** Height of the docked copy as a share of the picture. */
  size: number;
  /** Which scrim carries this copy. The board's captions bring their own. */
  scrim: 'bottom' | 'side' | 'none';
  shown: number;
};
type Beat = { element: HTMLElement; from: number; to: number; size: number; shown: number };

const segments = houseScrollStops.length - 1;

function setVisibility(chapter: Chapter, opacity: number) {
  if (opacity === chapter.shown) return;
  chapter.shown = opacity;
  chapter.element.style.setProperty('--show', opacity.toFixed(3));
  // A project link covers its entire stage, including the outgoing half of the screen.
  chapter.element.toggleAttribute('data-film-faded', opacity < 0.5);
}

/** Allow room for the heading, inspection cue and service links. Measure the
 * viewport in rem so switching to normal flow cannot change our reference. */
export function openingFits(journey: HTMLElement) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const fits = Math.min(window.innerWidth, window.innerHeight) >= 20 * rem;
  journey.toggleAttribute('data-film-flow', !fits);
  return fits;
}

/** Read layout only on resize. The frame loop then writes styles from cached ranges. */
export function measureFilmChapters(journey: HTMLElement, surface: HTMLElement) {
  let boardRange = { start: 0, end: 0 };
  let power = -1;
  let approach = -1;
  let scrim = '';
  const stage = journey.querySelector<HTMLElement>('[data-film-stage]')?.clientHeight;
  const height = stage || window.innerHeight;
  const picture = surface.clientHeight || height;
  const docked = window.matchMedia(houseFramingMedia.square).matches;
  const box = (element: Element) => {
    const rect = element.getBoundingClientRect();
    return { top: rect.top + window.scrollY, height: rect.height };
  };

  let previous = 0;
  const holds = houseScrollStops.map((stop, index) => {
    const section = journey.querySelector(stop.selector);
    if (!section || index === 0) return { arrive: previous, depart: previous };
    const chapter = section.querySelector('[data-film-intro]') ?? section;
    const { top, height: length } = box(chapter);
    const travel = Math.max(0, length - height);
    let arrive = top;
    let depart = top + travel;
    if (stop.sectionProgress !== undefined) {
      arrive = top + travel * stop.sectionProgress;
      // The whole assembly and the energised switch are worth a pause.
      depart =
        stop.id === 'main-switch'
          ? top + travel
          : stop.id === 'open-board'
            ? arrive + height * 0.3
            : arrive;
    } else if (index === segments) {
      // The closing view is already settled when the plain section uncovers it.
      arrive = top - height * 0.75;
    }
    arrive = Math.max(previous + 1, arrive);
    depart = Math.max(arrive, depart);
    previous = depart;
    return { arrive, depart };
  });

  const chapters: Chapter[] = Array.from(
    journey.querySelectorAll<HTMLElement>('[data-film-copy]')
  ).flatMap((element) => {
    const section = element.closest<HTMLElement>('[data-film-chapter]');
    const stage = section?.querySelector<HTMLElement>('[data-film-stage]');
    // Enlarged text that cannot fit one screen scrolls with its own backing.
    if (!section || !stage || section.dataset.pin === 'false') {
      stage?.style.removeProperty('--show');
      stage?.removeAttribute('data-film-faded');
      return [];
    }
    const { top, height: length } = box(section);
    const kind = section.dataset.filmChapter;
    const end = top + Math.max(0, length - height);
    return [
      {
        element: stage,
        top,
        enter: kind === 'opening' ? [-2, -1] : [top - height * 0.36, top - height * 0.03],
        leave:
          kind === 'closing'
            ? [Infinity, Infinity]
            : [end + height * 0.02, end + height * (kind === 'opening' ? 0.42 : 0.34)],
        size: (element.offsetHeight + picture - height) / picture,
        scrim: kind === 'board' ? 'none' : docked ? 'bottom' : 'side',
        shown: -1,
      } satisfies Chapter,
    ];
  });
  const beats: Beat[] = Array.from(journey.querySelectorAll<HTMLElement>('[data-film-beat]')).map(
    (element) => {
      const [from, to] = element.dataset.filmBeat!.split(' ').map(Number);
      return {
        element,
        from,
        to,
        size:
          ((element.closest<HTMLElement>('[data-film-copy]')?.offsetHeight ?? 0) +
            picture -
            height) /
          picture,
        shown: -1,
      };
    }
  );
  const board = journey.querySelector('#switchboard-view');
  if (board) {
    const { top, height: length } = box(board);
    boardRange = { start: top, end: top + length };
  }

  /** Copy belongs to the page's own scroll; the board's captions belong to the picture. */
  function compose(scroll: number, position: number) {
    let bottom = 0;
    let side = 0;
    let weight = 0;
    let size = 0;
    for (const chapter of chapters) {
      const show = chapterOpacity(scroll, chapter.enter, chapter.leave);
      if (chapter.scrim === 'side') side = Math.max(side, show);
      else if (chapter.scrim === 'bottom') {
        bottom = Math.max(bottom, show);
        weight += show;
        size += show * chapter.size;
      }
      setVisibility(chapter, show);
    }
    const overBoard = scroll < boardRange.end;
    for (const beat of beats) {
      const show = overBoard
        ? chapterOpacity(position, [beat.from, beat.from + 0.14], [beat.to - 0.14, beat.to])
        : 0;
      bottom = Math.max(bottom, show);
      weight += show;
      size += show * beat.size;
      if (show === beat.shown) continue;
      beat.shown = show;
      beat.element.style.setProperty('--show', show.toFixed(3));
    }
    const next = [bottom.toFixed(3), side.toFixed(3), (weight ? size / weight : 0.3).toFixed(3)];
    if (next.join() !== scrim) {
      scrim = next.join();
      surface.style.setProperty('--scrim-bottom', next[0]);
      surface.style.setProperty('--scrim-side', next[1]);
      surface.style.setProperty('--scrim-size', next[2]);
    }
    // Match the crop of both layers while approaching the centred inspection camera.
    const nextApproach = smooth(position);
    if (nextApproach !== approach) {
      approach = nextApproach;
      surface.style.setProperty('--approach', approach.toFixed(3));
    }
    // The lever lands at 3.72 and the house is lit a moment later.
    const on = Math.round(smooth((position - 3.72) / 0.1) * 100) / 100;
    if (on !== power) {
      power = on;
      journey.style.setProperty('--power', String(on));
    }
  }

  /** Faded links keep their place in Tab order. Reveal the copy before navigation. */
  function revealFocus(target: EventTarget | null) {
    if (!(target instanceof HTMLAnchorElement)) return;
    const chapter = chapters.find(({ element }) => element.contains(target));
    if (!chapter) return;
    // A pointer can only reach the unfaded stage. Don't move it under a click.
    if (!chapter.element.hasAttribute('data-film-faded') && !target.matches(':focus-visible'))
      return;
    if (chapterOpacity(window.scrollY, chapter.enter, chapter.leave) < 1) {
      window.scrollTo({ top: chapter.top, behavior: 'instant' });
      setVisibility(chapter, 1);
    }
  }

  return { holds, boardRange, compose, revealFocus };
}
