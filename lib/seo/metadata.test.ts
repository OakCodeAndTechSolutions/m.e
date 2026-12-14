import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { expect, test } from 'vitest';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { featuredProjects } from '@/lib/portfolio-projects';
import { generateServiceMetadata, servicePages } from '@/lib/services';
import { BASE_URL, DEFAULT_OG_IMAGE } from '@/lib/site';

test('service breadcrumb data is in the initial HTML, including punctuation in page titles', () => {
  const items = [
    { name: 'Home', url: BASE_URL },
    { name: 'Services', url: `${BASE_URL}/services` },
    { name: 'Design & development <demo>', url: `${BASE_URL}/services/design` },
  ];
  const html = renderToStaticMarkup(createElement(Breadcrumbs, { items }));
  const data = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
  expect(data).toContain('\\u003cdemo>');
  expect(JSON.parse(data!)).toMatchObject({
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ name, url }, index) => ({
      position: index + 1,
      name,
      item: url,
    })),
  });
});

test('social cards have matching local JPEG files and accessible descriptions', async () => {
  for (const previewProject of [undefined, ...featuredProjects]) {
    const url = previewProject
      ? `${BASE_URL}/images/share/${previewProject.slug}.jpg`
      : DEFAULT_OG_IMAGE;
    const { width, height, format } = await sharp(`public${new URL(url).pathname}`).metadata();
    expect({ width, height, format }).toEqual({ width: 1200, height: 630, format: 'jpeg' });
    const images = [{ url, width, height, type: 'image/jpeg', alt: expect.stringMatching(/\S/) }];
    expect(generateSeoMetadata({ previewProject })).toMatchObject({
      openGraph: { images },
      twitter: { images },
    });
  }
});

test('service pages share their featured example but retain their own canonical link', () => {
  for (const { slug, exampleProject } of Object.values(servicePages)) {
    const canonical = `${BASE_URL}/services/${slug}`;
    const url = exampleProject
      ? `${BASE_URL}/images/share/${exampleProject.slug}.jpg`
      : DEFAULT_OG_IMAGE;
    expect(generateServiceMetadata(slug)).toMatchObject({
      alternates: { canonical },
      openGraph: { url: canonical, images: [{ url }] },
    });
  }
});
