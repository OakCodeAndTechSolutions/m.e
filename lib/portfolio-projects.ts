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
    title: 'Smythy for electricians',
    summary:
      'I built Smythy for Australian electricians. You can use 33 free calculators, prepare a circuit worksheet and print a site report without an account.',
    category: 'Electrical calculators and field tools',
    categoryKey: 'software',
    image: {
      src: '/images/work/electrician-app.webp',
      alt: 'Smythy’s homepage shows an example EV charger enquiry and a cable route across a garage.',
      width: 1280,
      height: 800,
      caption: 'The example starts with a quote request for a garage EV charger.',
    },
    challenge:
      'A result on its own is hard to check later. Each calculator shows the values you entered, the method and the result together. You can download a PDF to keep with the job.',
    approach:
      'I used Vue and Nuxt for the website and Django for the backend. The circuit worksheet keeps the calculations for one circuit together. Electricians can record their own readings and observations in a separate inspection report.',
    outcome:
      'I’m also developing a separate Smythy app for electrical contractors to manage customers, quotes, schedules, jobs and invoices. It shares the calculator code with the public site and is currently in private testing.',
    chapterTitles: [
      'How the calculators show their working',
      'Calculations and site records',
      'A contractor app in development',
    ],
    technology: ['Vue', 'Nuxt', 'TypeScript', 'Django', 'Python'],
    links: [
      {
        label: 'Walk through the EV charger job',
        href: 'https://smythy.app/',
        external: true,
        nofollow: true,
      },
      {
        label: 'Try the electrical calculators',
        href: 'https://smythy.app/electrical-calculators',
        external: true,
        nofollow: true,
      },
      {
        label: 'Reports and worksheets',
        href: 'https://smythy.app/electrical-reports',
        external: true,
        nofollow: true,
      },
      { label: 'App development', href: '/services/app-development-melbourne' },
    ],
    steps: [
      {
        title: 'Start with the enquiry',
        description:
          'Choose “Walk the job” on Smythy’s homepage. Change the charger rating to see how much current it draws.',
      },
      {
        title: 'Follow the cable route',
        description:
          'Adjust the length of the run, then pin a site note at the switchboard or in the garage. The example carries those details into the report.',
      },
      {
        title: 'Compare the options',
        description:
          'Compare the voltage drop for two cable sizes. Open the site report to see the selected option, your notes and any checks still marked “To confirm”.',
      },
    ],
    walkthroughImage: {
      src: '/images/work/electrician-app-example.webp',
      alt: 'Smythy shows two cable sizes with their calculated voltage drops beside a cutaway of the cable.',
      width: 1280,
      height: 800,
      caption: 'The comparison uses the charger rating and cable length you selected.',
    },
  },
  'perri-electrics': {
    title: 'Perri Electrics',
    summary:
      'I built Perri Electrics’ WordPress site so Melbourne customers can request a quote or follow up an installation booked through a retailer.',
    category: 'Client website · WordPress',
    categoryKey: 'web',
    image: {
      src: '/images/work/perri-electrics.webp',
      alt: 'Perri Electrics homepage with links on a kitchen photo for the rangehood, cooktop and oven',
      width: 1280,
      height: 800,
      caption:
        'The homepage separates kitchen appliance installation from general electrical work.',
    },
    challenge:
      'A homeowner replacing an oven needs to know what to measure. Someone whose store has arranged the installation may just want to check the date. I gave each person a way to get started from the homepage.',
    approach:
      'I placed three links over a kitchen photo using Elementor. A customer can choose the oven, cooktop or rangehood. Perri can change a label or its destination without editing the image.',
    outcome:
      'The “Help with my booking” link takes customers straight to the enquiry form for existing bookings. They can include the store name and booking reference without requesting a second quote.',
    chapterTitles: ['Two reasons to get in touch', 'An editable photo guide', 'Existing bookings'],
    inspection: {
      heading: 'A closer look at the homepage',
      notes: [
        {
          title: 'Choose an appliance',
          detail:
            'Choose the oven label to see the measurements Perri needs and a link to request an oven installation quote.',
          focus: '89% 50%',
          href: 'https://perrielectrics.com/services/appliance-installation/#oven-installation',
          linkLabel: 'See the oven installation section',
        },
        {
          title: 'Find help with a booking',
          detail:
            'Just below the main buttons, customers and retail staff have separate links for their questions.',
          focus: '16% 82%',
          href: 'https://perrielectrics.com/contact/?service=existing-booking#enquiry',
          linkLabel: 'See Perri’s booking enquiry form',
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
    title: 'Reaching Out in the Inner West',
    summary:
      'I built a WordPress site for a Footscray food relief charity. The homepage shows when and where to collect food, with links to volunteer or donate.',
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
    title: 'Glazey Jewellery',
    summary:
      'I built a Shopify store for a Melbourne jeweller selling handmade beaded and pearl jewellery.',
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
    title: 'MaxTrans Granny Flats',
    summary:
      'I built a WordPress site where customers can compare DIY granny flat kits, check the specifications and enquire about a kit.',
    links: [
      { external: true, label: 'Visit Site', href: 'https://maxtrans.com.au', nofollow: true },
    ],
    technology: ['WordPress', 'Elementor'],
    categoryKey: 'web',
  },
  oclocky: {
    title: 'Oclocky',
    summary:
      'A desk clock that runs in your browser, even offline. Set it to dim at night and it remembers your settings on that device.',
    links: [{ external: true, label: 'Open Oclocky', href: 'https://www.oclocky.xyz/' }],
    technology: ['Next.js', 'TypeScript', 'PWA'],
    categoryKey: 'software',
  },
  tricorder: {
    title: 'Raspberry Pi Tricorder',
    summary:
      'I connected a Sense HAT to a Raspberry Pi and built a display for temperature, humidity and air pressure. Three buttons let you switch between graphs.',
    links: [
      {
        external: true,
        label: 'View the Tricorder code',
        href: 'https://github.com/Sleuth420/tricorder',
      },
    ],
    technology: ['Raspberry Pi', 'Sense HAT', 'Python', 'Pygame'],
    categoryKey: 'iot',
  },
  'perfect-circle': {
    title: 'Perfect Circle',
    summary:
      'Draw a circle with your finger or mouse and see how close you get. The game saves your best score on your device.',
    links: [
      {
        external: true,
        label: 'Play Perfect Circle',
        href: 'https://sleuth420.github.io/perfect-circle/',
      },
      {
        external: true,
        label: 'View the source code',
        href: 'https://github.com/Sleuth420/perfect-circle',
      },
    ],
    technology: ['Next.js', 'TypeScript', 'Canvas'],
    categoryKey: 'software',
  },
  'grow-y': {
    title: 'Grow-y',
    summary:
      'Plant a seed, water it and come back for the harvest. This 3D garden keeps growing while you’re away.',
    links: [{ external: true, label: 'Play Grow-y', href: 'https://www.growy.xyz/' }],
    technology: ['Next.js', 'React Three Fiber', 'Convex'],
    categoryKey: 'software',
  },
};

const projects = Object.entries(catalogue).map(([slug, details]) => ({ slug, ...details }));

export const featuredProjects = projects.filter(
  (project): project is FeaturedProject => 'challenge' in project
);
export const archiveProjects = projects.filter((project) => !('challenge' in project));
