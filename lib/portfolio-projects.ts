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
  enquiryCategories?: ProjectCategory[];
  image: ProjectImage;
  challenge: string;
  approach: string;
  outcome: string;
  chapterTitles: [string, string, string];
  technologyHeading?: string;
  inspection?: {
    heading: string;
    notes: Array<{
      title: string;
      detail: string;
      focus: string;
      href: string;
      linkLabel: string;
    }>;
  };
  steps?: Array<{ title: string; description: string }>;
  walkthroughImage?: ProjectImage;
}

export type FeaturedProject = CaseStudy & { slug: string };
export type ArchiveProject = ProjectDetails & { slug: string };

const catalogue: Record<string, CaseStudy | ProjectDetails> = {
  'interactive-house': {
    title: 'How I built the interactive house',
    summary:
      'Explore a 3D simulation of a Melbourne home. Follow a circuit from the switchboard to the kitchen lights and see how I built it in Blender and Next.js.',
    category: 'Interactive website · 3D demonstration',
    categoryKey: 'web',
    enquiryCategories: ['electrical', 'web'],
    image: {
      src: '/images/house-film/landscape-open-board.webp',
      alt: 'A 3D render of an open switchboard between timber studs, with the schedule on the door and the cover beside it',
      width: 2400,
      height: 1350,
      caption:
        'The finished Blender render with printed labels, metal connections and the last light of the day.',
    },
    challenge:
      'Once the plaster goes up, the wiring disappears. In the simulation, choose “Trace wiring”, select “Dishwasher” and tap “View dishwasher plug”. You can follow the circuit from the board to the socket inside the kitchen cupboard.',
    approach:
      'I modelled the enclosure, rail and switches in Blender using millimetre dimensions. Blender and the website read the same list of circuits, so the labels on the board match the cables you trace and the lights you control.',
    outcome:
      'I rendered the homepage film in Blender. The Next.js site loads the interactive scene when you choose to explore. Three.js draws the room as you move, so you can inspect it by touch or keyboard. With reduced motion on, the homepage shows stills.',
    chapterTitles: [
      'What’s behind the wall?',
      'Matching each label to its circuit',
      'From film to interactive room',
    ],
    technology: ['Blender', 'Three.js', 'React Three Fiber', 'TypeScript', 'Next.js'],
    links: [
      { label: 'Inspect the switchboard in 3D', href: '/#explore' },
      { label: 'Website development', href: '/services/web-developer-melbourne' },
      { label: 'Electrical experience', href: '/projects/filter/electrical' },
    ],
  },
  'electrician-management-app': {
    title: 'Electrician Management App',
    summary:
      'I built an app for quotes, job tracking and site calculations. Its web address is now home to Smythy’s electrical calculators.',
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
      'When I went back to a job, I wanted the quote, task list and calculations in one place. That way I could check the figures I’d used for the quote while I was on site.',
    approach:
      'I built the job-management interface in Vue and Nuxt, with Django and PostgreSQL behind it. It brought quoting, job tracking and electrical calculations into the same application.',
    outcome:
      'The original app’s public address now opens Smythy. The screenshots on this page show its electrical calculators. Its worked example follows a cable run from a switchboard to a workshop, then carries the inputs into the voltage drop tool.',
    chapterTitles: [
      'Why I built a job record',
      'The original management app',
      'What you can open today',
    ],
    technologyHeading: 'Original management app stack',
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
          'The result sits alongside the inputs and calculation steps, so you can see how each change affects the answer.',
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
      'A WordPress site for a Melbourne electrician. Customers can check their suburb, find appliance installation services and request a quote.',
    category: 'Client website · WordPress',
    categoryKey: 'web',
    image: {
      src: '/images/work/perri-electrics.webp',
      alt: 'Perri Electrics website showing the main service introduction and navigation',
      width: 1280,
      height: 800,
      caption:
        'Perri Electrics’ homepage gives visitors a choice between browsing services and going straight to an enquiry.',
    },
    challenge:
      'Someone replacing an oven needs to know whether Perri installs that appliance, works in their suburb and can quote for the job. Those answers had to be easy to find on a phone.',
    approach:
      'I grouped pages by the jobs customers ask electricians about, from appliance installations to rental safety audits. I built the site in WordPress with Elementor so Perri could edit those pages after handover.',
    outcome:
      'Perri can update a service description or replace a photo in Elementor. The service pages have their own addresses, so the owner can send a customer straight to the relevant installation or audit.',
    chapterTitles: ['Replacing an oven', 'Organising the service pages', 'Handover to Perri'],
    inspection: {
      heading: 'Two routes from the homepage',
      notes: [
        {
          title: 'Find the right service',
          detail:
            'The Services link takes visitors to a list of jobs. Someone replacing an oven can go straight to appliance installations.',
          focus: '86% 4%',
          href: 'https://perrielectrics.com/services/',
          linkLabel: 'See Perri’s service pages',
        },
        {
          title: 'Go straight to an enquiry',
          detail:
            'The opening photo carries two links. Contact gives someone who already knows the job a direct route to Perri, while View All Services lets them check the scope first.',
          focus: '50% 84%',
          href: 'https://perrielectrics.com/contact/',
          linkLabel: 'See Perri’s contact page',
        },
      ],
    },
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
      'A Python input handler maps the Pi’s GPIO inputs to actions. The same A button can open the selected entry while browsing, and the B button returns to the preceding view. Tkinter handles what appears on screen.',
    outcome:
      'The browser loads entries in batches of twenty. You can search the list, open an entry and mark it as a favourite. A local database and cached PokéAPI requests let the display reuse data it has already fetched.',
    chapterTitles: [
      'A Pokédex for physical buttons',
      'One input handler, several views',
      'Browsing the collection',
    ],
    inspection: {
      heading: 'Follow a button press',
      notes: [
        {
          title: 'A physical input',
          detail:
            'The directional buttons and A, B, Start and Select each have a GPIO input. The A button is mapped to BCM 26 in the input handler.',
          focus: '14% 54%',
          href: 'https://github.com/Sleuth420/Python-Tkinter-Pokedex/blob/33e2a9458ff943be6f5b25de1d25d44c94b9754c/input_handler.py#L29-L51',
          linkLabel: 'Read the button map',
        },
        {
          title: 'The Raspberry Pi',
          detail:
            'The input handler turns A into a select action and B into a back action. The app passes the action to the Tkinter view currently on screen.',
          focus: '50% 54%',
          href: 'https://github.com/Sleuth420/Python-Tkinter-Pokedex/blob/33e2a9458ff943be6f5b25de1d25d44c94b9754c/ui.py#L84-L108',
          linkLabel: 'See how actions reach the view',
        },
        {
          title: 'The selected entry',
          detail:
            'In the Pokédex list, selecting a row opens its detail view. It asks the data manager for the Pokémon by ID so the screen follows the chosen entry.',
          focus: '86% 54%',
          href: 'https://github.com/Sleuth420/Python-Tkinter-Pokedex/blob/33e2a9458ff943be6f5b25de1d25d44c94b9754c/views/pokedex_view.py#L336-L355',
          linkLabel: 'Read the list selection code',
        },
      ],
    },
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
