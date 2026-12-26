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
    title: "Write together",
    description:
      "Open a page and type. Changes and cursors appear live, saved as you go.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-t border-border/70"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-xl">
          <p className="text-xs font-medium text-primary">How it works</p>
          <h2 className="mt-2.5 text-balance text-2xl font-medium tracking-tight sm:text-3xl">
            From sign in to writing in under a minute
          </h2>
        </div>

        <ol className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
          {steps.map((step) => (
            <li key={step.number} className="border-t border-border pt-5">
              <span className="font-mono text-xs text-muted-foreground">
                {step.number}
              </span>
              <h3 className="mt-3 text-base font-medium text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
