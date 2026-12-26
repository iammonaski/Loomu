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
    <section className="relative">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 pb-16 pt-14 text-center sm:px-6 sm:pb-24 sm:pt-24">
        <span className="landing-enter inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-success" />
          Real-time collaborative workspace
        </span>

        <h1 className="landing-enter landing-enter-delay-1 mt-6 max-w-3xl text-balance text-4xl font-medium tracking-[-0.03em] text-foreground sm:text-5xl md:text-[3.5rem] md:leading-[1.08]">
          Write together,
          <br />
          always in{" "}
          <span className="relative inline-block">
            <span
              className="rounded-lg px-2 py-0.5 sm:px-2.5"
              style={{
                backgroundColor: `${highlightColor}1f`,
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
              className="pointer-events-none absolute bottom-0 left-0 top-0 w-0.5 rounded-full"
              style={{ backgroundColor: highlightColor }}
            />
          </span>
        </h1>

        <p className="landing-enter landing-enter-delay-2 mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-[17px]">
          A calm place for your team&apos;s docs. Edit pages live with named
          cursors, comment on any selection, and keep working offline.
        </p>

        <div className="landing-enter landing-enter-delay-3 mt-8 flex w-full flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row">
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
            render={<a href="#how-it-works">See how it works</a>}
            nativeButton={false}
            className="h-10 w-full rounded-full px-5 font-medium sm:w-auto"
          />
        </div>

        <div className="landing-enter landing-enter-delay-4 mt-14 w-full sm:mt-20">
          <ProductMockup />
        </div>
      </div>
    </section>
  );
}
