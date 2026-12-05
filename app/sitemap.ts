import { MetadataRoute } from 'next';
import { getAllServiceSlugs } from '@/lib/services';
import { getAllPosts } from '@/lib/blog/posts-data';
import { featuredProjects } from '@/lib/portfolio-projects';
import { BASE_URL } from '@/lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const mainPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      changeFrequency: 'monthly',
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/about`,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/projects`,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/projects/filter/electrical`,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/contact`,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/services`,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/publications`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/pricing`,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/blog`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  const serviceSlugs = getAllServiceSlugs();
  const servicePages: MetadataRoute.Sitemap = serviceSlugs.map((slug) => {
    let priority = 0.7;
    if (slug.includes('electrician-melbourne') || slug.includes('wordpress-developer-melbourne')) {
      priority = 0.9;
    } else if (
      slug.includes('app-development') ||
      slug.includes('web-developer') ||
      slug.includes('iot-solutions')
    ) {
      priority = 0.8;
    }

    return {
      url: `${BASE_URL}/services/${slug}`,
      changeFrequency: 'monthly' as const,
      priority,
    };
  });

  const blogPosts = getAllPosts();
  const blogPages: MetadataRoute.Sitemap = blogPosts.map((post) => {
    const postDate = new Date(post.date).toISOString().split('T')[0];
    return {
      url: `${BASE_URL}/blog/${post.slug}`,
      lastModified: postDate,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    };
  });

  const projectPages: MetadataRoute.Sitemap = featuredProjects.map(({ slug }) => ({
    url: `${BASE_URL}/projects/${slug}`,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...mainPages, ...servicePages, ...blogPages, ...projectPages];
}
