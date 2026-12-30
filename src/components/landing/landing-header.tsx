"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { AuthTrigger } from "@/components/auth/auth-dialog";
import { LoomBadge } from "@/components/brand/loom-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const navLinkClass =
  "inline-flex h-8 items-center rounded-full px-3 text-sm text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function CornerFillet({
  side,
  visible,
}: {
  side: "left" | "right";
  visible: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      className={cn(
        "pointer-events-none absolute top-0 hidden text-secondary/75 transition-opacity duration-300 ease-out sm:block motion-reduce:transition-none",
        side === "left" ? "-left-[23.5px]" : "-right-[23.5px] -scale-x-100",
        visible ? "opacity-100" : "opacity-0"
      )}
    >
      <path d="M24 0H0C13.2548 0 24 10.7452 24 24V0Z" fill="currentColor" />
    </svg>
  );
}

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

  const ctaClassName =
    "group inline-flex h-9 items-center gap-2 rounded-full bg-foreground py-1 pl-4 pr-1 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-9";
  const ctaContent = (
    <>
      <span>{signedIn ? "Dashboard" : "Sign in"}</span>
      <span className="flex size-7 items-center justify-center rounded-full bg-background text-foreground transition-transform duration-200 group-hover:translate-x-px group-hover:-translate-y-px motion-reduce:transition-none">
        <ArrowUpRight className="size-3.5" />
      </span>
    </>
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-16 w-full justify-center transition-[background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        scrolled
          ? "pointer-events-none bg-transparent"
          : "bg-background/80 backdrop-blur-md"
      )}
    >
      <div
        className={cn(
          "pointer-events-auto relative flex h-16 w-full items-center justify-between gap-4 transition-[max-width,padding,height,border-radius,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          scrolled
            ? "mx-3 h-14 max-w-4xl rounded-b-[26px] bg-secondary/75 px-4 backdrop-blur-md sm:mx-6 sm:h-[3.75rem] sm:rounded-b-[30px] sm:px-6"
            : "max-w-6xl px-4 sm:px-6"
        )}
      >
        <CornerFillet side="left" visible={scrolled} />
        <CornerFillet side="right" visible={scrolled} />

        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <LoomBadge />
          <span className="text-[15px] font-medium tracking-tight text-foreground">
            Loomu
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 md:flex"
        >
          <a href="#koda-ai" className={navLinkClass}>
            Koda AI
          </a>
          <a href="#features" className={navLinkClass}>
            Features
          </a>
          <a href="#how-it-works" className={navLinkClass}>
            How it works
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle className="size-9 sm:size-8" />
          {signedIn ? (
            <Link href="/workspaces" className={ctaClassName}>
              {ctaContent}
            </Link>
          ) : (
            <AuthTrigger className={ctaClassName}>{ctaContent}</AuthTrigger>
          )}
        </div>
      </div>
    </header>
  );
}
