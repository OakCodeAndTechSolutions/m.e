import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { featuredProjects } from '@/lib/portfolio-projects';

export function ProjectPreview({ slug, title }: { slug: string; title?: string }) {
  const project = featuredProjects.find((entry) => entry.slug === slug);
  if (!project) return null;
  const { image } = project;

  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group block w-full min-w-0 max-w-xl rounded-xl"
    >
      <div className="overflow-hidden rounded-xl border bg-surface-2 shadow-sm">
        <Image
          src={image.src}
          alt=""
          width={image.width}
          height={image.height}
          sizes="(min-width: 1280px) 540px, (min-width: 1024px) 43vw, (min-width: 640px) 575px, 94vw"
          className="h-auto w-full motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.025]"
        />
      </div>
      <div className="flex min-h-11 items-center justify-between gap-4 pt-3">
        <div>
          <p className="text-sm text-muted-foreground">{project.category}</p>
          <p className="font-semibold tracking-tight underline-offset-4 group-hover:underline">
            {title ?? project.title}
          </p>
        </div>
        <ArrowRight aria-hidden size={20} className="shrink-0 text-primary" />
      </div>
    </Link>
  );
}
