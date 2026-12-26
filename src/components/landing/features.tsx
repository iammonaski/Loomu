import {
  Check,
  Copy,
  FileText,
  MagnifyingGlass,
  WifiSlash,
} from "@phosphor-icons/react/dist/ssr";
import { presencePalette, presenceTextColor } from "@/domain/colors";
import { Reveal } from "./reveal";

function LiveEditingPreview() {
  const c1 = presencePalette[0];
  const c2 = presencePalette[2];

  return (
    <div
      aria-hidden="true"
      className="mt-8 rounded-2xl border border-border/80 bg-background p-5"
    >
      <div className="flex items-center justify-between gap-2 pb-3 text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground/80">
          Release checklist
        </span>
        <div className="flex -space-x-1.5">
          {[
            { initials: "AO", color: c1 },
            { initials: "CE", color: c2 },
          ].map((user) => (
            <span
              key={user.initials}
              className="flex size-5 items-center justify-center rounded-full text-[9px] font-medium ring-2 ring-background"
              style={{
                backgroundColor: user.color,
                color: presenceTextColor(user.color),
              }}
            >
              {user.initials}
            </span>
          ))}
        </div>
      </div>
      <div className="space-y-2.5 border-t border-border/60 pt-3.5 text-sm leading-relaxed text-foreground/85">
        <p>
          Final QA notes are ready for{" "}
          <span
            className="rounded px-1 py-0.5"
            style={{ backgroundColor: `${c2}24` }}
          >
            review
          </span>
          <span className="relative ml-0.5 inline-block align-baseline">
            <span
              className="landing-cursor-caret inline-block h-3.5 w-0.5 translate-y-0.5 rounded-full"
              style={{ backgroundColor: c2 }}
            />
            <span
              className="absolute -top-4 left-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[9px] font-medium leading-none"
              style={{ backgroundColor: c2, color: presenceTextColor(c2) }}
            >
              Chidi
            </span>
          </span>
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Two people can edit the same paragraph at once and every keystroke
          merges deterministically.
        </p>
      </div>
    </div>
  );
}

function OfflineSyncPreview() {
  return (
    <div aria-hidden="true" className="mt-8 space-y-2">
      <div className="flex items-center justify-between rounded-xl border border-background/15 bg-background/10 px-3 py-2.5 text-xs text-background/85">
        <span className="inline-flex items-center gap-2">
          <WifiSlash className="size-3.5 text-warning" />
          Offline, 3 pending
        </span>
        <span className="font-mono text-[10px] text-background/60">local</span>
      </div>
      <div className="flex items-center justify-between rounded-xl border border-background/15 bg-background/5 px-3 py-2.5 text-xs text-background">
        <span className="inline-flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-success" />
          Connected · merged
        </span>
        <Check className="size-3.5 text-success" />
      </div>
    </div>
  );
}

function CommentsPreview() {
  const c = presencePalette[4];

  return (
    <div
      aria-hidden="true"
      className="mt-8 rounded-xl border border-border/80 bg-background p-3.5"
    >
      <p className="border-l-2 border-primary/50 pl-2 text-[11px] text-muted-foreground">
        &ldquo;Move invite link to top bar&rdquo;
      </p>
      <div className="mt-3 flex items-center gap-2">
        <span
          className="flex size-5 items-center justify-center rounded-full text-[9px] font-medium"
          style={{ backgroundColor: c, color: presenceTextColor(c) }}
        >
          TA
        </span>
        <span className="text-[11px] font-medium text-foreground">Tobi</span>
        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
          <Check className="size-2.5" />
          Resolve
        </span>
      </div>
    </div>
  );
}

