import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Reveal } from "./reveal";

interface ClosingCtaProps {
  signedIn: boolean;
}

export function ClosingCta({ signedIn }: ClosingCtaProps) {
  const href = signedIn ? "/workspaces" : "/login";
  const label = signedIn ? "Open workspace" : "Start writing";

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 sm:pb-28">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-foreground px-6 py-16 text-center text-background sm:px-12 sm:py-24">
          <div
            aria-hidden="true"
            className="landing-grid-bg-inverted pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_20%,transparent_100%)]"
          />

          <div className="relative">
            <div className="mx-auto flex items-center justify-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-background text-xs font-medium text-foreground">
                S
              </span>
              <span className="text-sm font-medium tracking-tight">
                Syncora
              </span>
            </div>

            <h2 className="mx-auto mt-7 max-w-xl text-balance text-2xl font-medium tracking-[-0.025em] sm:text-4xl">
              Your team&apos;s notes, in one calm place
            </h2>
            <p className="mx-auto mt-3.5 max-w-md text-pretty text-sm leading-relaxed text-background/70 sm:text-base">
              Sign in with Google, create a workspace and share the invite link.
            </p>

            <Button
              render={
                <Link href={href}>
                  {label}
                  <ArrowRight className="size-4" />
                </Link>
              }
              nativeButton={false}
              className="mt-8 h-10 rounded-full bg-background px-5 font-medium text-foreground hover:bg-background/90"
            />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
