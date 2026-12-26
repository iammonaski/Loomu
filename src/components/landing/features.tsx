import {
  ArrowRight,
  ArrowUpRight,
  CheckSquare,
  Code,
  Copy,
  FileText,
  Folder,
  Quotes,
  TextHOne,
  TextT,
  WifiHigh,
  WifiSlash,
} from "@phosphor-icons/react/dist/ssr";
import { presencePalette, presenceTextColor } from "@/domain/colors";
import { Reveal } from "./reveal";

function FeatureFooter({
  title,
  description,
  external = false,
}: {
  title: string;
  description: string;
  external?: boolean;
}) {
  return (
    <div className="mt-auto px-6 pb-6 pt-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[15px] font-medium tracking-tight text-foreground">
          {title}
        </h3>
        {external ? (
          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none" />
        ) : (
          <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none" />
        )}
      </div>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

function LiveCardsVisual() {
  const c1 = presencePalette[0];
  const c2 = presencePalette[2];
  const c3 = presencePalette[4];

  return (
    <div
      aria-hidden="true"
      className="relative flex h-60 w-full items-center justify-center overflow-hidden [mask-image:linear-gradient(to_bottom,#000_76%,transparent_100%)]"
    >
      {/* Far left */}
      <div className="absolute h-40 w-32 -translate-x-36 translate-y-4 -rotate-[14deg] rounded-2xl border border-border/80 bg-background/70 p-3 opacity-65">
        <div className="h-2 w-12 rounded-full bg-foreground/15" />
        <div className="mt-3 space-y-2">
          <div className="h-1.5 w-full rounded-full bg-foreground/10" />
          <div className="h-1.5 w-4/5 rounded-full bg-foreground/10" />
          <div className="h-1.5 w-3/5 rounded-full bg-foreground/10" />
        </div>
      </div>

      {/* Inner left */}
      <div className="absolute h-44 w-36 -translate-x-20 translate-y-2 -rotate-[7deg] rounded-2xl border border-border bg-background/90 p-3.5 opacity-90">
        <div className="flex items-center justify-between">
          <div className="h-2 w-14 rounded-full bg-foreground/20" />
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: c3 }}
          />
        </div>
        <div className="mt-3 space-y-2">
          <div className="h-1.5 w-full rounded-full bg-foreground/12" />
          <div className="h-1.5 w-5/6 rounded-full bg-foreground/12" />
          <div className="h-1.5 w-2/3 rounded-full bg-foreground/12" />
          <div className="h-1.5 w-3/4 rounded-full bg-foreground/10" />
        </div>
      </div>

      {/* Far right */}
      <div className="absolute h-40 w-32 translate-x-36 translate-y-4 rotate-[14deg] rounded-2xl border border-border/80 bg-background/70 p-3 opacity-65">
        <div className="h-2 w-10 rounded-full bg-foreground/15" />
        <div className="mt-3 space-y-2">
          <div className="h-1.5 w-full rounded-full bg-foreground/10" />
          <div className="h-1.5 w-3/4 rounded-full bg-foreground/10" />
          <div className="h-1.5 w-5/6 rounded-full bg-foreground/10" />
        </div>
      </div>

      {/* Inner right */}
      <div className="absolute h-44 w-36 translate-x-20 translate-y-2 rotate-[7deg] rounded-2xl border border-border bg-background/90 p-3.5 opacity-90">
        <div className="flex items-center justify-between">
          <div className="h-2 w-12 rounded-full bg-foreground/20" />
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: c2 }}
          />
        </div>
        <div className="mt-3 space-y-2">
          <div className="h-1.5 w-full rounded-full bg-foreground/12" />
          <div className="h-1.5 w-4/5 rounded-full bg-foreground/12" />
          <div className="h-1.5 w-full rounded-full bg-foreground/10" />
          <div className="h-1.5 w-1/2 rounded-full bg-foreground/10" />
        </div>
      </div>

      {/* Center hero card */}
      <div className="relative z-10 h-48 w-44 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-foreground">
            Launch notes
          </span>
          <span className="flex -space-x-1.5">
            {[c1, c2].map((color) => (
              <span
                key={color}
                className="size-4 rounded-full ring-2 ring-card"
                style={{ backgroundColor: color }}
              />
            ))}
          </span>
        </div>
        <div className="mt-3.5 space-y-2">
          <div className="h-1.5 w-full rounded-full bg-foreground/15" />
          <div className="h-1.5 w-5/6 rounded-full bg-foreground/12" />
          <div className="flex items-center gap-1 pt-0.5">
            <span
              className="rounded px-1.5 py-0.5 text-[10px] text-foreground"
              style={{ backgroundColor: `${c1}24` }}
            >
              Editing live
            </span>
            <span
              className="landing-cursor-caret inline-block h-3.5 w-0.5 rounded-full"
              style={{ backgroundColor: c1 }}
            />
          </div>
          <div className="h-1.5 w-4/5 rounded-full bg-foreground/12" />
          <div className="h-1.5 w-2/3 rounded-full bg-foreground/10" />
        </div>
        <span
          className="absolute -right-2.5 bottom-5 rounded-full px-2 py-0.5 text-[10px] font-medium leading-none"
          style={{ backgroundColor: c2, color: presenceTextColor(c2) }}
        >
          Chidi
        </span>
      </div>
    </div>
  );
}

