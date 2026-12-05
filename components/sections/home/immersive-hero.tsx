import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { RoomLaunchLink } from '@/components/ui/room-launch-link';
import roomPoster from '@/public/images/room-poster.jpg';

export default function ImmersiveHero() {
  return (
    <section
      id="immersive-hero"
      className="relative isolate overflow-hidden bg-[#192d2f] text-[#f7f2e9]"
      aria-labelledby="home-heading"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[clamp(15rem,58vw,31rem)] lg:inset-y-0 lg:left-auto lg:h-full lg:w-[76%]">
        <Image
          src={roomPoster}
          alt=""
          fill
          sizes="(min-width: 1024px) 76vw, 100vw"
          fetchPriority="high"
          loading="eager"
          className="object-cover object-[55%_45%] lg:object-[60%_50%]"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgba(25,45,47,.4)_59%,#192d2f_98%)] lg:bg-[linear-gradient(90deg,#192d2f_0%,rgba(25,45,47,.94)_12%,rgba(25,45,47,.52)_30%,transparent_55%)]"
          aria-hidden
        />
      </div>
      <div className="container relative z-10 flex flex-col items-start pb-8 pt-[clamp(8.75rem,41vw,21rem)] sm:pb-12 lg:min-h-[min(43rem,calc(100svh-4rem))] lg:justify-center lg:py-20">
        <div className="max-w-xl lg:max-w-[41rem]">
          <p className="mb-3 text-sm font-semibold tracking-wide text-[#ffdbac] sm:mb-5">
            Ricky Oakley{' '}
            <span className="mx-1.5 text-[#baab98]" aria-hidden>
              ·
            </span>{' '}
            Melbourne
          </p>
          <h1
            id="home-heading"
            className="font-display text-[clamp(2.25rem,9.8vw,4rem)] font-semibold leading-[1.02] tracking-[-0.055em] lg:text-[clamp(3.75rem,5.5vw,5rem)]"
          >
            I wire homes.{' '}
            <span className="block text-[#f3cd9d]">I build what runs inside them.</span>
          </h1>
          <p className="mt-4 max-w-[32rem] text-pretty text-base leading-relaxed text-[#e0e4db] sm:mt-6 sm:text-lg">
            A-Grade electrician and developer. Explore my work in a house I built in 3D.
          </p>
          <div className="mt-5 flex flex-col gap-2 min-[370px]:flex-row sm:mt-8 sm:gap-3">
            <RoomLaunchLink className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-[#f4cc98] px-3.5 py-2.5 text-sm font-semibold text-[#242017] transition-colors hover:bg-[#ffe0b7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f4cc98] focus-visible:ring-offset-4 focus-visible:ring-offset-[#192d2f] sm:gap-3 sm:px-5">
              Explore the house
              <ArrowUpRight size={18} aria-hidden />
            </RoomLaunchLink>
            <Link
              href="#selected-work"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-white/45 bg-[#192d2f]/60 px-3.5 py-2.5 text-sm font-semibold text-[#f7f2e9] transition-colors hover:bg-[#31474a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f4cc98] focus-visible:ring-offset-4 focus-visible:ring-offset-[#192d2f] sm:gap-3 sm:px-5"
            >
              View selected work
              <ArrowDown size={17} aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
