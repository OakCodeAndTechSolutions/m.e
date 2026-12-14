interface Publication {
  name: string;
  url: string;
  description: string;
  stack: string;
}

/** Directories and guides operated by OakCodeAndTechSolutions. */
export const operatedPublications: Publication[] = [
  {
    name: 'Op Shops Hub',
    url: 'https://opshopshub.com',
    stack: 'WordPress, PHP, ACF',
    description: 'Find op shops by suburb, plan a trip on the map and check what you can donate.',
  },
  {
    name: 'Dog Grooming Australia',
    url: 'https://dog-grooming.online',
    stack: 'WordPress, PHP, ACF',
    description:
      'Use the map to find mobile dog groomers and salons near you, then save a shortlist.',
  },
  {
    name: 'Computer Repairs Near Me',
    url: 'https://computerrepairsnear.me',
    stack: 'WordPress, PHP, ACF',
    description: 'Compare local repair shops with technicians who can visit you or help remotely.',
  },
  {
    name: 'Laundry Services Near Me',
    url: 'https://laundryservicesnear.me',
    stack: 'WordPress, PHP, ACF',
    description:
      'Check opening hours, payment options and services at nearby laundromats and dry cleaners.',
  },
  {
    name: 'EV Charger Near Me',
    url: 'https://evchargernear.me',
    stack: 'WordPress, PHP, ACF',
    description:
      'Plan charging stops along your route. Compare plug types, charging speeds and networks.',
  },
  {
    name: 'The Granny Flat Guide',
    url: 'https://thegrannyflatguide.com',
    stack: 'WordPress, PHP',
    description:
      'Estimate a budget for a granny flat and prepare a project brief to share with builders.',
  },
  {
    name: 'Carry On Check',
    url: 'https://carryoncheck.com.au',
    stack: 'Node.js, JavaScript',
    description:
      'Enter the size and weight of your packed bag to compare cabin baggage limits across two flights.',
  },
  {
    name: 'Aussie Coin Guide',
    url: 'https://aussiecoinguide.com.au',
    stack: 'Node.js, JavaScript',
    description:
      'Identify Australian coins by year and design, compare auction results and save your collection on your device.',
  },
];
