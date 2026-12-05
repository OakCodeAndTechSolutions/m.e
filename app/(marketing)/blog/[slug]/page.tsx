import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { BlogPostHeader } from '@/components/blog/BlogPostHeader';
import { BlogPostContent } from '@/components/blog/BlogPostContent';
import { BlogPostList } from '@/components/blog/BlogPostList';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import {
  getAllPostSlugs,
  getPostBySlug,
  getAllPosts,
  generatePostMetadata,
} from '@/lib/blog/posts-data';
import { BASE_URL } from '@/lib/site';

export async function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const metadata = generatePostMetadata(slug);

  if (!metadata) {
    return { title: 'Post Not Found' };
  }

  return metadata;
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = getAllPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3);

  const breadcrumbItems = [
    { name: 'Home', url: BASE_URL },
    { name: 'Blog', url: `${BASE_URL}/blog` },
    { name: post.title, url: `${BASE_URL}/blog/${post.slug}` },
  ];
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems.map(({ name, url }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: url,
    })),
  };

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    author: { '@type': 'Person', name: post.author },
    publisher: {
      '@id': `${BASE_URL}/#organization`,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${BASE_URL}/blog/${post.slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([articleSchema, breadcrumbSchema]) }}
      />
      <article className="container max-w-3xl pb-10 pt-4 sm:pb-16 sm:pt-8">
        <Link
          href="/blog"
          className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline sm:mb-5"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden /> All posts
        </Link>
        <BlogPostHeader post={post} />
        <BlogPostContent content={post.content} className="break-words" />
        {post.slug === 'perri-electrics-website-tradie-developer' && (
          <Link
            href="/projects/perri-electrics"
            className="mt-5 flex min-h-14 items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            See the Perri Electrics project <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
        )}
        {post.tags.length > 0 && (
          <nav aria-label="Article tags" className="mt-6 flex flex-wrap gap-2 border-t pt-4">
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-3 py-2 text-sm font-medium text-primary hover:border-primary/60"
              >
                {tag}
              </Link>
            ))}
          </nav>
        )}
      </article>

      {relatedPosts.length > 0 && (
        <section aria-labelledby="more-posts" className="border-t bg-surface-1 py-9 sm:py-14">
          <div className="container max-w-5xl">
            <h2 id="more-posts" className="display-md mb-4 font-display font-bold">
              More from the blog
            </h2>
            <BlogPostList posts={relatedPosts} related />
          </div>
        </section>
      )}
    </>
  );
}
