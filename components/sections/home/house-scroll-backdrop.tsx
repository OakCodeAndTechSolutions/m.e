'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import {
  HOUSE_ROUTE_FPS,
  houseFrameTime,
  houseProgressAtScroll,
  houseScrollStops,
} from '@/lib/house-scroll-route';
import styles from './immersive-journey.module.css';

export function HouseScrollBackdrop() {
  const video = useRef<HTMLVideoElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const retriedSource = useRef('');
  const [decoder, setDecoder] = useState(0);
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
    let projectRanges: Array<{ start: number; end: number; stopIndex: number }> = [];
    let frame = 0;
    let sourceFrame = 0;
    let disposed = false;
    let warmed = false;
    let previousLocation: number | null | undefined;
    let desiredTime = 0;
    let requestedTime = -1;
    let primedFor = -1;
    let seekAttempts = 0;
    let waitingForSeek = false;
    let seekTimeout = 0;
    let viewportHeight = surface.clientHeight || window.innerHeight;
    let boardRange = { start: 0, end: 0 };
    let currentSource = '';
    let lastReveal = -1;
    let lastFocus = -1;
    let shown = false;
    let unavailable = false;
    let presentedTime = -1;
    let presentationRequest = 0;
    let revealTimeout = 0;
    let revealTimedOut = false;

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
      projectRanges = houseScrollStops.flatMap((stop, stopIndex) => {
        if (!stop.project) return [];
        const element = journey!.querySelector<HTMLElement>(stop.selector);
        if (element?.dataset.pin !== 'true' || motion.matches) return [];
        const rect = element.getBoundingClientRect();
        return [
          {
            stopIndex,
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
      if (disposed || !warmed || motion.matches) return;
      const next = portrait.matches
        ? '/videos/house-route-mobile.mp4?v=7'
        : compact.matches
          ? '/videos/house-route-square.mp4?v=7'
          : '/videos/house-route.mp4?v=7';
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
      unavailable = false;
      setReady(false);
      setFailed(false);
      if (currentSource) {
        // WebKit's hardware decoder can reject a new aspect ratio while the old
        // player is completing a seek. Keep the poster and mount a fresh player.
        disposed = true;
        retriedSource.current = '';
        setDecoder((previous) => previous + 1);
        return;
      }
      currentSource = next;
      sourceFrame = requestAnimationFrame(() => {
        sourceFrame = 0;
        if (disposed || motion.matches || currentSource !== next) return;
        media!.preload = 'auto';
        media!.src = next;
        wake();
      });
      wake();
    }
    function releaseMedia() {
      window.clearTimeout(seekTimeout);
      window.clearTimeout(revealTimeout);
      if (presentationRequest) media!.cancelVideoFrameCallback(presentationRequest);
      presentationRequest = 0;
      presentedTime = -1;
      revealTimeout = 0;
      revealTimedOut = false;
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
    function recoverDecoder() {
      if (disposed || motion.matches || !currentSource) return;
      setReady(false);
      if (retriedSource.current === currentSource) {
        unavailable = true;
        setFailed(true);
        return;
      }
      retriedSource.current = currentSource;
      disposed = true;
      setDecoder((previous) => previous + 1);
    }
    function onMediaError() {
      if (disposed || !media!.error || !media!.hasAttribute('src')) return;
      if (media!.error.code === MediaError.MEDIA_ERR_DECODE) {
        recoverDecoder();
        return;
      }
      unavailable = true;
      setReady(false);
      setFailed(true);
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
    function seek() {
      if (
        motion.matches ||
        media!.readyState < 2 ||
        waitingForSeek ||
        media!.seeking ||
        !Number.isFinite(media!.duration)
      )
        return;
      if (!media!.currentSrc.endsWith(currentSource)) return;
      const distance = Math.abs(media!.currentTime - desiredTime);
      if (requestedTime === desiredTime && distance <= 0.5 / HOUSE_ROUTE_FPS) return;
      // Approach a distant target from the preceding picture on both forward
      // and reverse jumps. Ordinary swipes need just one seek.
      const neighbour = desiredTime - 1 / HOUSE_ROUTE_FPS;
      // A newly loaded native player can emit seeked at zero. Verify the
      // neighbour was decoded before advancing to the final picture.
      const priming = primedFor === desiredTime;
      const prime = priming
        ? Math.abs(media!.currentTime - neighbour) > 0.5 / HOUSE_ROUTE_FPS
        : requestedTime !== desiredTime &&
          distance > 6 / HOUSE_ROUTE_FPS &&
          desiredTime >= 1 / HOUSE_ROUTE_FPS;
      const next = prime ? neighbour : desiredTime;
      if (next !== requestedTime) seekAttempts = 0;
      if (seekAttempts >= 3) {
        recoverDecoder();
        return;
      }
      requestedTime = next;
      primedFor = prime ? desiredTime : -1;
      if (priming || distance > 0.5 / HOUSE_ROUTE_FPS) {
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
    function trackFirstPicture() {
      if (shown || presentationRequest || !media!.requestVideoFrameCallback) return;
      presentationRequest = media!.requestVideoFrameCallback((_, picture) => {
        presentationRequest = 0;
        presentedTime = picture.mediaTime;
        wake();
      });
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
      // A project link belongs to the pinned article, including while the camera
      // is travelling between waypoints on either side of it.
      const current = motion.matches
        ? null
        : (projectRanges.find(({ start, end }) => window.scrollY >= start && window.scrollY <= end)
            ?.stopIndex ?? null);
      if (current !== previousLocation) {
        previousLocation = current;
        setLocation(current);
      }
      const reveal = Math.max(
        0,
        Math.min(
          1,
          (window.scrollY - (anchors[1] ?? 0) + viewportHeight * 0.85) / (viewportHeight * 0.85)
        )
      );
      if (reveal !== lastReveal) {
        journey!.style.setProperty('--house-reveal', String(reveal));
        lastReveal = reveal;
      }
      const stopName = houseScrollStops[stop].location;
      if (journey!.dataset.houseStop !== stopName) journey!.dataset.houseStop = stopName;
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
      if (boardFocus !== lastFocus) {
        journey!.style.setProperty('--board-focus', String(boardFocus));
        lastFocus = boardFocus;
      }
      if (journey!.dataset.boardView !== String(boardActive))
        journey!.dataset.boardView = String(boardActive);
      if (!motion.matches) {
        warm();
        if (unavailable) return;
        desiredTime = houseFrameTime(progress, media!.duration);
        if (currentSource) trackFirstPicture();
        seek();
        if (
          !shown &&
          media!.currentSrc.endsWith(currentSource) &&
          media!.readyState >= 2 &&
          !waitingForSeek &&
          !media!.seeking &&
          requestedTime === desiredTime &&
          Math.abs(media!.currentTime - desiredTime) <= 0.5 / HOUSE_ROUTE_FPS
        ) {
          // A native paused player can report the seek before it paints the target.
          // Keep the poster in place until the compositor presents that first picture.
          if (
            !media!.requestVideoFrameCallback ||
            revealTimedOut ||
            Math.abs(presentedTime - desiredTime) < 1 / HOUSE_ROUTE_FPS
          ) {
            shown = true;
            window.clearTimeout(revealTimeout);
            setReady(true);
          } else if (!revealTimeout) {
            // Some paused decoders only send callbacks while playing.
            revealTimeout = window.setTimeout(() => {
              revealTimedOut = true;
              wake();
            }, 220);
          }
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
        retriedSource.current = '';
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
    media.addEventListener('error', onMediaError);
    media.addEventListener('timeupdate', wake);
    media.addEventListener('seeked', onSeeked);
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
      media.removeEventListener('error', onMediaError);
      media.removeEventListener('timeupdate', wake);
      media.removeEventListener('seeked', onSeeked);
      motion.removeEventListener('change', onMotion);
      portrait.removeEventListener('change', changeSource);
      compact.removeEventListener('change', changeSource);
      releaseMedia();
    };
  }, [decoder]);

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
            key={decoder}
            ref={video}
            preload="none"
            muted
            playsInline
            disablePictureInPicture
            aria-hidden
            className={styles.houseVideo}
            data-ready={ready}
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
