import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { AuthTrigger } from "@/components/auth/auth-dialog";
import { Reveal } from "./reveal";

interface ClosingCtaProps {
  signedIn: boolean;
}

export function ClosingCta({ signedIn }: ClosingCtaProps) {
  const ctaClassName =
    "group mt-8 inline-flex h-10 items-center gap-2.5 rounded-full bg-background py-1 pl-5 pr-1 text-sm font-medium text-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  const ctaContent = (
    <>
      <span>{signedIn ? "Open workspace" : "Start writing"}</span>
      <span className="flex size-8 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-200 group-hover:translate-x-px group-hover:-translate-y-px motion-reduce:transition-none">
        <ArrowUpRight className="size-4" />
      </span>
    </>
  );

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

            {signedIn ? (
              <Link href="/workspaces" className={ctaClassName}>
                {ctaContent}
              </Link>
            ) : (
              <AuthTrigger className={ctaClassName}>{ctaContent}</AuthTrigger>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
