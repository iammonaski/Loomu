"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const navLinkClass =
  "inline-flex h-8 items-center rounded-full px-3 text-sm text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

interface LandingHeaderProps {
  signedIn: boolean;
}

export function LandingHeader({ signedIn }: LandingHeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const ctaHref = signedIn ? "/workspaces" : "/login";
  const ctaLabel = signedIn ? "Dashboard" : "Sign in";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex w-full justify-center transition-[padding,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        scrolled
          ? "pointer-events-none bg-transparent pt-3"
          : "bg-background/80 backdrop-blur-md"
      )}
    >
      <div
        className={cn(
          "pointer-events-auto relative flex w-full items-center justify-between gap-4 transition-[max-width,padding,height,border-radius,background-color,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          scrolled
            ? "landing-glass-nav mx-3 h-13 max-w-4xl rounded-full px-4 sm:mx-6 sm:h-14 sm:px-5"
            : "h-16 max-w-6xl border border-transparent px-4 sm:px-6"
        )}
      >
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
            S
          </span>
          <span className="text-[15px] font-medium tracking-tight text-foreground">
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

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle className="size-9 sm:size-8" />
          <Link
            href={ctaHref}
            className="group inline-flex h-9 items-center gap-2 rounded-full bg-foreground py-1 pl-4 pr-1 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-9"
          >
            <span>{ctaLabel}</span>
            <span className="flex size-7 items-center justify-center rounded-full bg-background text-foreground transition-transform duration-200 group-hover:translate-x-px group-hover:-translate-y-px motion-reduce:transition-none">
              <ArrowUpRight className="size-3.5" />
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
