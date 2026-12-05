import { getImageProps } from 'next/image';
import { cn } from '@/lib/utils';
import roomPoster from '@/public/images/room-poster.jpg';
import roomPosterPortrait from '@/public/images/room-poster-portrait.jpg';

/** Still frame of the idle camera — stands in for the room until WebGL is requested and ready. */
export function RoomPoster({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  const common = { alt: '', fill: true, sizes: '100vw', className: 'object-cover' } as const;
  const { props: wide } = getImageProps({
    ...common,
    src: roomPoster,
    loading: priority ? 'eager' : 'lazy',
    fetchPriority: priority ? 'high' : undefined,
  });
  const { props: portrait } = getImageProps({ ...common, src: roomPosterPortrait });
  return (
    <picture className={cn('absolute inset-0 bg-[#283c3b]', className)}>
      <source
        media="(max-aspect-ratio: 18/25)"
        srcSet={portrait.srcSet ?? portrait.src}
        sizes={portrait.sizes}
      />
      <img {...wide} alt="" />
    </picture>
  );
}
