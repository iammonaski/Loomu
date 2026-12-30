import Link from "next/link";
import { ArrowUpRight, GithubLogo } from "@phosphor-icons/react/dist/ssr";
import { AuthTrigger } from "@/components/auth/auth-dialog";
import { LoomBadge } from "@/components/brand/loom-logo";

const GITHUB_URL = "https://github.com/iammonaski/syncora";

const footerLinkClass =
  "inline-flex w-fit items-center gap-1 rounded-lg py-1 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

interface SiteFooterProps {
  signedIn: boolean;
}

export function SiteFooter({ signedIn }: SiteFooterProps) {
  return (
    <footer className="relative overflow-x-clip border-t border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 pb-10 pt-16 sm:px-6 sm:pb-12 sm:pt-20">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-[1.5fr_1fr_1fr] md:gap-8">
          {/* Brand + OSS star CTA */}
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <LoomBadge />
              <span className="text-[15px] font-medium tracking-tight text-foreground">
                Loomu
              </span>
            </Link>

            <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground">
              A calm workspace for your team&apos;s docs. Live editing, Koda AI,
              voice calls, web publishing and export — open source on GitHub.
            </p>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-6 inline-flex h-10 items-center gap-2.5 rounded-full border border-border bg-background py-1 pl-4 pr-1 text-sm font-medium text-foreground transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <GithubLogo className="size-4 text-foreground" weight="fill" />
              <span>Star on GitHub</span>
              <span className="flex size-8 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-200 group-hover:translate-x-px group-hover:-translate-y-px motion-reduce:transition-none">
                <ArrowUpRight className="size-4" />
              </span>
            </a>
          </div>

          {/* Product links */}
          <div>
            <h3 className="text-xs font-medium text-foreground">Product</h3>
            <nav aria-label="Product" className="mt-4 flex flex-col gap-1.5">
              <a href="#koda-ai" className={footerLinkClass}>
                Koda AI
              </a>
              <a href="#features" className={footerLinkClass}>
                Features
              </a>
              <a href="#how-it-works" className={footerLinkClass}>
                How it works
              </a>
              {signedIn ? (
                <Link href="/workspaces" className={footerLinkClass}>
                  Dashboard
                </Link>
              ) : (
                <AuthTrigger className={footerLinkClass}>Sign in</AuthTrigger>
              )}
            </nav>
          </div>

          {/* Open source links */}
          <div>
            <h3 className="text-xs font-medium text-foreground">Open source</h3>
            <nav
              aria-label="Open source"
              className="mt-4 flex flex-col gap-1.5"
            >
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={footerLinkClass}
              >
                Repository
                <ArrowUpRight className="size-3.5 opacity-60" />
              </a>
              <a
                href={`${GITHUB_URL}/issues`}
                target="_blank"
                rel="noopener noreferrer"
                className={footerLinkClass}
              >
                Report an issue
                <ArrowUpRight className="size-3.5 opacity-60" />
              </a>
            </nav>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col gap-3 border-t border-border/60 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">© 2026 Loomu</p>
          <p className="font-mono text-xs text-muted-foreground">
            Built with Yjs, Hocuspocus, BlockNote &amp; LiveKit
          </p>
        </div>
      </div>
    </footer>
  );
}