function PageTreePreview() {
  return (
    <div
      aria-hidden="true"
      className="mt-8 space-y-1.5 rounded-xl border border-border/80 bg-background p-3"
    >
      <div className="flex h-7 items-center gap-2 rounded-lg bg-muted/50 px-2 text-[11px] text-muted-foreground">
        <MagnifyingGlass className="size-3" />
        <span>Quick find</span>
        <kbd className="ml-auto rounded border border-border px-1 font-mono text-[9px]">
          ⌘K
        </kbd>
      </div>
      <div className="flex h-6 items-center gap-2 rounded-lg px-2 text-[11px] text-foreground">
        <FileText className="size-3 text-muted-foreground" />
        <span>Product specs</span>
      </div>
      <div className="flex h-6 items-center gap-2 rounded-lg bg-muted/60 pl-5 pr-2 text-[11px] font-medium text-foreground">
        <FileText className="size-3 text-muted-foreground" />
        <span>Sync engine</span>
        <span
          className="ml-auto size-1.5 rounded-full"
          style={{ backgroundColor: presencePalette[1] }}
        />
      </div>
    </div>
  );
}

function RolesPreview() {
  return (
    <div
      aria-hidden="true"
      className="mt-8 space-y-2 rounded-xl border border-border/80 bg-background p-3"
    >
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-foreground">Amara Okafor</span>
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
          Owner
        </span>
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">Chidi Eze</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
          Editor
        </span>
      </div>
      <div className="flex h-7 items-center justify-between rounded-lg bg-muted/40 px-2.5 text-[10px] text-muted-foreground">
        <span className="truncate font-mono">syncora.app/join/a8f2</span>
        <Copy className="size-3 shrink-0" />
      </div>
    </div>
  );
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 border-t border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
        <Reveal className="max-w-xl">
          <p className="font-mono text-xs text-primary">Features</p>
          <h2 className="mt-3 text-balance text-2xl font-medium tracking-[-0.025em] text-foreground sm:text-4xl">
            Everything a page needs to stay in sync
          </h2>
          <p className="mt-3.5 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            Structure, content and presence in one calm workspace. Nothing to
            install and no setup for your team.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
          <Reveal className="md:col-span-2 lg:col-span-4">
            <article className="flex h-full flex-col justify-between rounded-3xl border border-border/80 bg-muted/30 p-6 transition-colors hover:border-foreground/15 sm:p-8">
              <div>
                <h3 className="text-lg font-medium tracking-tight text-foreground">
                  Live editing and presence
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                  Everyone edits the same document in real time with named
                  cursors, live avatars in the top bar and presence dots in the
                  sidebar.
                </p>
              </div>
              <LiveEditingPreview />
            </article>
          </Reveal>

          <Reveal delay={60} className="md:col-span-2 lg:col-span-2">
            <article className="flex h-full flex-col justify-between rounded-3xl bg-foreground p-6 text-background sm:p-8">
              <div>
                <h3 className="text-lg font-medium tracking-tight">
                  Offline-first sync
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-background/70">
                  Keep writing when the connection drops. Edits persist locally
                  and merge back automatically.
                </p>
              </div>
              <OfflineSyncPreview />
            </article>
          </Reveal>

          <Reveal delay={0} className="lg:col-span-2">
            <article className="flex h-full flex-col justify-between rounded-3xl border border-border/80 bg-muted/30 p-6 transition-colors hover:border-foreground/15">
              <div>
                <h3 className="text-base font-medium text-foreground">
                  Inline comments
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Start a thread on any selection, reply and resolve without
                  leaving the page.
                </p>
              </div>
              <CommentsPreview />
            </article>
          </Reveal>

          <Reveal delay={60} className="lg:col-span-2">
            <article className="flex h-full flex-col justify-between rounded-3xl border border-border/80 bg-muted/30 p-6 transition-colors hover:border-foreground/15">
              <div>
                <h3 className="text-base font-medium text-foreground">
                  Nested page tree
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Organise docs in a tree that scales with the team, with quick
                  find to jump anywhere.
                </p>
              </div>
              <PageTreePreview />
            </article>
          </Reveal>

          <Reveal delay={120} className="md:col-span-2 lg:col-span-2">
            <article className="flex h-full flex-col justify-between rounded-3xl border border-border/80 bg-muted/30 p-6 transition-colors hover:border-foreground/15">
              <div>
                <h3 className="text-base font-medium text-foreground">
                  Roles and invite links
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Share an invite link and manage editors or viewers as the
                  workspace owner.
                </p>
              </div>
              <RolesPreview />
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
