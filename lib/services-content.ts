import type { ServicePageData } from './services';

const homeWiringDemo = {
  slug: 'interactive-house',
  title: 'See how the switchboard powers the kitchen',
};

export const servicePagesContent = {
  'electrician-melbourne': {
    slug: 'electrician-melbourne',
    exampleProject: homeWiringDemo,
    title: 'A-Grade Electrician Melbourne | Residential, Commercial & Industrial',
    description:
      'Electrical installations, repairs and maintenance for Melbourne homes, businesses and industrial sites. A-Grade electrician. Request a written quote.',
    keywords: ['electrician melbourne', 'licensed electrician melbourne', 'a-grade electrician'],
    category: 'electrical',
    content: {
      heading: 'Electrical Services in Melbourne',
      intro:
        'I’m Ricky Oakley, an A-Grade electrician and registered electrical contractor. I trace faults, upgrade switchboards and install lighting and power in Melbourne homes, shops and industrial sites.',
      overviewHeading: 'Getting an electrical quote',
      paragraphs: [
        'For a new cooktop, tell me the model and what it’s replacing. For a shop fit-out, a floor plan or a list of equipment helps me work out where you’ll need power and lighting.',
        'I’ll check what the existing installation can support and let you know if I need to visit. You’ll get a written quote covering the work, cost and timing before I start.',
      ],
      commonJobs: [
        'Switchboard upgrades and safety switches',
        'Fault finding for power loss and tripping circuits',
        'Power points and dedicated appliance circuits',
        'LED lighting and dimmer installation',
        'Office, shop and warehouse fit-outs',
        'Three-phase power for workshops and equipment',
        'Data cabling and smart home wiring',
        'Electrical safety checks and repairs',
        'Scheduled maintenance for commercial and industrial sites',
      ],
      faqs: [
        {
          question: 'What areas do you service?',
          answer:
            'I work across metropolitan Melbourne. Include your suburb in the enquiry so I can confirm availability and any travel costs.',
        },
        {
          question: 'Can you quote without visiting?',
          answer:
            'For some jobs a description is enough to get started. If photos would help, I’ll arrange how to share them after you enquire. Fault finding, larger installations and jobs with limited access may need a visit.',
        },
        {
          question: 'Can I book an urgent job?',
          answer:
            'Urgent appointments depend on availability. The contact form is not monitored continuously, so please do not rely on it for an emergency.',
        },
      ],
      proofHeading: 'Before you book',
      proofItems: [
        {
          title: 'My electrical work',
          detail:
            'See the kinds of jobs I handle, from lighting at home to three-phase power for workshop equipment.',
          href: '/projects/filter/electrical',
        },
        {
          title: 'Electrical licence guide',
          detail:
            'Read about A-Grade licences, contractor registration and electrical safety certificates in Victoria.',
          href: '/blog/a-grade-electrician-victoria',
        },
        {
          title: 'Apartment and CBD work',
          detail:
            'Planning a job in a city building? See how access, building management and permitted work hours affect the booking.',
          href: '/services/electrician-melbourne-cbd',
        },
      ],
      cta: 'Include your suburb, property type and preferred timing. If something has stopped working, tell me what you noticed and which rooms or appliances are affected.',
    },
  },
  'electrician-melbourne-cbd': {
    slug: 'electrician-melbourne-cbd',
    exampleProject: homeWiringDemo,
    title: 'A-Grade Electrician Melbourne CBD | Apartments & Offices',
    description:
      'Electrical repairs, switchboard upgrades, lighting and power for Melbourne CBD apartments, offices and shops, with building access planned before the visit.',
    keywords: [
      'electrician melbourne cbd',
      'electricians melbourne cbd',
      'electrician in melbourne cbd',
      'residential electrician melbourne cbd',
      'local electricians melbourne cbd',
      'cbd electrician',
    ],
    category: 'electrical',
    location: 'Melbourne CBD',
    content: {
      heading: 'Electrical Services',
      intro:
        'I repair tripping circuits, install appliance circuits and fit out lighting and power in Melbourne CBD apartments, offices and shops.',
      overviewHeading: 'Working in an occupied building',
      paragraphs: [
        'An apartment owner can let me into their unit, but the building manager may hold the key to the meter room or shared switchboard. For a board upgrade or an appliance circuit I check which areas I need to reach and who can give me access.',
        'In a shop or office, a power interruption affects people working in the tenancy. We agree on a shutdown window and check any parking, lift bookings or permitted work hours before I book the visit.',
      ],
      commonJobs: [
        'Apartment switchboard and safety switch upgrades',
        'Oven, cooktop and other appliance circuits',
        'Power points and data outlets for offices',
        'Lighting for shops and commercial tenancies',
        'Fault finding for tripping circuits',
        'Repairs identified in electrical safety reports',
      ],
      faqs: [
        {
          question: 'Do I need building manager approval?',
          answer:
            'That depends on the building and the work. Shared areas, planned power interruptions and restricted work hours may require approval. Check with your building manager and include their requirements in your enquiry.',
        },
        {
          question: 'Can you work after hours?',
          answer:
            'After-hours appointments may be possible where building rules require them. Let me know the permitted times so I can confirm availability and the applicable rate.',
        },
        {
          question: 'What should I include in my enquiry?',
          answer:
            'Describe the work, the type of property, your preferred timing and any access restrictions. If photos would help, I’ll arrange how to share them after your enquiry.',
        },
      ],
      proofHeading: 'Before you book',
      proofItems: [
        {
          title: 'A circuit keeps tripping',
          detail:
            'Tell me which rooms or appliances lost power and whether other apartments or tenancies were affected. That helps me plan the fault-finding visit.',
        },
        {
          title: 'An installation or fit-out',
          detail:
            'Tell me what equipment is going in and where it will sit. I can then confirm whether I need to inspect the existing supply before quoting.',
          href: '/projects/filter/electrical',
        },
        {
          title: 'Work across Melbourne',
          detail:
            'I also work on houses, warehouses and industrial premises throughout metropolitan Melbourne.',
          href: '/services/electrician-melbourne',
        },
      ],
      cta: 'Send a brief description of the job, your building type and any access restrictions. I’ll confirm what is needed to book the work.',
    },
  },
  'wordpress-developer-melbourne': {
    slug: 'wordpress-developer-melbourne',
    exampleProject: { slug: 'perri-electrics' },
    title: 'WordPress Developer Melbourne | Custom Themes & WooCommerce',
    description:
      'WordPress websites, redesigns and WooCommerce stores for Melbourne businesses. Easy content editing, mobile layouts and support after launch.',
    keywords: ['wordpress developer melbourne', 'woocommerce developer melbourne'],
    category: 'web-dev',
    content: {
      heading: 'WordPress Development in Melbourne',
      intro:
        'I build WordPress sites and WooCommerce shops for Melbourne businesses that want to edit their own pages, publish news or manage products.',
      overviewHeading: 'Editing your site after handover',
      paragraphs: [
        'I built the Perri Electrics appliance guide with editable labels on a kitchen photo. If the team changes a service, they can update the link in Elementor and keep the photo.',
        'We agree on which pages you’ll update yourself. At handover I show you how to edit their content, manage account access and check your backups. Ongoing maintenance can be arranged separately.',
      ],
      commonJobs: [
        'New small business websites',
        'Redesigns of existing WordPress sites',
        'WooCommerce shops and payment setup',
        'Custom themes and plugins',
        'Contact forms and newsletter signups',
        'Business directories and product listings',
        'Hosting moves, maintenance and speed improvements',
      ],
      faqs: [
        {
          question: 'Is WordPress right for my business?',
          answer:
            'WordPress can be a good fit if you want to update pages, publish articles or manage products yourself. I’ll discuss your editing needs, budget and required features before recommending an approach.',
        },
        {
          question: 'Can you maintain the site after launch?',
          answer:
            'Yes. Ongoing maintenance or occasional updates can be arranged. We’ll agree on what is covered and how it is billed.',
        },
        {
          question: 'Can you redesign my site and keep its existing search traffic?',
          answer:
            'I plan redirects and retain useful content where appropriate to reduce disruption. Rankings can still change after a redesign, so the plan includes checking important pages and links.',
        },
      ],
      proofHeading: 'WordPress projects',
      proofItems: [
        {
          title: 'Perri Electrics',
          detail:
            'Choose an appliance for a new quote or follow up an installation booked through a store.',
          href: '/projects/perri-electrics',
        },
        {
          title: 'Reaching Out in the Inner West',
          detail:
            'I put the Footscray meal times and locations on the homepage, with separate links for people who want to volunteer or donate.',
          href: 'https://reachingoutintheinnerwestofmelbourne.com.au/',
          external: true,
        },
      ],
      cta: 'Share your website address if you have one. Tell me which pages or products you want to manage and whether customers need to pay online.',
    },
  },
  'web-developer-melbourne': {
    slug: 'web-developer-melbourne',
    exampleProject: { slug: 'interactive-house', title: 'How I built a 3D house in Next.js' },
    title: 'Web Developer Melbourne | Custom Next.js & React Sites',
    description:
      'Custom websites for Melbourne businesses, built with React and Next.js. Responsive design, clear navigation, hosting setup and a practical handover.',
    keywords: [
      'web developer melbourne',
      'custom web development melbourne',
      'javascript developer melbourne',
    ],
    category: 'web-dev',
    content: {
      heading: 'Custom Web Development in Melbourne',
      intro:
        'I build websites for Melbourne businesses. If your customers need to compare options, calculate a cost or explore a product in 3D, I can build that into the site.',
      overviewHeading: 'What should your customers be able to do?',
      paragraphs: [
        'On Carry On Check, a traveller enters their bag measurements once and compares the limits for two flights. On this site, you can open the switchboard and follow a cable through a house.',
        'I built the house in React and Next.js. For Carry On Check I used Node.js to generate the pages, with the bag checker running in the browser. The right setup depends on what visitors need to do and who will update the site.',
      ],
      commonJobs: [
        'Business and marketing websites',
        'Landing pages for a product or service',
        'Custom React interfaces',
        'Website rebuilds and migrations',
        'Performance and accessibility improvements',
        'Contact forms and third-party integrations',
      ],
      faqs: [
        {
          question: 'Do I need a custom website or WordPress?',
          answer:
            'WordPress works well if your team regularly updates pages, photos or products. I’d consider a custom build for a product configurator, a quote calculator or a form that connects to your job management software.',
        },
        {
          question: 'What goes into a website quote?',
          answer:
            'We agree on the pages, who supplies the words and photos, where enquiries go and which tools the site needs to connect to. I’ll confirm the cost and timing, and explain any ongoing hosting or maintenance fees.',
        },
        {
          question: 'Can you build booking tools or customer accounts?',
          answer:
            'Yes. If the project includes accounts, stored customer data or business workflows, we’ll scope it as a web application. That helps account for the extra development and ongoing support it needs.',
        },
        {
          question: 'How long does a custom website take?',
          answer:
            'A small marketing site often takes around three to six weeks. The timeline depends on the number of pages, functionality, content readiness and review times. I’ll provide an estimate with the scope.',
        },
      ],
      proofHeading: 'Explore my web work',
      proofItems: [
        {
          title: 'Carry On Check',
          detail:
            'Compare one bag against the cabin baggage rules for two flights, including the travel date, size and weight.',
          href: 'https://carryoncheck.com.au/',
          external: true,
        },
        {
          title: 'Perri Electrics · WordPress',
          detail:
            'See how a kitchen photo helps a customer find the right installation service and request a quote.',
          href: '/projects/perri-electrics',
        },
        {
          title: 'More client websites',
          detail:
            'Browse the WordPress site for a Footscray food relief charity and the Shopify store for Glazey Jewellery.',
          href: '/projects/filter/web',
        },
      ],
      cta: 'Tell me what a customer should be able to do on your site. Include your current web address, any tools you use and your preferred launch date.',
    },
  },
  'app-development-melbourne': {
    slug: 'app-development-melbourne',
    exampleProject: { slug: 'electrician-management-app' },
    title: 'App Development Melbourne | Web Apps & Trade Tools',
    description:
      'Custom web apps for Melbourne businesses: quoting tools, customer portals, dashboards and integrations. Plan, build and improve the tools your team uses.',
    keywords: [
      'app development melbourne',
      'app development in melbourne',
      'application development melbourne',
      'custom app development melbourne',
      'app developer melbourne',
      'app builders melbourne',
    ],
    category: 'app-dev',
    content: {
      heading: 'Web App Development in Melbourne',
      intro:
        'I build web apps for tasks your team does every day, from preparing quotes to writing site reports. You can try my electrical calculators and reporting tools on Smythy.',
      overviewHeading: 'From a site visit to a report',
      paragraphs: [
        'On Smythy, you can walk through an EV charger enquiry. Change the cable run, compare the options and open the site report. The report keeps the figures and notes from the visit together.',
        'For your app, we’ll start with a real example from your business. Show me what you record, where you enter the same details twice and what you need to send to the customer. I’ll use that to scope the first version.',
      ],
      commonJobs: [
        'Job tracking and quoting tools',
        'Customer portals and booking systems',
        'Internal dashboards and admin tools',
        'Subscription billing and payments',
        'Connections to accounting, email and SMS services',
        'First versions of new software products',
      ],
      faqs: [
        {
          question: 'How do you quote for a custom web app?',
          answer:
            'Tell me who will use it, the task they need to complete and the tools they use today. For an internal job tracker, for example, I’d scope who can create a job, who can update it on site and which records need importing. Those details shape the estimate and milestones for the first version.',
        },
        {
          question: 'Do you build mobile apps?',
          answer:
            'My focus is web apps that work in a browser on phones, tablets and computers. If you need an App Store release or device-specific features, mention that early so we can assess the right approach.',
        },
        {
          question: 'Do you build software for electricians?',
          answer:
            'Yes. I built Smythy’s free calculators, circuit worksheets and inspection reports. I’m also testing a separate app for contractors to manage customers, quotes, schedules, jobs and invoices.',
        },
        {
          question: 'Can you work on an existing app?',
          answer:
            'Potentially. Send a summary of what the app does, the technology it uses and what needs changing. I’ll arrange a code review before estimating the work.',
        },
      ],
      proofHeading: 'App projects',
      proofItems: [
        {
          title: 'Smythy for electricians',
          detail:
            'Follow a garage charger enquiry from the first measurement to a printable report.',
          href: '/projects/electrician-management-app',
        },
        {
          title: 'Oclocky',
          detail:
            'Turn a spare phone or tablet into a desk clock. Install it once and it keeps working offline.',
          href: 'https://www.oclocky.xyz/',
          external: true,
        },
        {
          title: 'Play Grow-y',
          detail:
            'A real-time gardening game for the browser. Sow seeds, care for plants and harvest what you grow.',
          href: 'https://www.growy.xyz/',
          external: true,
        },
      ],
      cta: 'Describe the task you want to improve, who will use the app and the tools you use now. That gives us a starting point for the first version.',
    },
  },
  'iot-solutions-melbourne': {
    slug: 'iot-solutions-melbourne',
    exampleProject: { slug: 'zegamame-pokedex' },
    title: 'IoT Melbourne | Sensors, Raspberry Pi & Connected Hardware',
    description:
      'Connected hardware, sensors and Raspberry Pi projects in Melbourne. Prototype devices, collect readings and build dashboards for monitoring and control.',
    keywords: [
      'iot solutions melbourne',
      'iot development melbourne',
      'embedded systems melbourne',
      'raspberry pi developer melbourne',
    ],
    category: 'other',
    content: {
      heading: 'Connected Hardware & IoT in Melbourne',
      intro:
        'I build prototypes that connect sensors, buttons and displays. My Raspberry Pi projects include a handheld Pokédex and a dashboard for temperature, humidity and air pressure.',
      overviewHeading: 'Choosing a sensor and controller',
      paragraphs: [
        'I start with what you need to measure, where the device will sit and how it will get power. That determines the sensor, enclosure and controller. The build might use an Arduino, a Raspberry Pi or another embedded Linux device.',
        'I write the device software and the dashboard or alert that uses the readings. For prototypes and small runs, I document the connections and how to update the device after handover.',
      ],
      commonJobs: [
        'Temperature and humidity monitoring',
        'Equipment status and operating-hour logs',
        'Raspberry Pi displays and kiosks',
        'Sensor data collection and dashboards',
        'Email or SMS alerts',
        'Custom controllers and hardware prototypes',
      ],
      faqs: [
        {
          question: 'Which controller should I use?',
          answer:
            'That depends on the job. A microcontroller such as an Arduino may suit simple sensing and control. A Raspberry Pi can suit projects that need Linux, a screen or more complex software.',
        },
        {
          question: 'Can you add monitoring to existing equipment?',
          answer:
            'Often, but the approach depends on the equipment and available connections. A model number, manual and description of the readings you need will help me assess it.',
        },
        {
          question: 'Do you manufacture products at scale?',
          answer:
            'I focus on prototypes and small runs. If your goal is mass production, we’ll discuss the specialist design, testing and manufacturing work needed beyond the prototype.',
        },
        {
          question: 'Can you support devices after installation?',
          answer:
            'Yes. Updates, troubleshooting and ongoing support can be arranged as part of the project or as separate work.',
        },
      ],
      proofHeading: 'Hardware and software projects',
      proofItems: [
        {
          title: 'ZegaMame Pokédex',
          detail:
            'A searchable Pokédex interface built with Python and Tkinter for embedded Linux hardware. The source code is available on GitHub.',
          href: '/projects/zegamame-pokedex',
        },
        {
          title: 'Raspberry Pi sensor dashboard',
          detail:
            'Three physical buttons let you browse graphs of temperature, humidity and air pressure. See the Python source on GitHub.',
          href: 'https://github.com/Sleuth420/tricorder',
          external: true,
        },
      ],
      cta: 'Tell me what you want to measure or control, where the device will operate and what power or internet connection is available.',
    },
  },
  'digital-marketing-melbourne': {
    slug: 'digital-marketing-melbourne',
    title: 'Digital Marketing Melbourne | Content, Directories & Analytics',
    description:
      'Content planning, website copy and analytics for Melbourne small businesses. Help customers understand your services and measure how they find your website.',
    keywords: ['digital marketing melbourne', 'seo melbourne small business'],
    category: 'other',
    content: {
      heading: 'Digital Marketing in Melbourne',
      intro:
        'I help small businesses explain their services online and understand how people find their website. My focus is content planning, useful landing pages and analytics that support practical decisions.',
      overviewHeading: 'Planning pages around customer enquiries',
      paragraphs: [
        'I start with the questions people ask before they enquire. We check which pages already answer them, choose what to update or publish first, and track the visits and enquiries those pages receive.',
        'On Op Shops Hub, someone planning a shopping trip can look up stores by suburb. Someone clearing out a wardrobe needs donation information. I organise the site around both questions.',
      ],
      commonJobs: [
        'Content plans for small business websites',
        'Service page and landing page copy',
        'Page title and description updates',
        'Analytics and Search Console setup',
        'Reviews of competing websites and content gaps',
        'Directory and guide content planning',
      ],
      faqs: [
        {
          question: 'Do you manage paid advertising?',
          answer:
            'My main focus is organic search, website content and analytics. If you need ongoing management of a large advertising account, a dedicated paid advertising specialist is a better fit.',
        },
        {
          question: 'How long does it take to see results?',
          answer:
            'Content and search work usually need time to take effect. Results depend on your starting point, competition and what you publish. We’ll agree on what to measure and review progress over time.',
        },
        {
          question: 'How does this differ from technical SEO?',
          answer:
            'Content work helps visitors understand your business and find useful answers. Technical SEO addresses how search engines access and interpret the site, along with issues such as speed and broken links. Some projects need both.',
        },
      ],
      proofHeading: 'Directories and guides I run',
      proofItems: [
        {
          title: 'The Granny Flat Guide',
          detail: 'An Australian guide to granny flat costs, planning considerations and builders.',
          href: 'https://thegrannyflatguide.com',
          external: true,
        },
        {
          title: 'Op Shops Hub',
          detail:
            'A directory that helps readers find op shops, charity retailers and donation information by location.',
          href: 'https://opshopshub.com',
          external: true,
        },
        {
          title: 'More publications',
          detail: 'Explore the other directories and guides I build and maintain.',
          href: '/publications',
        },
      ],
      cta: 'Share your website, the customers you want to reach and what you want them to do. I’ll suggest where content and measurement could help.',
    },
  },
  'seo-services-melbourne': {
    slug: 'seo-services-melbourne',
    title: 'SEO Services Melbourne | Technical & Local SEO',
    description:
      'Technical and local SEO for Melbourne businesses. Website audits, search visibility checks, page improvements and implementation by a web developer.',
    keywords: ['seo services melbourne', 'search engine optimization melbourne'],
    category: 'other',
    content: {
      heading: 'SEO Services in Melbourne',
      intro:
        'I find and fix website issues that make it harder for search engines to understand your pages or for visitors to use them. The work can include technical repairs, clearer page titles and improvements to speed and structure.',
      overviewHeading: 'What I check in a search audit',
      paragraphs: [
        'An SEO review starts with your current website and the searches that matter to your business. I check which pages can be found, how they are organised and whether technical problems are getting in the way.',
        'You get a prioritised list of changes with an explanation of why each matters. As a developer, I can also implement the agreed fixes and use Search Console and analytics to review the effect over time.',
      ],
      commonJobs: [
        'Website audits and search visibility checks',
        'Broken link and redirect repairs',
        'Page title and description improvements',
        'Sitemap and indexing fixes',
        'Structured data setup and corrections',
        'Page speed and Core Web Vitals improvements',
      ],
      faqs: [
        {
          question: 'Can you guarantee a first-page ranking?',
          answer:
            'No. Rankings depend on factors beyond any one website. I can define the work, explain the expected benefit and report on the changes and results.',
        },
        {
          question: 'What access do you need?',
          answer:
            'An initial review can start with your website address. Search Console and analytics access help with a deeper review. Website or hosting access is needed to implement changes; we’ll arrange that separately.',
        },
        {
          question: 'Can you investigate a sudden drop in traffic?',
          answer:
            'Yes. Include when the drop started and whether the site changed around that time. Search Console messages and traffic data can help identify what needs investigating.',
        },
      ],
      proofHeading: 'Related work',
      proofItems: [
        {
          title: 'Directories and guides',
          detail:
            'Op Shops Hub organises stores by location. The Granny Flat Guide groups cost guides, planning tools and suppliers. Explore both publications here.',
          href: '/publications',
        },
        {
          title: 'Content and digital marketing',
          detail:
            'If your site also needs clearer service pages or a publishing plan, content work can be scoped alongside technical fixes.',
          href: '/services/digital-marketing-melbourne',
        },
      ],
      cta: 'Send your website address and describe the issue: low visibility, a traffic drop, slow pages or uncertainty about what to improve first.',
    },
  },
  'cybersecurity-melbourne': {
    slug: 'cybersecurity-melbourne',
    title: 'Cybersecurity Melbourne | Audits & Hardening for Small Business',
    description:
      'Website security reviews and fixes for Melbourne small businesses, including WordPress updates, access controls, backups and malware recovery.',
    keywords: ['cybersecurity melbourne', 'penetration testing melbourne small business'],
    category: 'other',
    content: {
      heading: 'Website Security for Melbourne Businesses',
      intro:
        'I help small businesses improve the security of their websites and web apps. Typical work includes reviewing access, applying updates, checking backups and fixing vulnerabilities in the site or its configuration.',
      overviewHeading: 'Website access, backups and recovery',
      paragraphs: [
        'We agree which site and accounts I can review. I check hosting, access and maintenance, prioritise the fixes, and explain what your team needs to do with accounts and backups afterwards.',
        'If a site has been compromised, I can help investigate, clean it up and plan recovery. The scope depends on the affected systems and available backups. Ongoing monitoring and larger security engagements may need a specialist provider.',
      ],
      commonJobs: [
        'WordPress security reviews and updates',
        'Malware cleanup and recovery',
        'Administrator and account access reviews',
        'HTTPS and security header configuration',
        'Backup and restore checks',
        'Application vulnerability reviews',
      ],
      faqs: [
        {
          question: 'Do you offer penetration testing?',
          answer:
            'I can carry out scoped testing of small business websites and apps with the owner’s permission. If you need a formal assessment for a contract or compliance requirement, share those requirements before booking.',
        },
        {
          question: 'Can you help with a hacked website?',
          answer:
            'Yes, subject to availability and the systems involved. Describe what happened and when you noticed it. We’ll arrange access securely and assess the recovery options.',
        },
        {
          question: 'Do I need to buy new security software?',
          answer:
            'Not necessarily. Updates, access controls and reliable backups may address some of the immediate gaps. Any additional tools should fit your existing site and maintenance needs.',
        },
      ],
      proofHeading: 'Security as part of site maintenance',
      proofItems: [
        {
          title: 'WordPress support',
          detail:
            'Updates, access settings and backups can be included in a WordPress maintenance scope.',
          href: '/services/wordpress-developer-melbourne',
        },
        {
          title: 'Web application development',
          detail:
            'Account permissions and ongoing maintenance are also considered when planning custom applications.',
          href: '/services/app-development-melbourne',
        },
      ],
      cta: 'Describe the website or app and the issue you want reviewed. Please leave passwords and other sensitive access details out of the form; we’ll arrange access separately.',
    },
  },
  'cad-design-melbourne': {
    slug: 'cad-design-melbourne',
    title: 'CAD Design Melbourne | Technical Drawings & 3D Models',
    description:
      'CAD drawings, 3D models and product visuals in Melbourne. Communicate a concept, document dimensions or create assets for a website or presentation.',
    keywords: ['cad design melbourne', '3d modeling melbourne'],
    category: 'other',
    content: {
      heading: 'CAD & 3D Design in Melbourne',
      intro:
        'I create technical drawings and 3D models to help explain a design, show a product or plan a prototype. Deliverables can include dimensioned drawings, rendered images and interactive website assets.',
      overviewHeading: 'Choosing the right drawing or model',
      paragraphs: [
        'A Blender render for a product page needs different detail from an enclosure model or an annotated diagram for a manual. Before I start, we agree on dimensions, revisions and the source files or exports you need for web or print.',
        'My work focuses on concept development, technical communication and visual assets. For certified engineering drawings or plans for building approval, you’ll need an appropriately qualified specialist.',
      ],
      commonJobs: [
        'Product renders for websites',
        'Concept models and prototype enclosures',
        'Technical diagrams for manuals',
        'Dimensioned drawings for discussion and planning',
        '3D assets for interactive web experiences',
        'Model preparation for 3D printing',
      ],
      faqs: [
        {
          question: 'Do you provide architectural or engineering approval drawings?',
          answer:
            'I provide concept and communication drawings. Certified engineering work and plans for building approval need the appropriate qualified professional.',
        },
        {
          question: 'What files will I receive?',
          answer:
            'That depends on how you plan to use the work. We’ll agree on source files and formats such as STEP, STL, PNG or PDF in the quote.',
        },
        {
          question: 'Can you prepare a model for 3D printing?',
          answer:
            'Yes. I can prepare STL files for suitable projects. Let me know the intended printer or printing service and any size or material requirements.',
        },
      ],
      cta: 'Describe the object or drawing you need, how it will be used and any required dimensions or file formats. Reference links are helpful if you have them.',
    },
  },
} satisfies Record<string, ServicePageData>;
