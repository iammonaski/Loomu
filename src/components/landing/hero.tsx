import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { AuthTrigger } from "@/components/auth/auth-dialog";
import { LiveSyncWord } from "./live-sync-word";
import { ProductMockup } from "./product-mockup";

interface HeroProps {
  signedIn: boolean;
}

export function Hero({ signedIn }: HeroProps) {
  const ctaClassName =
    "group relative inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-full bg-foreground px-10 py-1 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-auto sm:pl-5 sm:pr-1";
  const ctaContent = (
    <>
      <span>{signedIn ? "Open workspace" : "Start writing"}</span>
      <span className="absolute right-1 flex size-8 items-center justify-center rounded-full bg-background text-foreground transition-transform duration-200 group-hover:translate-x-px group-hover:-translate-y-px sm:static motion-reduce:transition-none">
        <ArrowUpRight className="size-4" />
      </span>
    </>
  );

  return (
    <section className="relative overflow-x-clip">
      {/* Subtle dot-grid paper backdrop masked gently around the headline */}
      <div
        aria-hidden="true"
        className="landing-dot-bg pointer-events-none absolute inset-x-0 top-0 -z-20 h-[40rem] [mask-image:radial-gradient(ellipse_72%_64%_at_50%_18%,#000_25%,transparent_100%)]"
      />
      {/* Quiet vertical document margin guides on larger screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 -z-20 hidden w-full max-w-6xl -translate-x-1/2 border-x border-border/50 [mask-image:linear-gradient(to_bottom,transparent_0%,#000_12%,#000_65%,transparent_100%)] lg:block"
      />
      {/* Soft indigo ambient wash framing the headline and mockup top edge */}
      <div
        aria-hidden="true"
        className="landing-hero-wash pointer-events-none absolute left-1/2 top-[16rem] -z-10 h-[34rem] w-[min(74rem,130vw)] -translate-x-1/2 rounded-full blur-3xl sm:top-[18rem] lg:top-[20rem]"
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 pb-20 pt-16 text-center sm:px-6 sm:pb-28 sm:pt-24 lg:pt-28">
        <span className="landing-enter inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/80 px-3 py-1 text-xs text-muted-foreground backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-success" />
          Now with Koda AI &amp; workspace voice calls
        </span>

        <h1 className="landing-enter landing-enter-delay-1 mt-7 max-w-4xl text-balance text-4xl font-medium leading-[1.06] tracking-[-0.038em] text-foreground sm:text-5xl md:text-[4rem] lg:text-[4.25rem]">
          Write together,
          <br />
          <span className="text-muted-foreground">always in</span>{" "}
          <LiveSyncWord />
        </h1>

        <p className="landing-enter landing-enter-delay-2 mt-10 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:mt-11 sm:text-[17px]">
          A calm workspace for your team&apos;s docs. Edit live with named
          cursors, talk in voice calls, publish or export anywhere, and write
          faster with Koda AI.
        </p>

        <div className="landing-enter landing-enter-delay-3 mt-9 flex w-full flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row">
          {signedIn ? (
            <Link href="/workspaces" className={ctaClassName}>
              {ctaContent}
            </Link>
          ) : (
            <AuthTrigger className={ctaClassName}>{ctaContent}</AuthTrigger>
          )}
          <a
            href="#features"
            className="inline-flex h-10 w-full items-center justify-center rounded-full border border-border bg-background/80 px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-auto"
          >
            Explore features
          </a>
        </div>

        <div className="landing-enter landing-enter-delay-4 mt-14 w-full sm:mt-20">
          <ProductMockup />
        </div>
      </div>
    </section>
  );
}
