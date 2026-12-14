import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatPostDate, type BlogPost } from '@/lib/blog/posts-data';

export function BlogPostCard({ post, related }: { post: BlogPost; related?: boolean }) {
  const Heading = related ? 'h3' : 'h2';
  const titleId = `post-${post.slug}`;

  return (
    <article className="h-full min-w-0">
      <Link
        href={`/blog/${post.slug}`}
        aria-labelledby={titleId}
        aria-describedby={`${titleId}-excerpt`}
        className="group grid h-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 rounded-xl border bg-card p-4 transition-colors hover:border-primary/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:gap-x-5 sm:p-6"
      >
        <time dateTime={post.date} className="text-sm font-medium text-primary">
          {formatPostDate(post.date, 'short')}
        </time>
        <ArrowRight className="row-span-2 mt-1 h-5 w-5 text-primary" aria-hidden />
        <Heading
          id={titleId}
          className="break-words text-balance font-display text-xl font-bold leading-tight group-hover:underline group-hover:underline-offset-4 sm:text-2xl"
        >
          {post.title}
        </Heading>
        <p
          id={`${titleId}-excerpt`}
          className="col-span-2 mt-1 text-sm leading-relaxed text-muted-foreground sm:text-base"
        >
          {post.excerpt}
        </p>
      </Link>
    </article>
  );
}
