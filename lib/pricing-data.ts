import type { ProjectType } from './contact-form';

interface PricingOffer {
  id: string;
  name: string;
  price: string;
  priceNote?: string;
}

export interface PricingTier extends PricingOffer {
  subtitle: string;
  features: string[];
  highlighted?: boolean;
}

export interface PricingPackageSection {
  id: string;
  services: ProjectType[];
  title: string;
  description: string;
  tiers: PricingTier[];
  callout?: PricingOffer & {
    ctaLabel: string;
  };
  examples?: Array<{ title: string; description: string; service: ProjectType; ctaLabel: string }>;
}

export interface ElectricalRate {
  label: string;
  rate: string;
}

export interface OtherServiceOffering extends PricingOffer {
  service: ProjectType;
  priceNote: string;
  features: string[];
}

export const pricingNavItems = [
  { id: 'wordpress', label: 'WordPress' },
  { id: 'custom-development', label: 'Custom Development' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'other-services', label: 'Other Services' },
] as const;

export const packageSections: PricingPackageSection[] = [
  {
    id: 'wordpress',
    services: ['website'],
    title: 'WordPress Packages',
    description:
      'Choose a WordPress package by page count, online shop features and how much support you need after launch.',
    tiers: [
      {
        id: 'wordpress-single-page',
        name: 'Single-page Website',
        price: '$1,200',
        subtitle: 'A simple online presence for your business',
        features: [
          'Single page WordPress site',
          'Layout for mobile and desktop',
          'Contact form',
          'Basic SEO setup',
          '1 week delivery',
          '30 days support',
        ],
      },
      {
        id: 'wordpress-business',
        name: 'Business Website',
        price: '$2,800',
        subtitle: 'More pages, content and online selling',
        highlighted: true,
        features: [
          '5-8 page WordPress site',
          'Custom theme design',
          'WooCommerce integration',
          'Expanded on-page SEO setup',
          'Contact forms + newsletter',
          '2-3 weeks delivery',
          '60 days support',
        ],
      },
      {
        id: 'wordpress-larger',
        name: 'Larger Website',
        price: '$5,500',
        subtitle: 'More content and custom functionality',
        features: [
          '10+ page WordPress site',
          'Fully custom theme',
          'E-commerce integration',
          '4-6 weeks delivery',
          '90 days support',
        ],
      },
    ],
    callout: {
      id: 'wordpress-custom',
      name: 'Custom WordPress build',
      price: 'From $8,000',
      ctaLabel: 'Request a custom quote',
    },
  },
  {
    id: 'custom-development',
    services: ['custom_app', 'website'],
    title: 'Custom Development Rates',
    description:
      'For a new website or app, tell me what your customers or team need to do. I’ll confirm the scope, cost and timing in your quote. The hourly rates below depend on the complexity of the work.',
    examples: [
      {
        title: 'Business website',
        description:
          'On the Perri Electrics site, customers can choose an appliance, request a quote or follow up a booking made through a store. Tell me what customers need to do on your site.',
        service: 'website',
        ctaLabel: 'Request a website quote',
      },
      {
        title: 'Custom web app',
        description:
          'Smythy turns site measurements into a printable report. If you want to replace a spreadsheet or paper form, tell me what goes into it and who needs the result.',
        service: 'custom_app',
        ctaLabel: 'Request an app quote',
      },
    ],
    tiers: [
      {
        id: 'development-small',
        name: 'Small Project',
        price: '$120',
        priceNote: 'per hour',
        subtitle: 'Fixes and small additions',
        features: [
          'Bug fixes',
          'Small feature additions',
          'Code reviews',
          'Simple integrations',
          'Quick consultations',
        ],
      },
      {
        id: 'development-medium',
        name: 'Medium Project',
        price: '$140',
        priceNote: 'per hour',
        subtitle: 'Custom apps and integrations',
        highlighted: true,
        features: [
          'Custom applications',
          'API development',
          'Database design',
          'Complex integrations',
          'Performance improvements',
        ],
      },
      {
        id: 'development-large',
        name: 'Large Project',
        price: '$160',
        priceNote: 'per hour',
        subtitle: 'Complex systems and ongoing development',
        features: [
          'Full-stack applications',
          'Business software development',
          'System architecture and planning',
          'Technical team leadership',
          'Ongoing project coordination',
        ],
      },
    ],
  },
];

export const electricalRates: ElectricalRate[] = [
  { label: 'Residential', rate: 'From $85/hour' },
  { label: 'Commercial', rate: 'From $95/hour' },
  { label: 'Industrial', rate: 'From $110/hour' },
  { label: 'Urgent callouts (by appointment)', rate: 'From $120/hour' },
];

export const electricalServicesList = [
  'Commercial installations and fit-outs',
  'Industrial systems and three-phase work',
  'Electrical maintenance',
  'Fault finding and repairs',
  'Switchboard upgrades',
  'New construction wiring',
  'Renovation projects',
  'Safety inspections',
  'Smart home integration',
];

export const otherServiceOfferings: OtherServiceOffering[] = [
  {
    id: 'digital-marketing',
    service: 'marketing',
    name: 'Digital Marketing',
    price: 'From $800',
    priceNote: 'per month',
    features: [
      'Content planning',
      'Website copy',
      'Analytics and reporting',
      'Search visibility reviews',
    ],
  },
  {
    id: 'cad-design',
    service: 'design',
    name: '3D Design & CAD',
    price: 'From $90',
    priceNote: 'per hour',
    features: [
      'Technical drawings',
      '3D modelling in Blender',
      'CAD designs',
      'Website and presentation assets',
    ],
  },
  {
    id: 'cybersecurity',
    service: 'security',
    name: 'Cybersecurity',
    price: 'From $150',
    priceNote: 'per hour',
    features: [
      'Website security reviews',
      'Scoped vulnerability testing',
      'Access and backup checks',
      'Security fixes and advice',
    ],
  },
  {
    id: 'it-setup',
    service: 'it_setup',
    name: 'IT & Business Setup',
    price: 'From $120',
    priceNote: 'per hour',
    features: ['Email setup', 'Domain management', 'Server configuration', 'Business systems'],
  },
  {
    id: 'embedded-systems',
    service: 'embedded',
    name: 'Embedded Systems',
    price: 'From $100',
    priceNote: 'per hour',
    features: [
      'IoT solutions',
      'Raspberry Pi projects',
      'Arduino development',
      'Hardware integration',
    ],
  },
];

const pricingOffers = [
  ...packageSections.flatMap(({ tiers, callout, services }) =>
    [...tiers, ...(callout ? [callout] : [])].map((offer) => ({ offer, services }))
  ),
  ...otherServiceOfferings.map((offer) => ({ offer, services: [offer.service] })),
];

export function getPricingOffer(
  id: string | null | undefined,
  service: string
): PricingOffer | undefined {
  return pricingOffers.find(
    ({ offer, services }) => offer.id === id && services.some((value) => value === service)
  )?.offer;
}

export function offerPrice(offer: PricingOffer) {
  return [offer.price, 'AUD', offer.priceNote].filter(Boolean).join(' ');
}

export function servicePricingHref(service: ProjectType, slug: string) {
  if (service === 'electrical') return '/pricing#electrical';
  if (slug === 'wordpress-developer-melbourne') return '/pricing#wordpress';
  if (service === 'website') return '/pricing?service=website#custom-development';
  if (service === 'custom_app') return '/pricing#custom-development';
  const offering = otherServiceOfferings.find((offer) => offer.service === service);
  return `/pricing#${offering?.id ?? 'other-services'}`;
}
