import type { Metadata } from 'next';
import Link from 'next/link';
import { X } from 'lucide-react';
import { BlogPostList } from '@/components/blog/BlogPostList';
import { getAllPosts, getPostsByTag, generateBlogListMetadata } from '@/lib/blog/posts-data';

export const metadata: Metadata = generateBlogListMetadata();

interface BlogPageProps {
  searchParams: Promise<{ tag?: string | string[] }>;
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const params = await searchParams;
  const tag = typeof params.tag === 'string' ? params.tag : params.tag?.[0];

  const posts = tag ? getPostsByTag(tag) : getAllPosts();

  return (
    <section className="container pb-12 pt-8 sm:pb-20 sm:pt-16" aria-labelledby="blog-heading">
      <header className="mb-6 max-w-2xl sm:mb-10">
        <h1 id="blog-heading" className="display-xl font-display font-bold">
          Blog
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
          Project stories, electrical guides and notes on building websites and software.
        </p>
      </header>
      {tag && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-surface-1 p-3 sm:px-4">
          <p className="min-w-0 break-words text-sm text-muted-foreground">
            Tagged <strong className="font-semibold text-foreground">{tag}</strong>
          </p>
          <Link
            href="/blog"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            <X size={16} aria-hidden /> Clear filter
          </Link>
        </div>
      )}
      {posts.length > 0 ? (
        <BlogPostList posts={posts} />
      ) : (
        <p className="rounded-xl border border-dashed p-5 text-muted-foreground">
          No posts match this tag.
        </p>
      )}
    </section>
  );
}
