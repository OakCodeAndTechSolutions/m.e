import type { ServicePageData } from './services';

export const servicePagesContent = {
  'electrician-melbourne': {
    slug: 'electrician-melbourne',
    title: 'A-Grade Electrician Melbourne | Residential, Commercial & Industrial',
    description:
      'Electrical installations, repairs and maintenance for Melbourne homes, businesses and industrial sites. A-Grade electrician. Request a written quote.',
    keywords: ['electrician melbourne', 'licensed electrician melbourne', 'a-grade electrician'],
    category: 'electrical',
    content: {
      heading: 'Electrical Services in Melbourne',
      intro:
        'I’m Ricky, an A-Grade electrician working across Melbourne. I help homeowners and businesses with electrical repairs, new installations, switchboard upgrades and ongoing maintenance.',
      paragraphs: [
        'Whether you need extra power points at home, lighting for a shop fit-out or power for workshop equipment, I start by understanding the job and checking what the existing installation can support.',
        'Tell me your suburb, the type of property and what you need done. I’ll confirm availability and whether a site visit is needed, then provide a written quote before work starts.',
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
      ],
      features: [
        'Installation and upgrades',
        'Repairs and fault finding',
        'Scheduled maintenance',
        'Residential electrical work',
        'Commercial fit-outs',
        'Industrial electrical work',
      ],
      benefits: [
        'Work carried out by an A-Grade electrician',
        'Scope and pricing agreed before work starts',
        'Clear explanations of the work your property needs',
        'Direct contact with the person doing the job',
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
            'Some straightforward jobs can be assessed from a description and photos. Fault finding, larger installations and work with unclear access may need a site visit. I’ll let you know what is needed after your enquiry.',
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
          detail: 'My trade experience on residential, commercial and industrial sites across Melbourne.',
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
      cta: 'Tell me what needs fixing or installing, your suburb and your preferred timing. I’ll reply with the next steps for a quote.',
    },
  },
  'electrician-melbourne-cbd': {
    slug: 'electrician-melbourne-cbd',
    title: 'Electrician Melbourne CBD | A-Grade Apartments & Offices',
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
        'Electrical repairs and installations for Melbourne CBD apartments, offices and shops. I plan the work around building access, permitted hours and any approvals needed from your building manager.',
      paragraphs: [
        'City properties often need a little more planning. Lift bookings, shared switchboard access, parking and shutdown windows can all affect when work can happen. We confirm these details before booking the visit.',
        'I handle apartment lighting and power, tripping circuits, switchboard upgrades and small commercial fit-outs. Include your building type and any access requirements when you enquire.',
      ],
      commonJobs: [
        'Apartment switchboard and safety switch upgrades',
        'Oven, cooktop and other appliance circuits',
        'Power points and data outlets for offices',
        'Lighting for shops and commercial tenancies',
        'Fault finding for tripping circuits',
        'Repairs identified in electrical safety reports',
      ],
      features: [
        'Apartment electrical repairs',
        'Office and retail installations',
        'Lighting and power upgrades',
        'Switchboard work',
        'Coordination with building management',
        'After-hours appointments when available',
      ],
      benefits: [
        'A-Grade electrician based in Melbourne',
        'Access requirements discussed before the visit',
        'Written quotes with the scope clearly set out',
        'Work scheduled around your building’s requirements',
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
      proofHeading: 'Planning your visit',
      proofItems: [
        {
          title: 'Confirm access',
          detail:
            'Arrange access to the apartment or tenancy and any shared electrical areas. Include lift booking and parking details where relevant.',
        },
        {
          title: 'Agree the scope',
          detail:
            'I’ll confirm whether the job can be quoted from your description or needs an inspection first.',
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
    title: 'WordPress Developer Melbourne | Custom Themes & WooCommerce',
    description:
      'WordPress websites, redesigns and WooCommerce stores for Melbourne businesses. Easy content editing, mobile layouts and support after launch.',
    keywords: ['wordpress developer melbourne', 'woocommerce developer melbourne'],
    category: 'web-dev',
    content: {
      heading: 'WordPress Development in Melbourne',
      intro:
        'I build WordPress websites that make your services easy to understand and your content easy to update. From a small business site to an online shop, the design starts with what your customers need to do.',
      paragraphs: [
        'My WordPress work includes sites for Perri Electrics, Electrovision Australia, Reaching Out in the Inner West of Melbourne and Max Trans. Each has a different purpose, from explaining trade services to sharing community information and displaying products.',
        'I can build a new site, improve an existing one or add features such as product listings and online payments. We agree on the pages, functionality and content before the build, with a handover so you can manage everyday updates.',
      ],
      commonJobs: [
        'New small business websites',
        'Redesigns of existing WordPress sites',
        'WooCommerce shops and payment setup',
        'Custom themes and plugins',
        'Business directories and product listings',
        'Hosting moves, maintenance and speed improvements',
      ],
      features: [
        'Layouts for phones, tablets and desktops',
        'Content editing with WordPress or Elementor',
        'Contact forms and enquiry paths',
        'Search-friendly page structure',
        'Site updates, backups and access settings',
        'Training and site handover',
      ],
      benefits: [
        'Direct contact with your developer',
        'Experience building sites for trade businesses',
        'Scope and milestones agreed upfront',
        'Support available after launch',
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
            'A Melbourne electrician’s website with service information and content the owner can update through Elementor.',
          href: '/projects/perri-electrics',
        },
        {
          title: 'Electrovision Australia',
          detail:
            'A WordPress website presenting an electrical contractor’s services and giving visitors a way to request a quote.',
          href: 'https://electrovisionaustralia.com.au',
          external: true,
        },
        {
          title: 'Building the Perri Electrics website',
          detail:
            'A closer look at the content, layout and editing choices behind a trade business website.',
          href: '/blog/perri-electrics-website-tradie-developer',
        },
      ],
      cta: 'Share your current website, or describe the site you want to build. Include the pages and features you need and whether you’ll be updating the content yourself.',
    },
  },
  'web-developer-melbourne': {
    slug: 'web-developer-melbourne',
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
        'I build custom websites for businesses that need a tailored design or functionality. The focus is on clear content, straightforward navigation and a good experience on phones and desktops.',
      paragraphs: [
        'A custom website gives you control over the layout, interactions and connections to other tools. I use React and Next.js for these builds and choose the approach around your requirements and how you plan to maintain the site.',
        'We start with your audience, the pages they need and the actions you want them to take. You review working pages during the build, and we agree on changes as they come up. Hosting, analytics and handover are included in the project plan.',
      ],
      commonJobs: [
        'Business and marketing websites',
        'Landing pages for a product or service',
        'Custom React interfaces',
        'Website rebuilds and migrations',
        'Performance and accessibility improvements',
        'Contact forms and third-party integrations',
      ],
      features: [
        'Responsive page layouts',
        'Custom design and interactions',
        'React, Next.js and TypeScript development',
        'Page titles, sitemaps and structured data',
        'Hosting and deployment setup',
        'Analytics setup and project handover',
      ],
      benefits: [
        'Work directly with the developer building your site',
        'An approach chosen around your content and features',
        'Working pages to review before launch',
        'Clear milestones and an agreed scope',
      ],
      faqs: [
        {
          question: 'Do I need a custom website or WordPress?',
          answer:
            'It depends on the design, features and how you want to edit content. WordPress is often useful for regular updates by non-technical staff. A custom build offers more control over how the site looks and works.',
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
          title: 'OakCodeAndTechSolutions',
          detail:
            'This website combines custom page layouts with an interactive 3D room, built using Next.js and React.',
          href: '/projects/wired-home',
        },
        {
          title: 'Client websites',
          detail:
            'See the business websites and online shops I’ve built, including Perri Electrics.',
          href: '/projects/filter/web',
        },
      ],
      cta: 'Tell me who the website is for, what visitors should be able to do and whether you have an existing site. I’ll help define the scope and next steps.',
    },
  },
  'app-development-melbourne': {
    slug: 'app-development-melbourne',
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
        'I build web applications that help businesses manage work, serve customers and reduce repetitive tasks. Projects include quoting tools, dashboards, customer portals and subscription products.',
      paragraphs: [
        'If your team relies on scattered spreadsheets, repeated data entry or tools that don’t work together, a custom app may help. We start by mapping the task and identifying the smallest useful version to build.',
        'I develop the interface, server and database, with account permissions and integrations scoped around your workflow. You can try the app as it develops, then use that feedback to decide what comes next.',
      ],
      commonJobs: [
        'Job tracking and quoting tools',
        'Customer portals and booking systems',
        'Internal dashboards and admin tools',
        'Subscription billing and payments',
        'Connections to accounting, email and SMS services',
        'First versions of new software products',
      ],
      features: [
        'Interfaces for desktop and mobile browsers',
        'User accounts and access permissions',
        'Database and server development',
        'Payment and API integrations',
        'Deployment and monitoring setup',
        'Further development and support by agreement',
      ],
      benefits: [
        'One developer across the interface and backend',
        'Firsthand knowledge of trade business workflows',
        'A focused first release you can put to use',
        'Written milestones and deliverables',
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
            'Yes. My electrician management app includes job tracking, quotes, tasks and site calculations. My trade background helps me understand how these tools are used on site.',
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
          title: 'Electrician Management App',
          detail:
            'A job management tool for electricians with quotes, tasks and site calculations, built with Vue, Nuxt and Django.',
          href: '/projects/electrician-management-app',
        },
        {
          title: 'Grow-y — in development',
          detail:
            'A React gardening app for tracking plants and organising care reminders. Development is ongoing.',
          href: 'https://growy.xyz',
          external: true,
        },
      ],
      cta: 'Describe the task you want to improve, who will use the app and the tools you use now. That gives us a starting point for the first version.',
    },
  },
  'iot-solutions-melbourne': {
    slug: 'iot-solutions-melbourne',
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
        'I build connected devices that measure, monitor or control something in the physical world. That can mean a temperature sensor, an equipment monitor or a Raspberry Pi display with a custom interface.',
      paragraphs: [
        'The hardware and software need to work together. I help choose the sensors and controller, write the code and build a way to view readings or receive alerts. My electrical background is useful when a project also needs installation work.',
        'Projects start with what you need to measure or control, where the device will be used and how it will connect. Power, connectivity, access settings and future updates are part of that plan. I focus on prototypes and small runs.',
      ],
      commonJobs: [
        'Temperature and humidity monitoring',
        'Equipment status and operating-hour logs',
        'Raspberry Pi displays and kiosks',
        'Sensor data collection and dashboards',
        'Email or SMS alerts',
        'Custom controllers and hardware prototypes',
      ],
      features: [
        'Sensor and controller selection',
        'Raspberry Pi, Arduino and embedded Linux',
        'Device software and hardware integration',
        'Dashboards and alert setup',
        'Power and enclosure planning',
        'Documentation and handover',
      ],
      benefits: [
        'Electrical and software experience on the same project',
        'Hardware chosen for the operating environment',
        'Prototypes you can test before expanding',
        'Clear documentation for future maintenance',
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
          title: 'Electrical installation',
          detail:
            'For projects that also need electrical work, the installation can be discussed alongside the device and software requirements.',
          href: '/services/electrician-melbourne',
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
      paragraphs: [
        'Good content answers the questions customers ask before they get in touch. I review your services, audience and existing pages, then help plan or improve the content that supports an enquiry or purchase.',
        'I also build and maintain directories and guides, including Op Shops Hub and The Granny Flat Guide. That work informs how I organise information, plan location pages and track search performance.',
      ],
      commonJobs: [
        'Content plans for small business websites',
        'Service page and landing page copy',
        'Page title and description updates',
        'Analytics and Search Console setup',
        'Reviews of competing websites and content gaps',
        'Directory and guide content planning',
      ],
      features: [
        'Audience and content review',
        'A prioritised publishing plan',
        'Clear service descriptions',
        'Local content planning',
        'Traffic and enquiry measurement',
        'Reporting explained in plain English',
      ],
      benefits: [
        'Experience running my own directories and guides',
        'Content planned around real customer questions',
        'Website changes and content work can be coordinated',
        'A defined scope with progress you can review',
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
      features: [
        'Technical website review',
        'Prioritised recommendations',
        'On-page content and structure checks',
        'Implementation of agreed fixes',
        'Search Console setup and review',
        'Progress reporting',
      ],
      benefits: [
        'A developer who can carry out the recommended changes',
        'Experience with trade and local business websites',
        'Findings explained in plain language',
        'Work scoped around specific problems',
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
          title: 'Website projects',
          detail:
            'Browse the business websites and directories I’ve built to see the types of sites I work with.',
          href: '/projects',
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
      paragraphs: [
        'A review looks at how the site is hosted, who can access it and how it is maintained. I explain the findings, prioritise the work and implement the fixes we agree on.',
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
      features: [
        'Website and configuration review',
        'Prioritised security findings',
        'Implementation of agreed fixes',
        'Backup and recovery planning',
        'Staff guidance on account security',
        'Maintenance recommendations',
      ],
      benefits: [
        'Findings and fixes handled by a developer',
        'Advice suited to the size of your business',
        'Clear explanations of risks and priorities',
        'Scope and access agreed before testing',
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
      paragraphs: [
        'The starting point is how the model or drawing will be used. A product image for a website needs different detail from an enclosure model or a diagram for a manual. We agree on dimensions, visual detail and file formats before work begins.',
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
      features: [
        'CAD drawings and 3D modelling',
        'Blender rendering',
        'Dimensions and annotations',
        'Exports for web and print',
        'Revision rounds agreed upfront',
        'Source files and exports as scoped',
      ],
      benefits: [
        'Electrical trade experience for technical projects',
        'Visual detail matched to the intended use',
        'Models and website development can be coordinated',
        'File formats agreed before the work starts',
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
      proofHeading: 'Explore a 3D project',
      proofItems: [
        {
          title: 'Interactive electrical room',
          detail:
            'See how the room’s 3D models, electrical fittings and interactive controls work together in a browser.',
          href: '/projects/wired-home',
        },
      ],
      cta: 'Describe the object or drawing you need, how it will be used and any required dimensions or file formats. Reference links are helpful if you have them.',
    },
  },
} satisfies Record<string, ServicePageData>;
