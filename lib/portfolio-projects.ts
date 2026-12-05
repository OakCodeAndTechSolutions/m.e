import type { ProjectCategory } from './data';

interface ProjectImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
}

export interface FeaturedProject {
  slug: string;
  title: string;
  summary: string;
  category: string;
  categoryKey: ProjectCategory;
  image: ProjectImage;
  challenge: string;
  approach: string;
  outcome: string;
  technology: string[];
  links: Array<{ label: string; href: string; external?: boolean; nofollow?: boolean }>;
  steps?: Array<{ title: string; description: string }>;
  walkthroughImage?: ProjectImage;
}

export const featuredProjects: FeaturedProject[] = [
  {
    slug: 'wired-home',
    title: 'The wired home',
    summary:
      'An interactive kitchen and lounge where the switches, switchboard and wiring belong to the same simulation.',
    category: 'Interactive web app',
    categoryKey: 'software',
    image: {
      src: '/images/room-poster.jpg',
      alt: 'A 3D kitchen and lounge with an open section of stud wall and a switchboard',
      width: 1905,
      height: 840,
      caption: 'A view of the 3D house you can explore on this site.',
    },
    challenge:
      'Most of an electrical installation disappears behind plaster. I wanted to make the relationship between a switch, its circuit and the room it serves visible in an ordinary home.',
    approach:
      'I built a kitchen and lounge using Blender models and procedural Three.js geometry. The switchboard follows real component dimensions, and a shared circuit state connects its controls to the lights and fixtures around the room. I added first-person controls for keyboard and touch.',
    outcome:
      'You can operate the fittings and follow the exposed wiring in the same space. Open the room to explore freely, or use its guided stops to look more closely at how it was built.',
    technology: ['Blender', 'Three.js', 'React Three Fiber', 'TypeScript'],
    links: [
      { label: 'Explore the house', href: '/#switchboard-showcase' },
      { label: 'Web development services', href: '/services/web-developer-melbourne' },
    ],
  },
  {
    slug: 'electrician-management-app',
    title: 'Electrician Management App',
    summary:
      'Trade software for Australian electricians, with a public calculation workspace called Smythy.',
    category: 'Web app for electricians',
    categoryKey: 'software',
    image: {
      src: '/images/work/electrician-app.webp',
      alt: 'The Smythy website introduces Australian electrical calculators and a worked shed-supply example',
      width: 1280,
      height: 800,
      caption: 'The public Smythy workspace at electricianapp.com.au.',
    },
    challenge:
      'Electrical work involves calculations and records that are easy to split across notes, spreadsheets and single-purpose tools. I wanted to build software around how the work is actually done.',
    approach:
      'I built the original management app with Vue, Nuxt and a Django backend. The public product at the same address now focuses on electrical calculators. Its worked examples follow a single job through several related calculations.',
    outcome:
      'Visitors can work through a shed supply example, open a calculator with its example inputs already entered, and see the assumptions and working alongside the result.',
    technology: ['Vue', 'Nuxt', 'Django', 'Python', 'PostgreSQL'],
    links: [
      {
        label: 'Visit Smythy',
        href: 'https://electricianapp.com.au',
        external: true,
        nofollow: true,
      },
      {
        label: 'Try the worked example',
        href: 'https://electricianapp.com.au/#voltage-example',
        external: true,
        nofollow: true,
      },
      { label: 'App development', href: '/services/app-development-melbourne' },
    ],
    steps: [
      {
        title: 'Open the worked example',
        description:
          'The public homepage gives a shed supply a real context and shows where voltage drop fits into the workflow.',
      },
      {
        title: 'Carry the inputs into the tool',
        description:
          'The example opens the voltage drop calculator with the job inputs already filled in, ready to compare with changes you make.',
      },
      {
        title: 'Review the working',
        description:
          'The result stays next to its inputs and calculation details so you can see how it was arrived at.',
      },
    ],
    walkthroughImage: {
      src: '/images/work/electrician-app-example.webp',
      alt: 'The Smythy voltage drop calculator with the example inputs and output visible',
      width: 1280,
      height: 880,
      caption: 'The voltage drop calculator opened from the public worked example.',
    },
  },
  {
    slug: 'perri-electrics',
    title: 'Perri Electrics',
    summary:
      'A WordPress site that helps customers understand an electrician’s services and make an enquiry.',
    category: 'Client website',
    categoryKey: 'web',
    image: {
      src: '/images/work/perri-electrics.webp',
      alt: 'Perri Electrics website showing the main service introduction and navigation',
      width: 1280,
      height: 800,
      caption: 'The live Perri Electrics website.',
    },
    challenge:
      'A visitor to a trades website wants to know whether the business can do the job, serves their area and can be reached for a quote. Those answers needed to be easy to find on a phone.',
    approach:
      'I used my trade experience to group the service information around work people actually ask for. I built the site in WordPress and Elementor so routine copy and photo updates can be made after handover.',
    outcome:
      'Customers can browse services and find an enquiry route. The owner can keep the site current with familiar editing tools.',
    technology: ['WordPress', 'Elementor'],
    links: [
      { label: 'Visit Perri Electrics', href: 'https://perrielectrics.com', external: true },
      { label: 'Read the build notes', href: '/blog/perri-electrics-website-tradie-developer' },
    ],
  },
  {
    slug: 'zegamame-pokedex',
    title: 'ZegaMame Pokédex',
    summary:
      'A Pokédex interface built around a Raspberry Pi, physical controls and a Python app.',
    category: 'Embedded hardware',
    categoryKey: 'iot',
    image: {
      src: '/images/work/zegamame-schematic.webp',
      alt: 'Diagram connecting physical buttons to Raspberry Pi GPIO and a Python and Tkinter interface, which reads data from PokéAPI',
      width: 1280,
      height: 800,
      caption: 'Architecture diagram based on the source code.',
    },
    challenge:
      'I wanted to build a Pokédex you could navigate with real buttons. The hardware and the application had to feel like one device when browsing entries.',
    approach:
      'I connected a Raspberry Pi button interface to the Python input handler through GPIO. I built the display in Tkinter, with separate browse, detail and favourites views, and used PokéAPI as the data source.',
    outcome:
      'The software supports browsing by ID or name, opening detailed entries and saving favourites. The public repository shows how the button input and interface are wired together in code.',
    technology: ['Raspberry Pi', 'GPIO', 'Python', 'Tkinter', 'PokéAPI'],
    links: [
      {
        label: 'View the source code',
        href: 'https://github.com/Sleuth420/Python-Tkinter-Pokedex',
        external: true,
      },
      { label: 'IoT and hardware services', href: '/services/iot-solutions-melbourne' },
    ],
  },
];
