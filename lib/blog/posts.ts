import { contactHref } from '../contact-form';

export type BlogPost = {
  slug: string;
  title: string;
  date: string;
  author: string;
  excerpt: string;
  tags: string[];
  published: boolean;
  content: string;
};

export const blogPosts: BlogPost[] = [
  {
    slug: 'perri-electrics-website-tradie-developer',
    title: 'Building a WordPress Website for Perri Electrics',
    date: '2025-05-15',
    author: 'Ricky',
    excerpt:
      'How I used a kitchen photo to help Perri Electrics customers find appliance installation details and gave existing bookings a separate enquiry link.',
    tags: ['wordpress developer melbourne', 'electrician website', 'trade websites'],
    published: true,
    content: `
  <p class="lead">
    Two people buying the same oven can arrive on the
    <a href="https://perrielectrics.com">Perri Electrics website</a> with different questions.
    One wants an installation quote. The other has already booked through the store and
    wants to check the timing.
  </p>

  <h2>Start with the kitchen photo</h2>
  <p>
    I put a link beside each appliance in the photo. Choose the oven and you land on
    <a href="https://perrielectrics.com/services/appliance-installation/#oven-installation">Perri’s oven installation guide</a>.
    It explains which measurements are useful and links to an oven quote request.
    The cooktop and rangehood have their own sections on the same page.
  </p>

  <h2>Help with a store booking</h2>
  <p>
    If the store arranged installation, the customer can choose “Help with my booking”
    on the homepage. That opens the enquiry form for an existing booking, where they
    can include the store name and reference with their question.
  </p>

  <h2>Keeping the site easy to update</h2>
  <p>
    I built the site in WordPress with Elementor. The appliance labels are links in a text
    widget, so Perri can edit the wording or change a destination without replacing the photo.
    The <a href="https://perrielectrics.com/services/">electrical services page</a> covers
    other work, including lighting, switchboard upgrades and rental safety checks.
  </p>

  <h2>Planning a trade website?</h2>
  <p>
    Start with your services, the areas you cover and the questions customers regularly ask.
    See my <a href="/services/wordpress-developer-melbourne">WordPress services</a> and
    <a href="/pricing#wordpress">website packages</a>, or <a href="${contactHref('website')}">send an enquiry</a>
    with your current website and what you want to improve.
  </p>
`.trim(),
  },
  {
    slug: 'a-grade-electrician-victoria',
    title: 'Hiring an Electrician in Victoria: Licences and Certificates',
    date: '2025-03-10',
    author: 'Ricky',
    excerpt:
      'What to check before booking electrical work in Victoria, how safety certificates fit in and which details help when requesting a quote.',
    tags: ['electrician melbourne', 'a-grade electrician', 'electrical licence victoria'],
    published: true,
    content: `
  <p class="lead">
    Before booking electrical work, it helps to understand the credentials involved and
    the information your contractor needs. Here is a starting point for Melbourne homeowners
    and small businesses.
  </p>

  <h2>An electrician’s licence and contractor registration</h2>
  <p>
    A Victorian A-Grade licence allows an electrician to carry out electrical installation
    work without supervision. Contractor registration is a separate requirement for a business
    offering electrical installation work. When booking, check both the worker’s licence and
    the business’s registration. Energy Safe Victoria explains
    <a href="https://www.energysafe.vic.gov.au/community-safety/working-tradespeople/electrical-workers">what to check when hiring an electrical worker</a>.
  </p>

  <h2>Electrical safety certificates</h2>
  <p>
    A Certificate of Electrical Safety is required for all electrical installation work in
    Victoria. Some work also requires an independent inspection. Ask your contractor which
    process applies and keep the certificate with your property records. See Energy Safe
    Victoria’s <a href="https://www.energysafe.vic.gov.au/certificates-electrical-safety/obligations-and-guidelines">certificate guidance</a> for the requirements.
  </p>

  <h2>What to include in a quote request</h2>
  <ul>
    <li>Your suburb and whether the property is a house, apartment or business premises</li>
    <li>What you want installed, repaired or checked</li>
    <li>Any symptoms you have noticed, such as a circuit that keeps tripping</li>
    <li>Access restrictions, building manager requirements and preferred timing</li>
    <li>The model number of an appliance or equipment involved, if you have it</li>
  </ul>
  <p>
    You do not need to diagnose the fault yourself. Describe what you have noticed so the
    electrician can assess the next step. Some jobs can be quoted from the details provided;
    others need a visit before the scope is clear.
  </p>

  <h2>Enquire about a job</h2>
  <p>
    Read about my <a href="/services/electrician-melbourne">Melbourne electrical services</a>
    or <a href="/services/electrician-melbourne-cbd">CBD apartment and office work</a>, then
    use the <a href="${contactHref('electrical')}">contact form</a> to describe the job. If photos or documents
    would help, I’ll arrange how to share them after your enquiry. The form is not monitored
    continuously and is not an emergency service.
  </p>
`.trim(),
  },
  {
    slug: 'why-i-became-both-electrician-and-developer',
    title: 'Working as an Electrician and a Web Developer',
    date: '2024-01-20',
    author: 'Ricky',
    excerpt:
      'How quoting jobs, working on site and answering customer enquiries influenced the websites and software I built.',
    tags: ['electrician melbourne', 'web developer melbourne', 'dual trade', 'career'],
    published: true,
    content: `
  <p class="lead">
    I’m an A-Grade electrician and a web developer in Melbourne. Preparing a quote or
    writing up a job gave me plenty of ideas about what software could do for someone on site.
  </p>

  <h2>What electrical work taught me</h2>
  <p>
    Electrical work involves understanding an existing installation, finding the cause of
    a problem and checking that the work does what it should. It also means explaining
    options clearly and leaving useful information for the next person who maintains it.
    Those habits carry into development work.
  </p>

  <h2>What goes into an enquiry</h2>
  <p>
    For an oven installation, I’d want to know the model and where it’s going.
    On the <a href="/projects/perri-electrics">Perri Electrics website</a>, choosing
    the oven in a kitchen photo takes customers to the details they’ll need for a quote.
  </p>

  <h2>Building tools for everyday work</h2>
  <p>
    I built <a href="/projects/electrician-management-app">Smythy for electricians</a>
    to keep calculations and site records together. The public site includes calculators,
    printable worksheets and reports. I’m also testing a separate app for managing quotes,
    jobs and invoices.
  </p>

  <h2>Where hardware and software meet</h2>
  <p>
    Connected devices bring both backgrounds together. A monitoring system needs suitable
    hardware and a way to collect and understand its readings. I can work on the device
    software, its interface and the electrical requirements as part of the project scope.
  </p>

  <h2>Working with me</h2>
  <p>
    You can book electrical work, a website or an app as a separate project. You work directly
    with me, and we agree on the scope and timing before starting. Browse the
    <a href="/projects">project portfolio</a> or <a href="/contact">send an enquiry</a>
    describing what you need help with.
  </p>
`.trim(),
  },
];
