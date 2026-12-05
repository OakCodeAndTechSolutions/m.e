import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import roomPoster from '@/public/images/room-poster.jpg';

export default function ImmersiveHero() {
  return (
    <section
      id="immersive-hero"
      className="relative isolate overflow-hidden bg-background text-foreground"
      aria-labelledby="home-heading"
    >
      <div className="pointer-events-none relative h-[clamp(8rem,39vw,18rem)] lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-[68%]">
        <Image
          src={roomPoster}
          alt=""
          fill
          sizes="(min-width: 1024px) 68vw, 100vw"
          fetchPriority="high"
          loading="eager"
          className="object-cover object-[55%_45%] lg:object-[60%_50%]"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(to_top,hsl(var(--background)),transparent_24%)] lg:bg-[linear-gradient(to_right,hsl(var(--background))_0%,hsl(var(--background)/.93)_13%,hsl(var(--background)/.55)_28%,transparent_53%)]"
          aria-hidden
        />
      </div>
      <div className="container relative z-10 flex flex-col items-start pb-8 pt-2 sm:pb-12 lg:min-h-[min(41rem,calc(100svh-4rem))] lg:justify-center lg:py-16">
        <div className="max-w-xl lg:max-w-[51%]">
          <p className="mb-2 text-sm font-semibold tracking-wide text-muted-foreground sm:mb-4">
            Ricky Oakley{' '}
            <span className="mx-1.5" aria-hidden>
              ·
            </span>{' '}
            Melbourne
          </p>
          <h1
            id="home-heading"
            className="font-display text-[clamp(1.85rem,8.6vw,3.8rem)] font-bold leading-[1.05] tracking-[-0.045em] lg:text-[clamp(3rem,4.6vw,4.75rem)]"
          >
            A-Grade electrician.{' '}
            <span className="block text-primary">Web &amp; IoT developer.</span>
          </h1>
          <p className="mt-3 max-w-[31rem] text-pretty text-base leading-relaxed text-muted-foreground sm:mt-5 sm:text-lg">
            I carry out{' '}
            <Link href="/services/electrician-melbourne" className="text-foreground underline decoration-primary/65 underline-offset-4 hover:text-primary">
              electrical installations and repairs
            </Link>{' '}
            across Melbourne, and build{' '}
            <Link href="/services/web-developer-melbourne" className="text-foreground underline decoration-primary/65 underline-offset-4 hover:text-primary">
              websites and apps
            </Link>{' '}
            for businesses.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 sm:mt-7 sm:gap-3">
            <RoomLaunchLink className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 sm:gap-2 sm:px-5">
              Explore the house
              <ArrowUpRight size={16} className="hidden min-[370px]:block" aria-hidden />
            </RoomLaunchLink>
            <Link
              href="#selected-work"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-foreground/45 bg-background px-3 py-2.5 text-sm font-semibold text-foreground hover:border-primary hover:text-primary sm:gap-2 sm:px-5"
            >
              View selected work
              <ArrowDown size={16} className="hidden min-[370px]:block" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
