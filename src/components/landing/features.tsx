import {
  Check,
  Copy,
  FileText,
  MagnifyingGlass,
  WifiSlash,
} from "@phosphor-icons/react/dist/ssr";
import { presencePalette, presenceTextColor } from "@/domain/colors";

function LiveEditingPreview() {
  const c1 = presencePalette[0];
  const c2 = presencePalette[2];

  return (
    <div
      aria-hidden="true"
      className="mt-6 rounded-xl border border-border bg-background p-4"
    >
      <div className="flex items-center justify-between gap-2 pb-3 text-[11px] text-muted-foreground">
        <span>Release checklist</span>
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
      <div className="space-y-2.5 border-t border-border/70 pt-3 text-xs leading-relaxed text-foreground/85">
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
              className="inline-block h-3.5 w-0.5 translate-y-0.5 rounded-full"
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
        <p className="text-muted-foreground">
          Everyone edits the same paragraph simultaneously without overwriting
          each other.
        </p>
      </div>
    </div>
  );
}

function OfflineSyncPreview() {
  return (
    <div
      aria-hidden="true"
      className="mt-6 rounded-xl border border-border bg-background p-4"
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-2 text-muted-foreground">
            <WifiSlash className="size-3.5 text-warning" />
            Offline, 3 changes pending
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">
            local
          </span>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-2 text-foreground">
            <span className="size-1.5 rounded-full bg-success" />
            Connected · all changes merged
          </span>
          <Check className="size-3.5 text-success" />
        </div>
      </div>
    </div>
  );
}

function CommentsPreview() {
  const c = presencePalette[4];

  return (
    <div
      aria-hidden="true"
      className="mt-6 rounded-xl border border-border bg-background p-3.5"
    >
      <p className="border-l-2 border-primary/50 pl-2 text-[11px] text-muted-foreground">
        &ldquo;Move invite link to top bar&rdquo;
      </p>
      <div className="mt-2.5 flex items-center gap-2">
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
      className="mt-6 space-y-1.5 rounded-xl border border-border bg-background p-3"
    >
      <div className="flex h-7 items-center gap-2 rounded-lg border border-border bg-muted/40 px-2 text-[11px] text-muted-foreground">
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
      className="mt-6 space-y-2 rounded-xl border border-border bg-background p-3"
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
      <div className="flex h-7 items-center justify-between rounded-lg border border-border bg-muted/30 px-2.5 text-[10px] text-muted-foreground">
        <span className="truncate font-mono">syncora.app/join/a8f2</span>
        <Copy className="size-3 shrink-0" />
      </div>
    </div>
  );
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 border-t border-border/70">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-xl">
          <p className="text-xs font-medium text-primary">Features</p>
          <h2 className="mt-2.5 text-balance text-2xl font-medium tracking-tight sm:text-3xl">
            Everything a page needs to stay in sync
          </h2>
          <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            Structure, content and presence in one calm workspace. No plugins to
            install and no setup for your team.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
          <article className="flex flex-col justify-between rounded-2xl border border-border bg-muted/30 p-5 transition-colors hover:border-foreground/15 sm:p-6 lg:col-span-3">
            <div>
              <h3 className="text-base font-medium text-foreground">
                Live editing and presence
              </h3>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                Edit together in real time with named cursors, avatars in the
                header and presence dots in the sidebar.
              </p>
            </div>
            <LiveEditingPreview />
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-border bg-muted/30 p-5 transition-colors hover:border-foreground/15 sm:p-6 lg:col-span-3">
            <div>
              <h3 className="text-base font-medium text-foreground">
                Works offline, merges cleanly
              </h3>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                Keep writing when your connection drops. Edits persist locally
                and merge automatically when you reconnect.
              </p>
            </div>
            <OfflineSyncPreview />
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-border bg-muted/30 p-5 transition-colors hover:border-foreground/15 sm:p-6 lg:col-span-2">
            <div>
              <h3 className="text-base font-medium text-foreground">
                Inline comments
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Start a thread on any selection, reply and resolve without
                leaving the document.
              </p>
            </div>
            <CommentsPreview />
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-border bg-muted/30 p-5 transition-colors hover:border-foreground/15 sm:p-6 lg:col-span-2">
            <div>
              <h3 className="text-base font-medium text-foreground">
                Nested page tree
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Organise pages in a tree that grows with your work, with quick
                find to jump anywhere.
              </p>
            </div>
            <PageTreePreview />
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-border bg-muted/30 p-5 transition-colors hover:border-foreground/15 sm:p-6 md:col-span-2 lg:col-span-2">
            <div>
              <h3 className="text-base font-medium text-foreground">
                Roles and invite links
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Invite teammates with a link and manage editors or viewers as
                the workspace owner.
              </p>
            </div>
            <RolesPreview />
          </article>
        </div>
      </div>
    </section>
  );
}