function EditorDockVisual() {
  const icons = [TextT, TextHOne, CheckSquare, Quotes, Code];

  return (
    <div
      aria-hidden="true"
      className="relative flex h-60 w-full items-center justify-center overflow-hidden px-4"
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,transparent_12%,color-mix(in_oklch,var(--foreground)_7%,transparent)_28%,transparent_44%,color-mix(in_oklch,var(--foreground)_8%,transparent)_62%,transparent_78%)]" />
      <div className="relative flex items-center gap-1.5 rounded-2xl border border-border bg-card/90 p-2 backdrop-blur-md">
        {icons.map((Icon, index) => (
          <span
            key={index}
            className={
              index === 2
                ? "flex size-9 items-center justify-center rounded-xl bg-foreground text-background"
                : "flex size-9 items-center justify-center rounded-xl border border-border/70 bg-muted/50 text-muted-foreground"
            }
          >
            <Icon className="size-4" />
          </span>
        ))}
      </div>
    </div>
  );
}

function PageTreeVisual() {
  const rows = [
    { icon: Folder, label: "Product specs", active: false },
    { icon: FileText, label: "Roadmap Q3", active: false },
    { icon: FileText, label: "Launch notes", active: true },
    { icon: Folder, label: "Engineering", active: false },
    { icon: FileText, label: "Sync protocol", active: false },
  ];

  return (
    <div
      aria-hidden="true"
      className="relative flex h-60 w-full flex-col items-center justify-center overflow-hidden px-6 [mask-image:linear-gradient(to_bottom,transparent_0%,#000_26%,#000_74%,transparent_100%)]"
    >
      <div className="w-full space-y-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className={
              row.active
                ? "flex h-10 items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 text-xs font-medium text-foreground"
                : "flex h-9 items-center justify-between gap-3 rounded-xl bg-background/40 px-3.5 text-xs text-muted-foreground"
            }
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <row.icon className="size-3.5 shrink-0" />
              <span className="truncate">{row.label}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <span
                className={
                  row.active
                    ? "h-4 w-6 rounded border border-border bg-primary/15"
                    : "h-4 w-6 rounded bg-foreground/10"
                }
              />
              <span
                className={
                  row.active
                    ? "h-4 w-5 rounded border border-border bg-muted"
                    : "h-4 w-5 rounded bg-foreground/8"
                }
              />
              <span
                className={
                  row.active
                    ? "h-4 w-4 rounded-full bg-success/30"
                    : "h-4 w-4 rounded-full bg-foreground/8"
                }
              />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function OfflineToggleVisual() {
  return (
    <div
      aria-hidden="true"
      className="flex h-56 w-full flex-col items-center justify-center gap-3 px-6"
    >
      <div className="flex w-full max-w-[18rem] items-center rounded-xl border border-border bg-background/70 p-1 text-xs">
        <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-muted-foreground">
          <WifiSlash className="size-3.5 text-warning" />
          Offline
        </span>
        <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2 py-2 font-medium text-foreground">
          <WifiHigh className="size-3.5 text-success" />
          Online
        </span>
      </div>

      <div className="flex w-full max-w-[18rem] items-center rounded-xl border border-border bg-background/70 p-1 text-xs">
        <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-muted-foreground">
          IndexedDB
        </span>
        <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2 py-2 font-medium text-foreground">
          Yjs sync
        </span>
      </div>

      <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
        <span>syncora://local-first</span>
        <Copy className="size-3" />
      </div>
    </div>
  );
}

function SyncNetworkVisual() {
  const collaborators = [
    { name: "Amara", initials: "AO", color: presencePalette[0] },
    { name: "Chidi", initials: "CE", color: presencePalette[2] },
    { name: "Tobi", initials: "TA", color: presencePalette[4] },
  ];

  return (
    <div
      aria-hidden="true"
      className="relative flex h-56 w-full items-center justify-center px-6"
    >
      <div className="flex items-center">
        <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-lg font-medium text-foreground">
          S
        </div>

        <svg
          width="84"
          height="128"
          viewBox="0 0 84 128"
          fill="none"
          className="shrink-0"
        >
          <path
            d="M0 64 C42 64, 42 20, 84 20"
            stroke={collaborators[0]!.color}
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />
          <path
            d="M0 64 L84 64"
            stroke={collaborators[1]!.color}
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />
          <path
            d="M0 64 C42 64, 42 108, 84 108"
            stroke={collaborators[2]!.color}
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />
        </svg>

        <div className="flex flex-col gap-2.5">
          {collaborators.map((person) => (
            <div
              key={person.name}
              className="flex h-9 items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 text-xs font-medium text-foreground"
            >
              <span
                className="flex size-4 items-center justify-center rounded-full text-[8px] font-medium"
                style={{
                  backgroundColor: person.color,
                  color: presenceTextColor(person.color),
                }}
              >
                {person.initials}
              </span>
              <span>{person.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AccessVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-56 w-full flex-col items-center justify-center overflow-hidden px-6"
    >
      <span className="text-xs text-muted-foreground">Role-based access</span>
      <p className="mt-2 text-5xl font-medium tracking-[-0.04em] text-foreground">
        3 roles
      </p>
      <div className="mt-3 flex items-center gap-1.5">
        {["Owner", "Editor", "Viewer"].map((role) => (
          <span
            key={role}
            className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] text-muted-foreground"
          >
            {role}
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute -bottom-[11.5rem] left-1/2 h-52 w-[26rem] -translate-x-1/2 rounded-full border-t border-foreground/20 bg-[radial-gradient(ellipse_55%_50%_at_50%_0%,color-mix(in_oklch,var(--foreground)_10%,transparent),transparent_72%)]" />
    </div>
  );
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 border-t border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
        <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 className="text-balance text-2xl font-medium tracking-[-0.025em] text-foreground sm:text-4xl">
            What&apos;s inside
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Structure, content and real-time presence in one calm workspace.
            Nothing to install and no setup for your team.
          </p>
        </Reveal>

        {/* Row 1: Wide / Narrow / Wide */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[1.6fr_0.95fr_1.45fr]">
          <Reveal className="md:col-span-2 lg:col-span-1">
            <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-muted/45 transition-colors hover:border-foreground/15">
              <LiveCardsVisual />
              <FeatureFooter
                title="Live collaboration"
                description="Edit together in real time with named cursors, inline selections and active presence dots."
              />
            </article>
          </Reveal>

          <Reveal delay={50}>
            <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-muted/45 transition-colors hover:border-foreground/15">
              <EditorDockVisual />
              <FeatureFooter
                title="Rich block editor"
                description="Headings, checklists, quotes, code blocks and slash commands."
              />
            </article>
          </Reveal>

          <Reveal delay={100}>
            <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-muted/45 transition-colors hover:border-foreground/15">
              <PageTreeVisual />
              <FeatureFooter
                title="Nested page tree"
                description="Organise docs into a hierarchy and jump anywhere with quick find."
              />
            </article>
          </Reveal>
        </div>

        {/* Row 2: Medium / Wide / Narrow (staggered against row 1) */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[1.1fr_1.45fr_1.05fr]">
          <Reveal>
            <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-muted/45 transition-colors hover:border-foreground/15">
              <OfflineToggleVisual />
              <FeatureFooter
                title="Works offline"
                description="Edits are stored locally in your browser and merge cleanly when you reconnect."
              />
            </article>
          </Reveal>

          <Reveal delay={50}>
            <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-muted/45 transition-colors hover:border-foreground/15">
              <SyncNetworkVisual />
              <FeatureFooter
                title="Instant sync engine"
                description="Conflict-free merging keeps every open tab and teammate in lockstep."
              />
            </article>
          </Reveal>

          <Reveal delay={100} className="md:col-span-2 lg:col-span-1">
            <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-muted/45 transition-colors hover:border-foreground/15">
              <AccessVisual />
              <FeatureFooter
                title="Invite links & roles"
                description="Share a link to invite teammates and control editing access per workspace."
                external
              />
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
