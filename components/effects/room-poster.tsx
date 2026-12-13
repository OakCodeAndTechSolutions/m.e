import { houseFramingMedia, houseStillSource } from '@/lib/house-scroll-route';
import type { PortfolioStopId } from '@/lib/portfolio-tour';
import { entryFilmStop } from '@/lib/room-entry';
import { cn } from '@/lib/utils';

/** The landing film's own picture of a stop. The live room opens behind it on the same camera. */
export function RoomPoster({ stop, className }: { stop?: PortfolioStopId; className?: string }) {
  const id = entryFilmStop(stop);
  return (
    <picture className={cn('absolute inset-0 bg-[#1b1713]', className)}>
      <source media={houseFramingMedia.portrait} srcSet={houseStillSource('portrait', id)} />
      <source media={houseFramingMedia.square} srcSet={houseStillSource('square', id)} />
      <img src={houseStillSource('landscape', id)} alt="" className="h-full w-full object-cover" />
    </picture>
  );
}
