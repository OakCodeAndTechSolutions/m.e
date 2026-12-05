import { BlogPostCard } from './BlogPostCard';
import type { BlogPost } from '@/lib/blog/posts-data';

interface BlogPostListProps {
  posts: BlogPost[];
  related?: boolean;
}

/**
 * Component to display a grid of blog post cards
 */
export function BlogPostList({ posts, related }: BlogPostListProps) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.slug} className="min-w-0">
          <BlogPostCard post={post} related={related} />
        </li>
      ))}
    </ul>
  );
}
