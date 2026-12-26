import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { presencePalette, presenceTextColor } from "@/domain/colors";
import { ProductMockup } from "./product-mockup";

interface HeroProps {
  signedIn: boolean;
}

const highlightColor = presencePalette[0];

export function Hero({ signedIn }: HeroProps) {
  const primaryHref = signedIn ? "/workspaces" : "/login";
  const primaryLabel = signedIn ? "Open workspace" : "Start writing";

  return (
    <section className="relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="landing-grid-bg pointer-events-none absolute inset-x-0 top-0 -z-20 h-[38rem] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_35%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="landing-hero-aura pointer-events-none absolute left-1/2 top-[19rem] -z-10 h-[28rem] w-[min(78rem,140vw)] -translate-x-1/2 rounded-full blur-3xl sm:top-[22rem] lg:top-[24rem]"
      />
      <div
        aria-hidden="true"
        className="landing-hero-arc pointer-events-none absolute left-1/2 top-[27rem] -z-10 h-[72rem] w-[72rem] -translate-x-1/2 rounded-full [mask-image:linear-gradient(to_bottom,#000_0%,#000_26%,transparent_54%)] sm:top-[30rem] sm:h-[96rem] sm:w-[96rem] lg:top-[31rem] lg:h-[112rem] lg:w-[112rem]"
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 pb-20 pt-16 text-center sm:px-6 sm:pb-28 sm:pt-24 lg:pt-28">
        <span className="landing-enter inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/80 px-3 py-1 text-xs text-muted-foreground backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-success" />
          Real-time collaborative docs
        </span>

        <h1 className="landing-enter landing-enter-delay-1 mt-7 max-w-4xl text-balance text-4xl font-medium leading-[1.06] tracking-[-0.038em] text-foreground sm:text-5xl md:text-[4rem] lg:text-[4.25rem]">
          Write together,
          <br />
          <span className="text-muted-foreground">always in</span>{" "}
          <span className="relative inline-block">
            <span
              className="rounded-xl px-2 py-0.5 text-foreground sm:px-3"
              style={{
                backgroundColor: `${highlightColor}1c`,
              }}
            >
              sync
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-0.5 -top-5 inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium leading-none tracking-normal sm:-top-6"
              style={{
                backgroundColor: highlightColor,
                color: presenceTextColor(highlightColor),
              }}
            >
              Amara
            </span>
            <span
              aria-hidden="true"
              className="landing-cursor-caret pointer-events-none absolute bottom-1 left-0 top-1 w-0.5 rounded-full"
              style={{ backgroundColor: highlightColor }}
            />
          </span>
        </h1>

        <p className="landing-enter landing-enter-delay-2 mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-[17px]">
          A calm workspace for your team&apos;s docs. Edit pages live with named
          cursors, leave comments inline, and keep writing when offline.
        </p>

        <div className="landing-enter landing-enter-delay-3 mt-9 flex w-full flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row">
          <Button
            render={
              <Link href={primaryHref}>
                {primaryLabel}
                <ArrowRight className="size-4" />
              </Link>
            }
            nativeButton={false}
            className="h-10 w-full rounded-full px-5 font-medium sm:w-auto"
          />
          <Button
            variant="outline"
            render={<a href="#features">Explore features</a>}
            nativeButton={false}
            className="h-10 w-full rounded-full bg-background/80 px-5 font-medium sm:w-auto"
          />
        </div>

        <div className="landing-enter landing-enter-delay-4 mt-14 w-full sm:mt-20">
          <ProductMockup />
        </div>
      </div>
    </section>
  );
}
