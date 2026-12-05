import type { Metadata } from 'next';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { ArrowRight, Building, Heart, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { skills } from '@/lib/data';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { BASE_URL } from '@/lib/site';

export const metadata: Metadata = generateSeoMetadata({
  title: 'About Ricky | Licensed Electrician & Full-Stack Developer Melbourne',
  description:
    'Meet Ricky: A-Grade electrician and developer at OakCodeAndTechSolutions in Melbourne.',
  canonical: `${BASE_URL}/about`,
});

const timeline = [
  {
    title: 'On the tools',
    description:
      'I hold a Victorian A-Grade electrician’s licence and electrical contractor registration. I’ve worked in Melbourne homes, on commercial fit-outs and on industrial sites.',
  },
  {
    title: 'Software for electricians',
    description:
      'Preparing quotes, scheduling work and keeping job notes gave me the idea for my electrician management app. I built it with Vue, Nuxt and Django.',
  },
  {
    title: 'Websites and hardware',
    description:
      'I built the Perri Electrics website in WordPress. One of my personal builds is a Raspberry Pi Pokédex that you navigate with physical buttons.',
  },
];

const cards: {
  icon: LucideIcon;
  title: string;
  description: string;
}[] = [
  {
    icon: Zap,
    title: 'Before an electrical visit',
    description:
      'I ask what needs fixing or installing, where the property is and how I can access it. That helps me work out whether I need to see it before quoting.',
  },
  {
    icon: Building,
    title: 'Planning a website',
    description:
      'I start with what your customers come to do. For Perri Electrics, that meant finding an installation service and contacting the electrician about it.',
  },
  {
    icon: Heart,
    title: 'Scoping a web app',
    description:
      'I ask you to walk me through one task, from the first input to the finished job. We use that example to agree on what the first version needs to do.',
  },
];

const aboutSchema = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  name: 'About Ricky - OakCodeAndTechSolutions',
  description: 'A-Grade licensed electrician and full-stack developer in Melbourne.',
  url: `${BASE_URL}/about`,
  mainEntity: { '@id': `${BASE_URL}/#person` },
};

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }}
      />
      <section
        aria-labelledby="about-heading"
        className="container py-8 sm:py-16"
      >
        <header className="min-w-0">
          <p className="mb-2 text-sm font-semibold text-primary">Melbourne, Victoria</p>
          <h1 id="about-heading" className="display-xl font-display font-bold">
            Hi, I’m Ricky
          </h1>
          <p className="mt-3 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
            I’m an A-Grade electrician and web developer. I help with installations and repairs,
            build sites for businesses and make tools for work such as quoting and job management.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 sm:mt-6">
            <Button asChild className="min-h-11">
              <Link href="/projects">
                See my work <ArrowRight className="ml-2 h-4 w-4 shrink-0" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" className="min-h-11">
              <Link href="/contact">Get in touch</Link>
            </Button>
          </div>
        </header>
      </section>

      <section className="border-y bg-surface-1 py-9 sm:py-14" aria-labelledby="about-background">
        <div className="container grid gap-5 md:grid-cols-[1fr_2fr] md:gap-10">
          <h2 id="about-background" className="display-md font-display font-bold">
            My background
          </h2>
          <ol className="relative min-w-0 space-y-5 border-l pl-5 sm:space-y-7 sm:pl-7">
            {timeline.map((item) => (
              <li key={item.title} className="relative">
                <span
                  aria-hidden
                  className="absolute -left-[1.55rem] top-1.5 size-2 rounded-full bg-primary ring-4 ring-surface-1 sm:-left-[2.05rem]"
                />
                <h3 className="font-display font-semibold text-lg mt-1">{item.title}</h3>
                <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {item.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-9 sm:py-14" aria-labelledby="about-process">
        <div className="container">
          <h2 id="about-process" className="display-md mb-4 font-display font-bold sm:mb-6">
            How I work
          </h2>
          <ul className="grid gap-3 md:grid-cols-3 sm:gap-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <li
                  key={card.title}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 rounded-xl border bg-card p-4 sm:p-5"
                >
                  <Icon aria-hidden className="mt-0.5 h-5 w-5 text-primary" />
                  <h3 className="font-display text-lg font-semibold leading-tight">{card.title}</h3>
                  <p className="col-start-2 text-sm leading-relaxed text-muted-foreground">
                    {card.description}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="border-t bg-surface-1 py-9 sm:py-14" aria-labelledby="about-skills">
        <div className="container">
          <h2 id="about-skills" className="display-md mb-4 font-display font-bold sm:mb-6">
            Skills and expertise
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {skills.map((skill) => {
              const Icon = skill.icon;
              return (
                <li
                  key={skill.title}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1.5 rounded-xl border bg-card p-4 sm:p-5"
                >
                  <Icon aria-hidden className="h-5 w-5 text-primary" />
                  <h3 className="font-display font-semibold">{skill.title}</h3>
                  <p className="col-start-2 text-sm leading-relaxed text-muted-foreground">
                    {skill.description}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
