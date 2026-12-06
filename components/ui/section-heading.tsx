interface SectionHeadingProps {
  badge: string;
  title: string;
  description: string;
}

export function SectionHeading({ badge, title, description }: SectionHeadingProps) {
  return (
    <div className="mx-auto flex max-w-[58rem] flex-col items-center gap-4 sm:gap-5 text-center">
      <span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs sm:text-sm font-medium text-primary">
        {badge}
      </span>
      <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold gradient-text glow-text">
        {title}
      </h2>
      <p className="max-w-[85%] text-muted-foreground text-base sm:text-lg">{description}</p>
    </div>
  );
}
