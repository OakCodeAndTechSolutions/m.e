export const portfolioStops = [
  {
    id: 'intro',
    location: 'Lounge portrait',
    title: 'Meet Ricky',
    description: 'See where electrical work, software and connected hardware come together.',
  },
  {
    id: 'wired-home',
    location: 'Switchboard',
    title: 'Try the wiring',
    description: 'See the switchboard and use Trace wiring to follow a circuit through the wall.',
  },
  {
    id: 'gallery',
    location: 'Lounge TV',
    title: 'Browse selected work',
    description: 'Open the project gallery from the TV.',
  },
  {
    id: 'electrician-management-app',
    location: 'Dining table',
    title: 'See software for the trade',
    description: 'Read about my original job-management app and try the electrical calculators on Smythy.',
  },
  {
    id: 'zegamame-pokedex',
    location: 'Coffee table',
    title: 'Discover a hardware build',
    description: 'See a Pokédex interface built in Python for custom embedded Linux hardware.',
  },
  {
    id: 'publications',
    location: 'Bookshelf',
    title: 'Find the sites I publish',
    description: 'Browse the Australian directories and guides I build and maintain.',
  },
] as const;

export type PortfolioStopId = (typeof portfolioStops)[number]['id'];
