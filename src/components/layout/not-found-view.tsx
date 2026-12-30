import Link from "next/link";
import { Compass, FileX } from "@phosphor-icons/react/dist/ssr";
import { LoomBadge } from "@/components/brand/loom-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NotFoundAction {
  href: string;
  label: string;
}

interface NotFoundViewProps {
  title: string;
  description: string;
  icon?: "compass" | "file-x";
  code?: string;
  primaryAction: NotFoundAction;
  secondaryAction?: NotFoundAction;
  variant?: "standalone" | "embedded";
}

function NotFoundCard({
  title,
  description,
  icon = "compass",
  code = "404",
  primaryAction,
  secondaryAction,
}: Omit<NotFoundViewProps, "variant">) {
  const Icon = icon === "file-x" ? FileX : Compass;

  return (
    <section
      aria-labelledby="not-found-title"
      className="w-full max-w-[420px] rounded-3xl border border-border bg-popover p-6 text-popover-foreground shadow-lg shadow-foreground/[0.04] sm:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <div
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-muted/60 text-muted-foreground"
        >
          <Icon className="size-6" />
        </div>
        <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2.5 py-1 font-mono text-xs text-muted-foreground">
          {code}
        </span>
      </div>

      <div className="mt-5 space-y-2">
        <h1
          id="not-found-title"
          className="text-2xl font-medium tracking-tight text-foreground"
        >
          {title}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          nativeButton={false}
          render={<Link href={primaryAction.href} />}
          className="h-10 rounded-full px-4 sm:h-9"
        >
          {primaryAction.label}
        </Button>
        {secondaryAction && (
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href={secondaryAction.href} />}
            className="h-10 rounded-full px-4 sm:h-9"
          >
            {secondaryAction.label}
          </Button>
        )}
      </div>
    </section>
  );
}

export function NotFoundView({
  variant = "standalone",
  ...props
}: NotFoundViewProps) {
  if (variant === "embedded") {
    return (
      <main className="flex min-h-[calc(100svh-3rem)] flex-1 items-center justify-center px-4 py-12">
        <NotFoundCard {...props} />
      </main>
    );
  }

  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-x-clip bg-background">
      <div
        aria-hidden="true"
        className="landing-dot-bg pointer-events-none fixed inset-0 -z-20 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_40%,#000_20%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="landing-hero-wash pointer-events-none fixed left-1/2 top-1/2 -z-10 h-[36rem] w-[min(64rem,130vw)] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
      />

      <header className="flex h-16 w-full items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-sm font-medium text-foreground transition-colors",
            "hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          )}
        >
          <LoomBadge size="sm" />
          <span>Loomu</span>
        </Link>
        <ThemeToggle className="size-9 sm:size-8" />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-4">
        <NotFoundCard {...props} />
      </main>
    </div>
  );
}
