'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import { houseProgressAtScroll, houseScrollStops } from '@/lib/house-scroll-route';
import styles from './immersive-journey.module.css';

export function HouseScrollBackdrop() {
  const video = useRef<HTMLVideoElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [poster, setPoster] = useState('/images/room-panorama/house-route-poster.webp');
  const [location, setLocation] = useState<number | null>(null);

  useEffect(() => {
    const media = video.current;
    const surface = layer.current;
    const journey = surface?.closest<HTMLElement>('[data-house-journey]');
    if (!media || !surface || !journey) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const portrait = window.matchMedia('(max-aspect-ratio: 3/4)');
    const compact = window.matchMedia('(max-aspect-ratio: 7/5)');
    let anchors: number[] = [];
    let projectRanges: Array<{ start: number; end: number }> = [];
    let frame = 0;
    let sourceFrame = 0;
    let disposed = false;
    let warmed = false;
    let previousLocation: number | null = null;
    let desiredTime = 0;
    let viewportHeight = surface.clientHeight || window.innerHeight;
    let boardRange = { start: 0, end: 0 };
    let currentSource = '';
    let shown = false;

    function measure() {
      viewportHeight = surface!.clientHeight || window.innerHeight;
      const top =
        (document.querySelector('body header')?.getBoundingClientRect().height ?? 64) + 12;
      journey!.style.setProperty('--journey-top', `${top}px`);
      const board = journey!.querySelector('#switchboard-view')?.getBoundingClientRect();
      boardRange = board
        ? { start: board.top + window.scrollY - top, end: board.bottom + window.scrollY }
        : { start: 0, end: 0 };
      anchors = houseScrollStops.map((stop, index) => {
        const element = journey!.querySelector(stop.selector);
        if (!element) return index ? (anchors[index - 1] ?? 0) : 0;
        const rect = element.getBoundingClientRect();
        const arrival =
          stop.sectionProgress !== undefined
            ? Math.max(0, rect.height - viewportHeight) * stop.sectionProgress
            : stop.project
              ? rect.height * 0.12
              : 0;
        return Math.max(0, rect.top + window.scrollY - top + arrival);
      });
      projectRanges = houseScrollStops
        .filter((stop) => stop.project)
        .flatMap((stop) => {
          const element = journey!.querySelector<HTMLElement>(stop.selector);
          if (element?.dataset.pin !== 'true' || motion.matches) return [];
          const rect = element.getBoundingClientRect();
          return [
            {
              start: rect.top + window.scrollY - top,
              end: rect.bottom + window.scrollY - viewportHeight + 16,
            },
          ];
        });
      wake();
    }
    function warm() {
      if (warmed || motion.matches || window.scrollY < 8) return;
      warmed = true;
      changeSource();
    }
    function changeSource() {
      if (!warmed || motion.matches) return;
      const next = portrait.matches
        ? '/videos/house-route-mobile.mp4?v=4'
        : compact.matches
          ? '/videos/house-route-square.mp4?v=4'
          : '/videos/house-route.mp4?v=4';
      if (currentSource === next) return;
      if (media!.readyState >= 2) {
        try {
          const still = document.createElement('canvas');
          still.width = Math.min(720, media!.videoWidth);
          still.height = Math.round((still.width * media!.videoHeight) / media!.videoWidth);
          const context = still.getContext('2d');
          if (context) {
            context.drawImage(media!, 0, 0, still.width, still.height);
            setPoster(still.toDataURL('image/webp', 0.8));
          }
        } catch {
          /* Keep the existing static room image if a frame cannot be captured. */
        }
      }
      shown = false;
      setReady(false);
      setFailed(false);
      currentSource = next;
      releaseMedia();
      // Release the old decoder before attaching a different aspect ratio. Replacing
      // a source during a pending seek can leave WebKit's decoder in an error state.
      sourceFrame = requestAnimationFrame(() => {
        sourceFrame = 0;
        if (disposed || motion.matches || currentSource !== next) return;
        media!.preload = 'auto';
        media!.src = next;
        media!.load();
        wake();
      });
      wake();
    }
    function releaseMedia() {
      cancelAnimationFrame(sourceFrame);
      sourceFrame = 0;
      media!.pause();
      media!.removeAttribute('src');
      media!.preload = 'none';
      media!.load();
    }
    function seek() {
      if (
        motion.matches ||
        media!.readyState < 2 ||
        media!.seeking ||
        !Number.isFinite(media!.duration)
      )
        return;
      if (!media!.currentSrc.endsWith(currentSource)) return;
      if (Math.abs(media!.currentTime - desiredTime) > 0.025) media!.currentTime = desiredTime;
    }
    function update() {
      frame = 0;
      if (
        disposed ||
        document.hidden ||
        document.documentElement.classList.contains('room-playing')
      )
        return;
      const progress = houseProgressAtScroll(window.scrollY, anchors);
      const stop = Math.min(
        houseScrollStops.length - 1,
        Math.round(progress * (houseScrollStops.length - 1))
      );
      const current =
        !motion.matches &&
        projectRanges.some(({ start, end }) => window.scrollY >= start && window.scrollY <= end)
          ? stop
          : null;
      if (current !== previousLocation) {
        previousLocation = current;
        setLocation(current);
      }
      journey!.style.setProperty(
        '--house-reveal',
        String(
          Math.max(
            0,
            Math.min(
              1,
              (window.scrollY - (anchors[1] ?? 0) + viewportHeight * 0.85) / (viewportHeight * 0.85)
            )
          )
        )
      );
      journey!.dataset.houseStop = houseScrollStops[stop].location;
      const boardActive =
        window.scrollY >= boardRange.start &&
        window.scrollY < boardRange.end - viewportHeight * 0.25;
      const boardFocus = Math.max(
        0,
        Math.min(
          1,
          (window.scrollY - boardRange.start + viewportHeight * 0.85) / (viewportHeight * 0.85),
          (boardRange.end - window.scrollY) / (viewportHeight * 0.75)
        )
      );
      journey!.style.setProperty('--board-focus', String(boardFocus));
      if (journey!.dataset.boardView !== String(boardActive))
        journey!.dataset.boardView = String(boardActive);
      if (!motion.matches) {
        warm();
        desiredTime =
          progress * Math.max(0, (Number.isFinite(media!.duration) ? media!.duration : 0) - 0.045);
        seek();
        if (
          !shown &&
          media!.currentSrc.endsWith(currentSource) &&
          media!.readyState >= 2 &&
          !media!.seeking &&
          Math.abs(media!.currentTime - desiredTime) < 0.06
        ) {
          shown = true;
          setReady(true);
        }
      }
    }
    function wake() {
      if (!frame && !disposed) frame = requestAnimationFrame(update);
    }
    function onMotion() {
      if (motion.matches) {
        warmed = false;
        shown = false;
        currentSource = '';
        releaseMedia();
        setReady(false);
      }
      measure();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(journey);
    const room = new MutationObserver(wake);
    room.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', measure);
    document.addEventListener('visibilitychange', wake);
    media.addEventListener('loadeddata', wake);
    media.addEventListener('seeked', wake);
    motion.addEventListener('change', onMotion);
    portrait.addEventListener('change', changeSource);
    compact.addEventListener('change', changeSource);
    measure();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      room.disconnect();
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', measure);
      document.removeEventListener('visibilitychange', wake);
      media.removeEventListener('loadeddata', wake);
      media.removeEventListener('seeked', wake);
      motion.removeEventListener('change', onMotion);
      portrait.removeEventListener('change', changeSource);
      compact.removeEventListener('change', changeSource);
      releaseMedia();
    };
  }, []);

  const stop = location === null ? null : houseScrollStops[location];
  return (
    <>
      <div className={styles.houseEnvironment} aria-hidden>
        <div
          ref={layer}
          className={styles.houseLayer}
          data-house-mode={ready ? 'scrub' : 'poster'}
          data-house-failed={failed}
        >
          <Image src={poster} alt="" fill unoptimized className={styles.housePoster} />
          <video
            ref={video}
            preload="none"
            muted
            playsInline
            disablePictureInPicture
            aria-hidden
            className={styles.houseVideo}
            data-ready={ready}
            onError={(event) => {
              if (!event.currentTarget.error || !event.currentTarget.getAttribute('src')) return;
              setReady(false);
              setFailed(true);
            }}
          />
        </div>
      </div>
      {stop && (
        <div className={styles.routeNavigation}>
          <div className={styles.routeLink}>
            <RoomLaunchLink
              stop={stop.exhibit}
              aria-label={
                stop.exhibit
                  ? `Explore the house from the ${stop.location.toLowerCase()}`
                  : 'Explore the house'
              }
            >
              <span>{stop.location}</span>
              <span className={styles.routeAction}>Explore here</span>
            </RoomLaunchLink>
          </div>
        </div>
      )}
    </>
  );
}
