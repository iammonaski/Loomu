import { AuthModalProvider } from "@/components/auth/auth-dialog";
import { ClosingCta } from "./closing-cta";
import { Features } from "./features";
import { Hero } from "./hero";
import { HowItWorks } from "./how-it-works";
import { KodaShowcase } from "./koda-showcase";
import { LandingHeader } from "./landing-header";
import { SiteFooter } from "./site-footer";
import { SmoothScroll } from "./smooth-scroll";

export function LandingPage({ signedIn }: { signedIn: boolean }) {
  const content = (
    <div className="flex min-h-full flex-1 flex-col">
      <SmoothScroll />
      <LandingHeader signedIn={signedIn} />
      <main className="flex-1">
        <Hero signedIn={signedIn} />
        <KodaShowcase />
        <Features />
        <HowItWorks />
        <ClosingCta signedIn={signedIn} />
      </main>
      <SiteFooter signedIn={signedIn} />
    </div>
  );

  if (signedIn) return content;
  return <AuthModalProvider>{content}</AuthModalProvider>;
}
