import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

const navLinkClass =
  "inline-flex h-8 items-center rounded-full px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

interface LandingHeaderProps {
  signedIn: boolean;
}

export function LandingHeader({ signedIn }: LandingHeaderProps) {
  const ctaHref = signedIn ? "/workspaces" : "/login";
  const ctaLabel = signedIn ? "Open workspace" : "Sign in";

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
            S
          </span>
          <span className="text-[15px] font-medium tracking-tight">
            Syncora
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 md:flex"
        >
          <a href="#features" className={navLinkClass}>
            Features
          </a>
          <a href="#how-it-works" className={navLinkClass}>
            How it works
          </a>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle className="size-9 sm:size-8" />
          <Button
            render={<Link href={ctaHref}>{ctaLabel}</Link>}
            nativeButton={false}
            className="h-9 rounded-full px-4 text-sm font-medium sm:h-8 sm:px-3.5"
          />
        </div>
      </div>
    </header>
  );
}
