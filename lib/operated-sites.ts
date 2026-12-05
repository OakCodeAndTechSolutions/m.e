export interface OperatedSite {
  name: string;
  url: string;
  stack: string;
  publicationDescription: string;
}

export interface Publication {
  name: string;
  url: string;
  description: string;
  stack: string;
}

/** Directories and guides operated by OakCodeAndTechSolutions. */
export const operatedSites: OperatedSite[] = [
  {
    name: 'Op Shops Hub',
    url: 'https://opshopshub.com',
    stack: 'WordPress, PHP, ACF',
    publicationDescription:
      'Australian directory of op shops, thrift stores, and charity retailers. Find stores by suburb and read donation guidance.',
  },
  {
    name: 'Dog Grooming Australia',
    url: 'https://dog-grooming.online',
    stack: 'WordPress, PHP, ACF',
    publicationDescription:
      'Directory of mobile and salon dog groomers across Australia with price guides and location search.',
  },
  {
    name: 'Computer Repairs Near Me',
    url: 'https://computerrepairsnear.me',
    stack: 'WordPress, PHP, ACF',
    publicationDescription:
      'Find local computer repair businesses and read guides to common repair questions.',
  },
  {
    name: 'Laundry Services Near Me',
    url: 'https://laundryservicesnear.me',
    stack: 'WordPress, PHP, ACF',
    publicationDescription:
      'Find Australian laundromats and dry cleaners, with guides to the services they offer.',
  },
  {
    name: 'EV Charger Near Me',
    url: 'https://evchargernear.me',
    stack: 'WordPress, PHP, ACF',
    publicationDescription:
      'Australian EV charger finder with suburb and station pages covering networks across the country.',
  },
  {
    name: 'The Granny Flat Guide',
    url: 'https://thegrannyflatguide.com',
    stack: 'WordPress, PHP',
    publicationDescription:
      'An Australian guide to granny flat costs, planning considerations and builder listings.',
  },
];

export const operatedPublications: Publication[] = operatedSites.map((site) => ({
  name: site.name,
  url: site.url,
  description: site.publicationDescription,
  stack: site.stack,
}));
