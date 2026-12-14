'use client';

import { useEffect, useRef, useState } from 'react';
import {
  atClosedBoardPose,
  houseFilmPosition,
  houseFilmSource,
  houseFrameAt,
  houseFramingMedia,
  houseProgressThroughHolds,
  houseScrollStops,
  houseStopFrames,
} from '@/lib/house-scroll-route';
import { measureFilmChapters, openingFits } from './film-chapters';
import { followFilmCamera, type FilmCamera } from './film-motion';
import { createFilmPlayer, filmAllowed } from './film-player';
import { FilmStill } from './film-still';
import styles from './film.module.css';

/** Must match the media query around the film layout in film.module.css. */
const FILM_QUERY =
  '(prefers-reduced-motion: no-preference) and (forced-colors: none) and (scripting: enabled)';
const REST_DELAY = 70;
const SCROLL_THRESHOLD = 32;
const segments = houseScrollStops.length - 1;
type Playback = 'poster' | 'scrub' | 'failed';

export function HouseScrollBackdrop() {
  const video = useRef<HTMLVideoElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const retriedSource = useRef('');
  const [decoder, setDecoder] = useState(0);
  const [playback, setPlayback] = useState<Playback>('poster');
  const [loaded, setLoaded] = useState<readonly number[]>([]);

  useEffect(() => {
    const media = video.current;
    const surface = layer.current;
    const journey = surface?.closest<HTMLElement>('[data-house-journey]');
    if (!media || !surface || !journey) return;
    const motion = window.matchMedia(FILM_QUERY);
    const portrait = window.matchMedia(houseFramingMedia.portrait);
    const compact = window.matchMedia(houseFramingMedia.square);
    const source = () =>
      houseFilmSource(portrait.matches ? 'portrait' : compact.matches ? 'square' : 'landscape');
    const player = createFilmPlayer(media, wake, onMediaError);
    let fits = openingFits(journey);
    let layout = measureFilmChapters(journey, surface);
    let frame = 0;
    let previousTick = 0;
    let disposed = false;
    let mode: Playback = 'poster';
    let camera: FilmCamera | undefined;
    let restSince = 0;
    let visibleStill = surface.querySelector<HTMLElement>('[data-film-still][data-show]');
    const near = new Set<number>();

    function measure() {
      fits = openingFits(journey!);
      if (!fits && player.source) {
        player.release();
        changeMode('poster');
      }
      layout = measureFilmChapters(journey!, surface!);
      wake();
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

    function changeMode(next: Playback) {
      mode = next;
      setPlayback(next);
      // A failed player falls back to each chapter's own picture in ordinary page flow.
      journey!.toggleAttribute('data-film-failed', next === 'failed');
    }

    function remountPlayer() {
      disposed = true;
      changeMode('poster');
      setDecoder((previous) => previous + 1);
    }

    function onMediaError(canRetry: boolean) {
      if (disposed || !motion.matches) return;
      if (!canRetry || retriedSource.current === player.source) {
        changeMode('failed');
        player.release();
        return;
      }
      retriedSource.current = player.source;
      remountPlayer();
    }

    function onFramingChange() {
      if (disposed || !motion.matches || player.source === source()) return;
      retriedSource.current = '';
      // WebKit can reject a new aspect ratio while the old player is still seeking.
      if (player.source || mode === 'failed') remountPlayer();
      else wake();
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
      const progress = houseProgressThroughHolds(scroll, layout.holds);
      const stop = Math.min(segments, Math.round(progress * segments));
      const stopName = houseScrollStops[stop].location;
      if (journey!.dataset.houseStop !== stopName) journey!.dataset.houseStop = stopName;
      const boardActive = scroll >= layout.boardRange.start - 1 && scroll < layout.boardRange.end;
      if (journey!.dataset.boardView !== String(boardActive))
        journey!.dataset.boardView = String(boardActive);
      const closed = motion.matches && atClosedBoardPose(progress);
      if (surface!.dataset.closedPose !== String(closed))
        surface!.dataset.closedPose = String(closed);
      if (!motion.matches || mode === 'failed' || !fits) return;

      // A navigation jump to a chapter can use its still until the visitor moves on.
      const atAnchor =
        location.hash === houseScrollStops[stop].selector &&
        Math.abs(scroll - layout.holds[stop].arrive) <= SCROLL_THRESHOLD;
      if (!player.source && scroll > SCROLL_THRESHOLD && !atAnchor && filmAllowed())
        player.load(source());
      const target = houseFrameAt(progress);
      camera = followFilmCamera(
        camera,
        target,
        previousTick ? (now - previousTick) / 1000 : 1 / 60
      );
      previousTick = camera.settled ? 0 : now;
      layout.compose(scroll, houseFilmPosition(camera.frame));

      for (const index of [stop - 1, stop, stop + 1]) {
        if (index < 0 || index > segments || near.has(index)) continue;
        if (Math.abs(progress * segments - index) > 0.75) continue;
        near.add(index);
        setLoaded((previous) => (previous.includes(index) ? previous : [...previous, index]));
      }

      const presented = player.present(camera.frame, camera.settled);
      if (presented && camera.settled && mode === 'poster') changeMode('scrub');
      if (mode !== 'scrub') {
        // Until the film can be scrubbed, the stills carry the same story.
        presentStill(stop, true);
      } else {
        // Show the high-resolution still even while the decoder is catching up.
        const rest = camera.settled ? houseStopFrames.indexOf(target) : -1;
        if (rest < 0) {
          restSince = 0;
          presentStill(null);
        } else {
          if (!restSince) restSince = now;
          if (now - restSince < REST_DELAY) wake();
          else presentStill(rest);
        }
      }
      if (!camera.settled) wake();
    }

    function wake() {
      if (!frame && !disposed) frame = requestAnimationFrame(update);
    }

    function onMotion() {
      if (!motion.matches) {
        retriedSource.current = '';
        player.release();
        changeMode('poster');
        presentStill(null);
        camera = undefined;
        previousTick = 0;
      }
      measure();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(journey);
    const openingCopy = journey.querySelector('[data-film-chapter="opening"] [data-film-copy]');
    if (openingCopy) observer.observe(openingCopy);
    const room = new MutationObserver(wake);
    room.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    window.addEventListener(
      'scroll',
      () => {
        if (motion.matches) player.prime();
        wake();
      },
      { ...options, passive: true }
    );
    window.addEventListener('resize', measure, options);
    document.addEventListener('visibilitychange', wake, options);
    journey.addEventListener(
      'focusin',
      (event) => {
        if (motion.matches && mode !== 'failed' && fits) layout.revealFocus(event.target);
      },
      options
    );
    surface.addEventListener('load', wake, { ...options, capture: true });
    motion.addEventListener('change', onMotion, options);
    portrait.addEventListener('change', onFramingChange, options);
    compact.addEventListener('change', onFramingChange, options);
    wake();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      room.disconnect();
      listeners.abort();
      player.dispose();
    };
  }, [decoder]);

  const ready = playback === 'scrub';
  return (
    <div className={styles.film} aria-hidden>
      <div
        ref={layer}
        className={styles.picture}
        data-house-mode={ready ? 'scrub' : 'poster'}
        data-house-failed={playback === 'failed'}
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
