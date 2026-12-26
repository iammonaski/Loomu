"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { SignInPanel } from "@/components/auth/auth-dialog";
import { ThemeToggle } from "@/components/theme-toggle";

function LoginCard() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/workspaces";

  return (
    <div className="landing-enter w-full max-w-[400px] rounded-3xl border border-border bg-popover text-popover-foreground shadow-lg shadow-foreground/[0.04]">
      <SignInPanel callbackURL={nextPath} />
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-x-clip">
      {/* Subtle landing-page backdrop */}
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
          className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeft className="size-4" />
          <span>Back to home</span>
        </Link>
        <ThemeToggle className="size-9 sm:size-8" />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-4">
        <Suspense
          fallback={
            <div className="h-[252px] w-full max-w-[400px] rounded-3xl border border-border bg-popover/60" />
          }
        >
          <LoginCard />
        </Suspense>
      </main>
    </div>
  );
}
