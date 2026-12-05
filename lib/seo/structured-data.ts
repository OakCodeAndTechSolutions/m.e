import { BASE_URL, ELECTRICAL_REGISTRATION } from '@/lib/site';

const orgId = `${BASE_URL}/#organization`;
const personId = `${BASE_URL}/#person`;

const melbourneAddress = {
  '@type': 'PostalAddress' as const,
  addressLocality: 'Melbourne',
  addressRegion: 'Victoria',
  addressCountry: 'Australia',
};

export const rootStructuredData = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${BASE_URL}/#website`,
    name: 'OakCodeAndTechSolutions',
    url: BASE_URL,
    description:
      'A-Grade licensed electrician and full-stack developer in Melbourne. Residential, commercial, and industrial electrical work, plus websites, apps, cybersecurity, and marketing.',
    publisher: { '@id': orgId },
    inLanguage: 'en-AU',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId,
    name: 'Ricky Oakley',
    jobTitle: 'A-Grade Licensed Electrician & Full-Stack Developer',
    worksFor: { '@id': orgId },
    description:
      'A-Grade licensed electrician and full-stack developer in Melbourne. Residential, commercial, and industrial electrical work, plus websites, apps, cybersecurity, and marketing.',
    url: BASE_URL,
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
      { credentialCategory: 'A-Grade Electrician Licence', identifier: ELECTRICAL_REGISTRATION.electrician },
      { credentialCategory: 'Registered Electrical Contractor', identifier: ELECTRICAL_REGISTRATION.contractor },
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
    name: 'OakCodeAndTechSolutions',
    description:
      'Melbourne-based electrical services, web development, cybersecurity, and marketing.',
    url: BASE_URL,
    logo: `${BASE_URL}/og-image.svg`,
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
