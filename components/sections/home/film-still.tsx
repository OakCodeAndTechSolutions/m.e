import Image from 'next/image';
import { houseFramingMedia, houseStillSource } from '@/lib/house-scroll-route';

/** One rendered camera stop, framed for the current screen exactly as the film is. */
export function FilmStill({
  stop,
  alt = '',
  priority = false,
  className,
  imageClassName,
}: {
  stop: string;
  alt?: string;
  priority?: boolean;
  className?: string;
  imageClassName?: string;
}) {
  return (
    <picture className={className}>
      <source
        media={houseFramingMedia.portrait}
        srcSet={houseStillSource('portrait', stop)}
        type="image/webp"
      />
      <source
        media={houseFramingMedia.square}
        srcSet={houseStillSource('square', stop)}
        type="image/webp"
      />
      <Image
        src={houseStillSource('landscape', stop)}
        alt={alt}
        fill
        unoptimized
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        className={imageClassName}
      />
    </picture>
  );
}
