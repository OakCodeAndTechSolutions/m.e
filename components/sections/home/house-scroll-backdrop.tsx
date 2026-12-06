'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import { houseProgressAtScroll, houseScrollStops } from '@/lib/house-scroll-route';
import styles from './immersive-journey.module.css';

export function HouseScrollBackdrop() {
  const video = useRef<HTMLVideoElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [source, setSource] = useState<string>();
  const [ready, setReady] = useState(false);
  const [location, setLocation] = useState<number | null>(null);

  useEffect(() => {
    const media = video.current;
    const surface = layer.current;
    const journey = surface?.closest<HTMLElement>('[data-house-journey]');
    if (!media || !surface || !journey) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let anchors: number[] = [];
    let projectRanges: Array<{ start: number; end: number }> = [];
    let frame = 0;
    let disposed = false;
    let warmed = false;
    let previousLocation: number | null = null;
    let desiredTime = 0;

    function measure() {
      const top =
        (document.querySelector('body header')?.getBoundingClientRect().height ?? 64) + 12;
      anchors = houseScrollStops.map((stop, index) => {
        const element = journey!.querySelector(stop.selector);
        if (!element) return index ? (anchors[index - 1] ?? 0) : 0;
        const rect = element.getBoundingClientRect();
        const arrival = index > 1 && index < houseScrollStops.length - 1 ? rect.height * 0.12 : 0;
        return Math.max(0, rect.top + window.scrollY - top + arrival);
      });
      projectRanges = houseScrollStops.slice(2, 5).flatMap((stop) => {
        const element = journey!.querySelector<HTMLElement>(stop.selector);
        if (element?.dataset.pin !== 'true' || motion.matches) return [];
        const rect = element.getBoundingClientRect();
        return [
          {
            start: rect.top + window.scrollY - top,
            end: rect.bottom + window.scrollY - window.innerHeight + 16,
          },
        ];
      });
      wake();
    }
    function warm() {
      if (warmed || motion.matches || window.scrollY < 8) return;
      warmed = true;
      setSource(
        window.innerWidth < 768 ? '/videos/house-route-mobile.mp4' : '/videos/house-route.mp4'
      );
    }
    function seek() {
      if (
        motion.matches ||
        media!.readyState < 2 ||
        media!.seeking ||
        !Number.isFinite(media!.duration)
      )
        return;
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
      const current = projectRanges.some(
        ({ start, end }) => window.scrollY >= start && window.scrollY <= end
      )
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
              (window.scrollY - (anchors[1] ?? 0) + window.innerHeight * 0.6) /
                (window.innerHeight * 0.6)
            )
          )
        )
      );
      journey!.dataset.houseStop = houseScrollStops[stop].location;
      if (!motion.matches) {
        warm();
        desiredTime =
          progress * Math.max(0, (Number.isFinite(media!.duration) ? media!.duration : 0) - 0.045);
        seek();
      }
    }
    function wake() {
      if (!frame && !disposed) frame = requestAnimationFrame(update);
    }
    function onMotion() {
      if (motion.matches) {
        warmed = false;
        setSource(undefined);
        setReady(false);
      }
      wake();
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
    };
  }, []);

  const stop = location === null ? null : houseScrollStops[location];
  return (
    <>
      <div className={styles.houseEnvironment} aria-hidden>
        <div ref={layer} className={styles.houseLayer} data-house-mode={ready ? 'scrub' : 'poster'}>
          <Image
            src="/images/room-panorama/house-route-poster.webp"
            alt=""
            fill
            unoptimized
            className={styles.housePoster}
          />
          <video
            ref={video}
            src={source}
            preload={source ? 'auto' : 'none'}
            muted
            playsInline
            disablePictureInPicture
            aria-hidden
            className={styles.houseVideo}
            data-ready={ready}
            onLoadedData={() => setReady(true)}
            onError={() => setReady(false)}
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
