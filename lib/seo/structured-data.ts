import {
  BASE_URL,
  DEFAULT_OG_IMAGE,
  ELECTRICAL_REGISTRATION,
  SITE_AUTHOR,
  SITE_DESCRIPTION,
  SITE_NAME,
} from '@/lib/site';

const orgId = `${BASE_URL}/#organization`;
const personId = `${BASE_URL}/#person`;

const melbourneAddress = {
  '@type': 'PostalAddress' as const,
  addressLocality: 'Melbourne',
  addressRegion: 'Victoria',
  addressCountry: 'AU',
};

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function breadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ name, url }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: url,
    })),
  };
}

export const rootStructuredData = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${BASE_URL}/#website`,
    name: SITE_NAME,
    alternateName: 'Oak Code And Tech Solutions',
    url: BASE_URL,
    description: SITE_DESCRIPTION,
    publisher: { '@id': orgId },
    inLanguage: 'en-AU',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId,
    name: SITE_AUTHOR,
    jobTitle: 'A-Grade Licensed Electrician & Full-Stack Developer',
    worksFor: { '@id': orgId },
    url: `${BASE_URL}/about`,
    address: melbourneAddress,
    knowsAbout: [
      'Licensed electrical work',
      'Residential, commercial, and industrial electrical installations',
      'Data cabling and smart home wiring',
      'WordPress and custom web development',
      'React and Next.js applications',
      'Cybersecurity',
      'Digital marketing and SEO',
      'Embedded systems and IoT',
    ],
    sameAs: ['https://github.com/Sleuth420'],
    hasCredential: [
      {
        credentialCategory: 'A-Grade Electrician Licence',
        identifier: ELECTRICAL_REGISTRATION.electrician,
      },
      {
        credentialCategory: 'Registered Electrical Contractor',
        identifier: ELECTRICAL_REGISTRATION.contractor,
      },
    ].map((credential) => ({
      '@type': 'EducationalOccupationalCredential',
      ...credential,
      recognizedBy: { '@type': 'Organization', name: 'Energy Safe Victoria' },
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'Electrician'],
    '@id': orgId,
    name: SITE_NAME,
    alternateName: 'Oak Code And Tech Solutions',
    description:
      'Melbourne-based electrical services, web development, cybersecurity, and marketing.',
    url: BASE_URL,
    logo: `${BASE_URL}/icon.svg`,
    image: DEFAULT_OG_IMAGE,
    address: melbourneAddress,
    areaServed: { '@type': 'City', name: 'Melbourne' },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: `${BASE_URL}/contact`,
      areaServed: 'AU',
      availableLanguage: 'English',
    },
  },
];
