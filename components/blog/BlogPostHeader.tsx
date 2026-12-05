import type { BlogPost } from '@/lib/blog/posts-data';

export function BlogPostHeader({ post }: { post: BlogPost }) {
  const formattedDate = new Intl.DateTimeFormat('en-AU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(post.date));

  return (
    <header className="mb-6 border-b pb-5 sm:mb-8 sm:pb-7">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-muted-foreground">
        <span>By {post.author}</span>
        <span aria-hidden>·</span>
        <time dateTime={post.date}>{formattedDate}</time>
      </div>
      <h1 className="text-balance font-display text-[clamp(2rem,5.6vw,4rem)] font-bold leading-[1.1] tracking-tight">
        {post.title}
      </h1>
      <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
        {post.excerpt}
      </p>
    </header>
  );
}
