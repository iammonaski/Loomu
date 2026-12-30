import { Reveal } from "./reveal";

interface Step {
  number: string;
  title: string;
  description: string;
}

const steps: Step[] = [
  {
    number: "01",
    title: "Sign in with Google",
    description:
      "No passwords to manage. Your account is ready in one click across devices.",
  },
  {
    number: "02",
    title: "Create or join a workspace",
    description:
      "Start a workspace and copy the invite link, or join a teammate with theirs.",
  },
  {
    number: "03",
    title: "Write, talk & ship together",
    description:
      "Draft with Koda AI, jump into a workspace voice call, publish a read-only link, or export to PDF and DOCX.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-t border-border/60"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
        <Reveal className="max-w-xl">
          <p className="font-mono text-xs text-primary">How it works</p>
          <h2 className="mt-3 text-balance text-2xl font-medium tracking-[-0.025em] text-foreground sm:text-4xl">
            From sign in to writing in under a minute
          </h2>
        </Reveal>

        <ol className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
          {steps.map((step, index) => (
            <li key={step.number}>
              <Reveal delay={index * 70}>
                <div className="border-t border-border pt-6">
                  <span className="font-mono text-xs text-muted-foreground">
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-base font-medium text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
