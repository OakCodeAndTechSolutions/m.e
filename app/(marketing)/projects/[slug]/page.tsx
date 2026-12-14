import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { Button } from '@/components/ui/button';
import { featuredProjects, type FeaturedProject } from '@/lib/portfolio-projects';
import { BASE_URL } from '@/lib/site';
import { contactHref } from '@/lib/contact-form';
import { HouseComparison } from './HouseComparison';
import styles from './calculator-walkthrough.module.css';

type ProjectPageProps = { params: Promise<{ slug: string }> };

const enquiry = {
  web: { service: 'website', label: 'Discuss a website' },
  software: { service: 'custom_app', label: 'Discuss an app' },
  iot: { service: 'embedded', label: 'Discuss a hardware project' },
  electrical: { service: 'electrical', label: 'Request an electrical quote' },
} as const;

export const dynamicParams = false;

export function generateStaticParams() {
  return featuredProjects.map(({ slug }) => ({ slug }));
}

async function findProject(params: ProjectPageProps['params']) {
  const { slug } = await params;
  const index = featuredProjects.findIndex((project) => project.slug === slug);
  if (index < 0) notFound();
  return {
    project: featuredProjects[index],
    previousProject: index > 0 ? featuredProjects[index - 1] : undefined,
    nextProject: featuredProjects[index + 1],
  };
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { project } = await findProject(params);
  return generateSeoMetadata({
    title: `${project.title} | Ricky Oakley’s Portfolio`,
    description: project.summary,
    previewProject: project,
    canonical: `${BASE_URL}/projects/${project.slug}`,
  });
}

function ProjectFigure({
  image,
  preload,
  walkthrough = false,
}: {
  image: FeaturedProject['image'];
  preload?: boolean;
  walkthrough?: boolean;
}) {
  return (
    <figure className={walkthrough ? styles.frame : 'min-w-0'}>
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={
          walkthrough
            ? '(min-width: 1024px) min(68vw, 770px), 94vw'
            : '(min-width: 1280px) 1100px, 94vw'
        }
        preload={preload}
        className="mx-auto h-auto w-full rounded-2xl border bg-surface-2"
      />
      <figcaption className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {image.caption}
      </figcaption>
    </figure>
  );
}

