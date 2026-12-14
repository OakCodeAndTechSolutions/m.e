import type { Metadata } from 'next';
import type { FeaturedProject } from '@/lib/portfolio-projects';
import { BASE_URL, DEFAULT_OG_IMAGE, SITE_AUTHOR, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';

interface SeoProps {
  title?: string;
  description?: string;
  previewProject?: FeaturedProject;
  type?: 'website' | 'article' | 'profile';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  canonical?: string;
}

export const generateSeoMetadata = ({
  title = 'Melbourne A-Grade Electrician & Web Developer | Ricky Oakley',
  description = SITE_DESCRIPTION,
  previewProject,
  type = 'website',
  publishedTime,
  modifiedTime,
  author = SITE_AUTHOR,
  canonical = BASE_URL,
}: SeoProps = {}): Metadata => {
  const images = [
    {
      url: previewProject
        ? `${BASE_URL}/images/share/${previewProject.slug}.jpg`
        : DEFAULT_OG_IMAGE,
      width: 1200,
      height: 630,
      type: 'image/jpeg',
      alt:
        previewProject?.image.alt ??
        '“Electrician. Developer.” beside Ricky Oakley’s 3D model of a switchboard in a timber wall',
    },
  ];

  return {
    title,
    description,
    metadataBase: new URL(BASE_URL),
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      images,
      type,
      publishedTime,
      modifiedTime,
      authors: [`${BASE_URL}/about`],
      locale: 'en_AU',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },
    alternates: { canonical },
    authors: [{ name: author }],
    creator: author,
    publisher: SITE_NAME,
  };
};
