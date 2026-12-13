'use client';

import { useEffect, useRef, useState } from 'react';
import {
  HOUSE_ROUTE_FPS,
  atClosedBoardPose,
  houseFilmPosition,
  houseFilmSource,
  houseFrameAt,
  houseFrameSeconds,
  houseFramingMedia,
  houseProgressThroughHolds,
  houseScrollStops,
  houseStopFrames,
  type HouseHold,
} from '@/lib/house-scroll-route';
import { FilmStill } from './film-still';
import styles from './film.module.css';

/** Must match the media query around the film layout in film.module.css. */
const FILM_QUERY =
  '(prefers-reduced-motion: no-preference) and (forced-colors: none) and (scripting: enabled)';
/** Stiffness of the camera's follow. It settles in about a third of a second. */
const FOLLOW = 15;
/** A page jump skips the intervening rooms and glides only the last second into place. */
const GLIDE = 22;
const REST_DELAY = 70;
const segments = houseScrollStops.length - 1;

type Chapter = {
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

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const between = (value: number, [from, to]: readonly [number, number]) =>
  to > from ? smooth((value - from) / (to - from)) : value >= to ? 1 : 0;

type NetworkNavigator = Navigator & {
  connection?: { saveData?: boolean; effectiveType?: string };
};
/** Visitors who limit data keep the stills, which change with each chapter. */
function filmAllowed() {
  const { connection } = navigator as NetworkNavigator;
  return !connection?.saveData && !/(^|-)2g$/.test(connection?.effectiveType ?? '');
}

export function HouseScrollBackdrop() {
  const video = useRef<HTMLVideoElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const retriedSource = useRef('');
  const interacted = useRef(false);
  const [decoder, setDecoder] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState<readonly number[]>([]);

  useEffect(() => {
    const media = video.current;
    const surface = layer.current;
    const journey = surface?.closest<HTMLElement>('[data-house-journey]');
    if (!media || !surface || !journey) return;
    const motion = window.matchMedia(FILM_QUERY);
    const portrait = window.matchMedia(houseFramingMedia.portrait);
    const compact = window.matchMedia(houseFramingMedia.square);
    let holds: HouseHold[] = [];
    let chapters: Chapter[] = [];
    let beats: Beat[] = [];
    let boardRange = { start: 0, end: 0 };
    let frame = 0;
    let previousTick = 0;
    let sourceFrame = 0;
    let idle = 0;
    let disposed = false;
    let currentSource = '';
    let shown = false;
    let unavailable = false;

    // The displayed camera follows the scrolled camera, both measured in film frames.
    let at: number | null = null;
    let speed = 0;
    let target = 0;
    let settled = true;
    let desiredTime = 0;
    let requestedTime = -1;
    let primedFor = -1;
    let seekAttempts = 0;
    let waitingForSeek = false;
    let seekTimeout = 0;
    let restSince = 0;
    let visibleStill: HTMLElement | null = null;
    let power = -1;
    let approach = -1;
    let scrim = '';
    const near = new Set<number>();

    function measure() {
      const stage = journey!.querySelector<HTMLElement>('[data-film-stage]')?.clientHeight;
      const height = stage || window.innerHeight;
      const picture = surface!.clientHeight || height;
      const docked = window.matchMedia(houseFramingMedia.square).matches;
      const box = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return { top: rect.top + window.scrollY, height: rect.height };
      };

      let previous = 0;
      holds = houseScrollStops.map((stop, index) => {
        const section = journey!.querySelector(stop.selector);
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

      chapters = Array.from(journey!.querySelectorAll<HTMLElement>('[data-film-copy]')).flatMap(
        (element) => {
          const section = element.closest<HTMLElement>('[data-film-chapter]');
          const stage = section?.querySelector<HTMLElement>('[data-film-stage]');
          // Enlarged text that cannot fit one screen scrolls with its own backing.
          if (!section || !stage || section.dataset.pin === 'false') {
            stage?.style.removeProperty('--show');
            return [];
          }
          const { top, height: length } = box(section);
          const kind = section.dataset.filmChapter;
          const end = top + Math.max(0, length - height);
          return [
            {
              element: stage,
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
        }
      );
      beats = Array.from(journey!.querySelectorAll<HTMLElement>('[data-film-beat]')).map(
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
      const board = journey!.querySelector('#switchboard-view');
      if (board) {
        const { top, height: length } = box(board);
        boardRange = { start: top, end: top + length };
      }
      wake();
    }

    /** Copy belongs to the page's own scroll; the board's captions belong to the picture. */
    function compose(scroll: number, position: number) {
      let bottom = 0;
      let side = 0;
      let weight = 0;
      let size = 0;
      for (const chapter of chapters) {
        const show = between(scroll, chapter.enter) * (1 - between(scroll, chapter.leave));
        if (chapter.scrim === 'side') side = Math.max(side, show);
        else if (chapter.scrim === 'bottom') {
          bottom = Math.max(bottom, show);
          weight += show;
          size += show * chapter.size;
        }
        if (show === chapter.shown) continue;
        chapter.shown = show;
        chapter.element.style.setProperty('--show', show.toFixed(3));
      }
      const overBoard = scroll < boardRange.end;
      for (const beat of beats) {
        const show = overBoard
          ? between(position, [beat.from, beat.from + 0.14]) *
            (1 - between(position, [beat.to - 0.14, beat.to]))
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
        surface!.style.setProperty('--scrim-bottom', next[0]);
        surface!.style.setProperty('--scrim-side', next[1]);
        surface!.style.setProperty('--scrim-size', next[2]);
      }
      // Match the crop of both layers while approaching the centred inspection camera.
      const nextApproach = smooth(position);
      if (nextApproach !== approach) {
        approach = nextApproach;
        surface!.style.setProperty('--approach', approach.toFixed(3));
      }
      // The lever lands at 3.72 and the house is lit a moment later.
      const on = Math.round(smooth((position - 3.72) / 0.1) * 100) / 100;
      if (on !== power) {
        power = on;
        journey!.style.setProperty('--power', String(on));
      }
    }

    function presentStill(index: number | null, keep = false) {
      const still =
        index === null ? null : surface!.querySelector<HTMLElement>(`[data-film-still="${index}"]`);
      const image = still?.querySelector('img');
      const next = image?.complete && image.naturalWidth > 0 ? still! : null;
      if (next === visibleStill || (!next && keep)) return;
      visibleStill?.removeAttribute('data-show');
      next?.setAttribute('data-show', 'true');
      visibleStill = next;
    }

    function warm() {
      if (currentSource || disposed || !motion.matches || !filmAllowed()) return;
      changeSource();
    }
    function onInteraction() {
      interacted.current = true;
      warm();
      // Some phone players hold back the first picture until a muted play is requested.
      if (currentSource && media!.readyState === 1 && media!.paused) {
        media!
          .play()
          .then(() => media!.pause())
          .catch(() => undefined);
      }
    }
    function changeSource() {
      if (disposed || !motion.matches || !filmAllowed()) return;
      const next = houseFilmSource(
        portrait.matches ? 'portrait' : compact.matches ? 'square' : 'landscape'
      );
      if (currentSource === next) return;
      shown = false;
      unavailable = false;
      setReady(false);
      setFailed(false);
      journey!.removeAttribute('data-film-failed');
      if (currentSource) {
        // WebKit's hardware decoder can reject a new aspect ratio while the old
        // player is completing a seek. Keep the still and mount a fresh player.
        disposed = true;
        retriedSource.current = '';
        setDecoder((previous) => previous + 1);
        return;
      }
      currentSource = next;
      sourceFrame = requestAnimationFrame(() => {
        sourceFrame = 0;
        if (disposed || !motion.matches || currentSource !== next) return;
        media!.preload = 'auto';
        media!.src = next;
        wake();
      });
      wake();
    }
    function releaseMedia() {
      window.clearTimeout(seekTimeout);
      cancelAnimationFrame(sourceFrame);
      sourceFrame = 0;
      requestedTime = -1;
      primedFor = -1;
      seekAttempts = 0;
      waitingForSeek = false;
      if (!media!.hasAttribute('src')) return;
      media!.pause();
      media!.removeAttribute('src');
      media!.preload = 'none';
      media!.load();
    }
    function abandon() {
      unavailable = true;
      shown = false;
      setReady(false);
      setFailed(true);
      // Every chapter returns to its own still in ordinary page flow.
      journey!.setAttribute('data-film-failed', 'true');
    }
    function recoverDecoder() {
      if (disposed || !motion.matches || !currentSource) return;
      setReady(false);
      if (retriedSource.current === currentSource) {
        abandon();
        return;
      }
      retriedSource.current = currentSource;
      disposed = true;
      setDecoder((previous) => previous + 1);
    }
    function onMediaError() {
      if (disposed || !media!.error || !media!.hasAttribute('src')) return;
      if (media!.error.code === MediaError.MEDIA_ERR_DECODE) recoverDecoder();
      else abandon();
    }
    function checkPendingSeek() {
      if (disposed || !waitingForSeek) return;
      if (!media!.seeking) {
        onSeeked();
        return;
      }
      // Allow slow connections to finish downloading the requested frame.
      const buffered = media!.buffered;
      for (let i = 0; !document.hidden && i < buffered.length; i++) {
        if (buffered.start(i) <= requestedTime && requestedTime <= buffered.end(i)) {
          recoverDecoder();
          return;
        }
      }
      seekTimeout = window.setTimeout(checkPendingSeek, 3000);
    }
    const halfFrame = 0.5 / HOUSE_ROUTE_FPS;
    function seek() {
      if (
        !motion.matches ||
        media!.readyState < 2 ||
        waitingForSeek ||
        media!.seeking ||
        !Number.isFinite(media!.duration)
      )
        return;
      if (!media!.currentSrc.endsWith(currentSource)) return;
      const distance = Math.abs(media!.currentTime - desiredTime);
      if (requestedTime === desiredTime && distance <= halfFrame) return;
      // Approach a distant resting picture from the one before it. While the camera is
      // gliding, the next seek is already close and an extra one would only drop frames.
      const neighbour = desiredTime - 1 / HOUSE_ROUTE_FPS;
      // A newly loaded native player can emit seeked at zero. Verify the
      // neighbour was decoded before advancing to the final picture.
      const priming = primedFor === desiredTime;
      const prime =
        settled &&
        (priming
          ? Math.abs(media!.currentTime - neighbour) > halfFrame
          : requestedTime !== desiredTime &&
            distance > 6 / HOUSE_ROUTE_FPS &&
            desiredTime >= 1 / HOUSE_ROUTE_FPS);
      const next = prime ? neighbour : desiredTime;
      if (next !== requestedTime) seekAttempts = 0;
      if (seekAttempts >= 3) {
        recoverDecoder();
        return;
      }
      requestedTime = next;
      primedFor = prime ? desiredTime : -1;
      if (priming || distance > halfFrame) {
        seekAttempts++;
        waitingForSeek = true;
        media!.currentTime = requestedTime;
        // Some native players drop seeked when the viewport changes mid-decode.
        seekTimeout = window.setTimeout(checkPendingSeek, 3000);
      }
    }
    function onSeeked() {
      window.clearTimeout(seekTimeout);
      waitingForSeek = false;
      wake();
    }

    /** Critically damped, so wheel steps and flicks become one move that never overshoots. */
    function follow(now: number) {
      const step = Math.min(0.05, previousTick ? (now - previousTick) / 1000 : 1 / 60);
      previousTick = now;
      if (at === null) at = target;
      if (Math.abs(target - at) > GLIDE * 2.5) {
        at = target - Math.sign(target - at) * GLIDE;
        speed = 0;
      }
      const offset = at - target;
      const decay = Math.exp(-FOLLOW * step);
      const pull = (speed + FOLLOW * offset) * step;
      speed = (speed - FOLLOW * pull) * decay;
      at = target + (offset + pull) * decay;
      settled = Math.abs(at - target) < 0.3 && Math.abs(speed) < 8;
      if (settled) {
        at = target;
        speed = 0;
        previousTick = 0;
      }
    }

    function update(now: number) {
      frame = 0;
      if (
        disposed ||
        document.hidden ||
        document.documentElement.classList.contains('room-playing')
      ) {
        previousTick = 0;
        return;
      }
      const scroll = window.scrollY;
      const progress = houseProgressThroughHolds(scroll, holds);
      const stop = Math.min(segments, Math.round(progress * segments));
      const stopName = houseScrollStops[stop].location;
      if (journey!.dataset.houseStop !== stopName) journey!.dataset.houseStop = stopName;
      const boardActive = scroll >= boardRange.start - 1 && scroll < boardRange.end;
      if (journey!.dataset.boardView !== String(boardActive))
        journey!.dataset.boardView = String(boardActive);
      const closed = motion.matches && atClosedBoardPose(progress);
      if (surface!.dataset.closedPose !== String(closed))
        surface!.dataset.closedPose = String(closed);
      if (!motion.matches) return;

      target = houseFrameAt(progress);
      follow(now);
      compose(scroll, houseFilmPosition(at!));

      for (const index of [stop - 1, stop, stop + 1]) {
        if (index < 0 || index > segments || near.has(index)) continue;
        if (Math.abs(progress * segments - index) > 0.75) continue;
        near.add(index);
        setLoaded((previous) => (previous.includes(index) ? previous : [...previous, index]));
      }

      if (!unavailable && currentSource) {
        const desired = houseFrameSeconds(at!, media!.duration);
        desiredTime = Number.isFinite(desired) ? desired : 0;
        seek();
      }
      const presented =
        !unavailable &&
        media!.readyState >= 2 &&
        !!currentSource &&
        media!.currentSrc.endsWith(currentSource) &&
        !waitingForSeek &&
        !media!.seeking &&
        Math.abs(media!.currentTime - desiredTime) <= halfFrame;
      if (!shown && presented && settled && requestedTime === desiredTime) {
        shown = true;
        setReady(true);
      }
      if (!shown) {
        // Until the film can be scrubbed, the stills carry the same story.
        presentStill(stop, true);
      } else {
        // The still is the final picture even when the video decoder is catching up.
        // Keep seeking underneath so movement resumes at the same frame.
        const rest = settled ? houseStopFrames.indexOf(target) : -1;
        if (rest < 0) {
          restSince = 0;
          presentStill(null);
        } else {
          // Use the animation clock throughout. A timer can fire before the next
          // frame timestamp reaches the delay and leave the page asleep.
          if (!restSince) restSince = now;
          if (now - restSince < REST_DELAY) wake();
          else presentStill(rest);
        }
      }
      if (!settled) wake();
    }
    function wake() {
      if (!frame && !disposed) frame = requestAnimationFrame(update);
    }
    function onMotion() {
      if (!motion.matches) {
        shown = false;
        currentSource = '';
        retriedSource.current = '';
        unavailable = false;
        releaseMedia();
        setReady(false);
        presentStill(null);
      } else if (interacted.current || window.scrollY > 0) warm();
      measure();
    }
    function warmWhenIdle() {
      const request =
        window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 600));
      idle = request(warm, { timeout: 2500 }) as number;
    }

    const observer = new ResizeObserver(measure);
    observer.observe(journey);
    const room = new MutationObserver(wake);
    room.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const firstTouch = ['pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const;
    firstTouch.forEach((type) => window.addEventListener(type, onInteraction, { passive: true }));
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', measure);
    document.addEventListener('visibilitychange', wake);
    surface.addEventListener('load', wake, true);
    media.addEventListener('loadeddata', wake);
    media.addEventListener('error', onMediaError);
    media.addEventListener('timeupdate', wake);
    media.addEventListener('seeked', onSeeked);
    motion.addEventListener('change', onMotion);
    portrait.addEventListener('change', changeSource);
    compact.addEventListener('change', changeSource);
    if (interacted.current || window.scrollY > 8) warm();
    else if (document.readyState === 'complete') warmWhenIdle();
    else window.addEventListener('load', warmWhenIdle, { once: true });
    measure();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      (window.cancelIdleCallback ?? window.clearTimeout)(idle);
      observer.disconnect();
      room.disconnect();
      firstTouch.forEach((type) => window.removeEventListener(type, onInteraction));
      window.removeEventListener('load', warmWhenIdle);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', measure);
      document.removeEventListener('visibilitychange', wake);
      surface.removeEventListener('load', wake, true);
      media.removeEventListener('loadeddata', wake);
      media.removeEventListener('error', onMediaError);
      media.removeEventListener('timeupdate', wake);
      media.removeEventListener('seeked', onSeeked);
      motion.removeEventListener('change', onMotion);
      portrait.removeEventListener('change', changeSource);
      compact.removeEventListener('change', changeSource);
      releaseMedia();
    };
  }, [decoder]);

  return (
    <div className={styles.film} aria-hidden>
      <div
        ref={layer}
        className={styles.picture}
        data-house-mode={ready ? 'scrub' : 'poster'}
        data-house-failed={failed}
      >
        <div className={styles.exposure}>
          <FilmStill stop={houseScrollStops[0].id} priority imageClassName={styles.cover} />
          <video
            key={decoder}
            ref={video}
            preload="none"
            muted
            playsInline
            disablePictureInPicture
            aria-hidden
            className={`${styles.cover} ${styles.video}`}
            data-ready={ready}
          />
          {loaded.map((index) => (
            <div key={index} data-film-still={index} className={styles.rest}>
              <FilmStill stop={houseScrollStops[index].id} priority imageClassName={styles.cover} />
            </div>
          ))}
        </div>
        <div className={styles.scrimBottom} />
        <div className={styles.scrimSide} />
      </div>
    </div>
  );
}
