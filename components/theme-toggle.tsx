'use client';

import { useTheme } from 'next-themes';
import { Moon, Sun, Monitor } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useHasMounted } from '@/lib/hooks';
import { cn } from '@/lib/utils';

const appearance = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const;

export function ThemeOptions() {
  const { theme, setTheme } = useTheme();
  const mounted = useHasMounted();

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-muted-foreground">Appearance</legend>
      <div className="grid grid-cols-1 gap-2 [@container(min-width:17rem)]:grid-cols-3 group-data-[columns=true]/header:!grid-cols-3 group-data-[columns=false]/header:!grid-cols-1">
        {appearance.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={mounted && theme === value}
            onClick={() => setTheme(value)}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-md border bg-card px-1.5 text-xs font-medium text-muted-foreground aria-pressed:border-primary/55 aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            <Icon size={14} aria-hidden /> {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useHasMounted();

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="touch-target opacity-0"
        aria-hidden
        disabled
        tabIndex={-1}
      >
        <Sun className="h-5 w-5" />
      </Button>
    );
  }

  const itemClass = (active: boolean) => cn(active && 'bg-muted text-foreground font-medium');

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="touch-target relative">
          <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-popover text-popover-foreground border-border">
        {appearance.map(({ value, label, icon: Icon }) => (
          <DropdownMenuItem
            key={value}
            onClick={() => setTheme(value)}
            className={itemClass(theme === value)}
          >
            <Icon className="mr-2 h-4 w-4" aria-hidden /> {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