function CalculatorWalkthrough({
  example,
  result,
  steps,
}: {
  example: FeaturedProject['image'];
  result: FeaturedProject['image'];
  steps: NonNullable<FeaturedProject['steps']>;
}) {
  const chapters = [
    { image: example, steps: steps.slice(0, 1), start: 1 },
    { image: result, steps: steps.slice(1), start: 2 },
  ];

  return (
    <section aria-labelledby="calculator-heading" className="border-t pt-4 sm:pt-6">
      <h2 id="calculator-heading" className="mb-4 font-display text-2xl font-bold sm:mb-6">
        An EV charger enquiry, from site visit to report
      </h2>
      <div className={styles.sequence}>
        {chapters.map((chapter) => (
          <div key={chapter.image.src} className={styles.chapter}>
            <ol
              start={chapter.start}
              className={`${styles.steps} list-decimal space-y-5 pl-5 marker:font-bold marker:text-primary`}
            >
              {chapter.steps.map((step) => (
                <li key={step.title} className="pl-1">
                  <h3 className="font-display font-bold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
            <ProjectFigure image={chapter.image} preload={chapter.start === 1} walkthrough />
          </div>
        ))}
      </div>
    </section>
  );
}

function ProjectInspection({
  image,
  inspection,
}: {
  image: FeaturedProject['image'];
  inspection: NonNullable<FeaturedProject['inspection']>;
}) {
  const focusPoints = Object.fromEntries(
    inspection.notes.map((note, index) => [`--focus-${index + 1}`, note.focus])
  ) as CSSProperties;

  return (
    <section className={styles.inspection} style={focusPoints} aria-labelledby="inspection-heading">
      <figure className="min-w-0">
        <div className={styles.inspectionImage}>
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes="(min-width: 1024px) 1030px, (min-width: 800px) 1280px, 155vw"
            preload
            className="h-auto w-full"
          />
        </div>
        <figcaption className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {image.caption}
        </figcaption>
      </figure>
      <div className="min-w-0 self-center">
        <h2 id="inspection-heading" className="mb-3 font-display text-2xl font-bold tracking-tight">
          {inspection.heading}
        </h2>
        {inspection.notes.map((note) => (
          <details key={note.title} name="project-inspection" className={styles.note}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 font-medium text-foreground [&::-webkit-details-marker]:hidden">
              {note.title} <Plus aria-hidden className="size-4 shrink-0 text-primary" />
            </summary>
            <p className="text-sm leading-relaxed text-muted-foreground">{note.detail}</p>
            <a
              href={note.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              {note.linkLabel} <ArrowUpRight aria-hidden size={15} />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </details>
        ))}
      </div>
    </section>
  );
}

function ProjectLink({
  link: { href, label, external, nofollow },
  primary = false,
}: {
  link: FeaturedProject['links'][number];
  primary?: boolean;
}) {
  return (
    <Button
      asChild
      variant={primary ? 'default' : 'outline'}
      className="min-h-11 w-fit whitespace-normal"
    >
      {external ? (
        <a
          href={href}
          target="_blank"
          rel={nofollow ? 'noopener noreferrer nofollow' : 'noopener noreferrer'}
        >
          {label} <ArrowUpRight className="ml-2 h-4 w-4 shrink-0" aria-hidden />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        <Link href={href}>
          {label} <ArrowRight className="ml-2 h-4 w-4 shrink-0" aria-hidden />
        </Link>
      )}
    </Button>
  );
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { project, previousProject, nextProject } = await findProject(params);
  const [primaryLink, ...relatedLinks] = project.links;
  const enquiries = project.enquiryCategories ?? [project.categoryKey];
  const story = [
    { title: project.chapterTitles[0], body: project.challenge },
    { title: project.chapterTitles[1], body: project.approach },
    { title: project.chapterTitles[2], body: project.outcome },
  ];

  return (
    <article className="container max-w-6xl pb-12 pt-4 sm:pb-20 sm:pt-8">
      <Link
        href="/projects"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" /> All work
      </Link>
      <header className="mb-6 mt-3 max-w-4xl sm:mb-8 sm:mt-5">
        <p className="mb-2 text-sm font-semibold text-primary">{project.category}</p>
        <h1 className="text-balance font-display text-[clamp(2.125rem,6vw,4.5rem)] font-bold leading-[1.08] tracking-tight">
          {project.title}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {project.summary}
        </p>
        {primaryLink && (
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
            <ProjectLink link={primaryLink} primary />
            {enquiries.length > 1 && (
              <a
                href="#project-enquiries"
                className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                Get a quote <ArrowDown aria-hidden size={16} />
              </a>
            )}
          </div>
        )}
      </header>
      {project.slug === 'interactive-house' ? (
        <HouseComparison finished={project.image} />
      ) : project.steps && project.walkthroughImage ? (
        <CalculatorWalkthrough
          example={project.image}
          result={project.walkthroughImage}
          steps={project.steps}
        />
      ) : project.inspection ? (
        <ProjectInspection image={project.image} inspection={project.inspection} />
      ) : (
        <ProjectFigure image={project.image} preload />
      )}
      <div className="mt-8 grid gap-8 sm:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,18rem)] lg:gap-12">
        <div className="min-w-0 space-y-7 sm:space-y-9">
          {story.map(({ title, body }) => (
            <section key={title} className="border-t border-border pt-4 sm:pt-6">
              <h2 className="mb-2 font-display text-xl font-bold sm:text-2xl">{title}</h2>
              <p className="max-w-[64ch] leading-relaxed text-muted-foreground">{body}</p>
            </section>
          ))}
        </div>
        <aside
          aria-label="Project details"
          className="min-w-0 self-start rounded-xl border bg-card p-4 sm:p-6"
        >
          <h2 className="mb-3 font-display text-lg font-bold">
            {project.technologyHeading ?? 'Built with'}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {project.technology.map((technology) => (
              <li className="brand-chip" key={technology}>
                {technology}
              </li>
            ))}
          </ul>
          {relatedLinks.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2 border-t pt-4 lg:flex-col lg:items-start">
              {relatedLinks.map((link) => (
                <ProjectLink key={link.href} link={link} />
              ))}
            </div>
          )}
          <div id="project-enquiries" className="mt-5 grid gap-2 border-t pt-4">
            {enquiries.map((category) => {
              const { service, label } = enquiry[category];
              return (
                <Button key={service} asChild>
                  <Link href={contactHref(service)}>
                    {label} <ArrowRight aria-hidden />
                  </Link>
                </Button>
              );
            })}
          </div>
        </aside>
      </div>
      <nav
        aria-label="More portfolio work"
        className="mt-10 grid gap-2 border-t pt-5 sm:mt-14 sm:grid-cols-2 sm:gap-4"
      >
        <ProjectNavigation project={previousProject} direction="Previous" />
        <ProjectNavigation project={nextProject} direction="Next" />
      </nav>
    </article>
  );
}

function ProjectNavigation({
  project,
  direction,
}: {
  project?: FeaturedProject;
  direction: 'Previous' | 'Next';
}) {
  const Icon = direction === 'Previous' ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={project ? `/projects/${project.slug}` : '/projects'}
      className="group flex min-h-16 items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div>
        {project && <p className="mb-1 text-xs font-semibold text-primary">{direction} project</p>}
        <p className="font-display font-bold underline-offset-4 group-hover:underline">
          {project?.title ?? 'All work'}
        </p>
      </div>
      <Icon aria-hidden className="h-4 w-4 shrink-0 text-primary" />
    </Link>
  );
}
