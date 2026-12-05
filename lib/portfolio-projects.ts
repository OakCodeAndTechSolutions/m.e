export type ProjectCategory = 'electrical' | 'software' | 'web' | 'iot';

interface ProjectImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
}

interface ProjectDetails {
  title: string;
  summary: string;
  categoryKey: ProjectCategory;
  technology: string[];
  links: Array<{ label: string; href: string; external?: boolean; nofollow?: boolean }>;
}

interface CaseStudy extends ProjectDetails {
  category: string;
  image: ProjectImage;
  challenge: string;
  approach: string;
  outcome: string;
  steps?: Array<{ title: string; description: string }>;
  walkthroughImage?: ProjectImage;
}

export type FeaturedProject = CaseStudy & { slug: string };
export type ArchiveProject = ProjectDetails & { slug: string };

const catalogue: Record<string, CaseStudy | ProjectDetails> = {
  'electrician-management-app': {
    title: 'Electrician Management App',
    summary:
      'I built an app for quotes, job tracking and site calculations. The public site now opens Smythy’s electrical calculators.',
    category: 'Web app for electricians',
    categoryKey: 'software',
    image: {
      src: '/images/work/electrician-app.webp',
      alt: 'The Smythy website introduces Australian electrical calculators and a worked shed-supply example',
      width: 1280,
      height: 800,
      caption: 'An earlier version of Smythy’s homepage, showing a worked shed supply example.',
    },
    challenge:
      'A quote, a task list and a calculation can all belong to the same electrical job. I wanted to keep those records together.',
    approach:
      'I built the original management app with Vue, Nuxt and a Django backend. Its former web address now takes you to Smythy, where you can use the calculators and follow a worked example.',
    outcome:
      'The live example runs from a switchboard to a workshop. Change the route length, current or conductor size to see the voltage at the load, then open the full calculator with those inputs.',
    technology: ['Vue', 'Nuxt', 'Django', 'Python', 'PostgreSQL'],
    links: [
      {
        label: 'Try the electrical calculators',
        href: 'https://smythy.app/',
        external: true,
        nofollow: true,
      },
      {
        label: 'Try the worked example',
        href: 'https://smythy.app/#voltage-example',
        external: true,
        nofollow: true,
      },
      { label: 'App development', href: '/services/app-development-melbourne' },
    ],
    steps: [
      {
        title: 'Open the worked example',
        description:
          'On Smythy’s homepage, the workshop diagram shows the run from the board to the load. The calculator sits beside it.',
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
  'perri-electrics': {
    title: 'Perri Electrics',
    summary:
      'A WordPress website for a Melbourne electrician. Customers can find appliance installations, rental safety audits and the areas Perri services.',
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
      'Someone replacing an oven needs to know whether Perri installs that appliance, works in their suburb and can quote for the job. Those answers had to be easy to find on a phone.',
    approach:
      'I used my trade experience to group the service information around work people actually ask for. I built the site in WordPress and Elementor so routine copy and photo updates can be made after handover.',
    outcome:
      'The homepage groups appliance installations, residential work and rental safety audits. Customers can go straight to the contact page, and the owner can edit service details in WordPress.',
    technology: ['WordPress', 'Elementor'],
    links: [
      { label: 'Visit Perri Electrics', href: 'https://perrielectrics.com', external: true },
      { label: 'Read the build notes', href: '/blog/perri-electrics-website-tradie-developer' },
    ],
  },
  'zegamame-pokedex': {
    title: 'ZegaMame Pokédex',
    summary: 'A Pokédex interface built around a Raspberry Pi, physical controls and a Python app.',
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
  'reaching-out-inner-west': {
    title: 'Reaching Out In The Inner West',
    summary:
      'A WordPress site for a Footscray food relief charity. Visitors can find meal service times, donate food or funds and volunteer.',
    links: [
      {
        external: true,
        label: 'Visit Site',
        href: 'https://reachingoutintheinnerwestofmelbourne.com.au',
      },
    ],
    technology: ['WordPress', 'Elementor'],
    categoryKey: 'web',
  },
  'glazey-jewellery': {
    title: 'GlazeyJewellery.com',
    summary:
      'A Shopify store for a jewellery brand, with product browsing and checkout designed for mobile and desktop.',
    links: [{ external: true, label: 'Visit Site', href: 'https://glazeyjewellery.com' }],
    technology: ['Shopify'],
    categoryKey: 'web',
  },
  'electrovision-australia': {
    title: 'Electrovision Australia',
    summary:
      'I built this WordPress site for an electrical contractor to describe its services and collect quote requests.',
    links: [],
    technology: ['WordPress'],
    categoryKey: 'web',
  },
  'wedding-rsvp': {
    title: 'Wedding & RSVP Website',
    summary:
      'A private wedding website where guests can view event details and RSVP, and the organisers can track attendance.',
    links: [{ label: 'Private Project', href: '#' }],
    technology: ['WordPress'],
    categoryKey: 'web',
  },
  'max-trans-portable-homes': {
    title: 'Max Trans Portable Homes',
    summary:
      'A WordPress website for MaxTrans. Visitors can compare granny flat kits, view their specifications and enquire about a build.',
    links: [
      { external: true, label: 'Visit Site', href: 'https://maxtrans.com.au', nofollow: true },
    ],
    technology: ['WordPress', 'Elementor'],
    categoryKey: 'web',
  },
  'perfect-circle': {
    title: 'Perfect Circle',
    summary:
      'A browser game that scores how closely a hand-drawn shape matches a circle, with feedback as you play.',
    links: [
      { external: true, label: 'Visit Site', href: 'https://sleuth420.github.io/perfect-circle/' },
    ],
    technology: ['JavaScript', 'Canvas', 'HTML/CSS'],
    categoryKey: 'software',
  },
  'grow-y': {
    title: 'Grow-y',
    summary:
      'A browser game where a garden grows in real time. Choose a seed, water and feed the plant, then harvest it when it’s ready.',
    links: [{ external: true, label: 'Play Grow-y', href: 'https://www.growy.xyz/' }],
    technology: ['Next.js', 'React'],
    categoryKey: 'software',
  },
};

const projects = Object.entries(catalogue).map(([slug, details]) => ({ slug, ...details }));

export const featuredProjects = projects.filter(
  (project): project is FeaturedProject => 'challenge' in project
);
export const archiveProjects = projects.filter((project) => !('challenge' in project));
