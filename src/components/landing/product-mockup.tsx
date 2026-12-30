"use client";

import { useState } from "react";
import {
  ChatCircle,
  Check,
  Copy,
  Export,
  Globe,
  MagnifyingGlass,
  PhoneCall,
  Plus,
  WifiSlash,
} from "@phosphor-icons/react/dist/ssr";
import { LoomMark } from "@/components/brand/loom-logo";
import { cn } from "@/lib/utils";
import { presencePalette, presenceTextColor } from "@/domain/colors";

const people = [
  { name: "Amara", initials: "AO", color: presencePalette[0] },
  { name: "Chidi", initials: "CE", color: presencePalette[2] },
  { name: "Tobi", initials: "TA", color: presencePalette[4] },
] as const;

type PageKey = "launch" | "protocol" | "handbook";

interface MockPage {
  id: PageKey;
  section: string;
  title: string;
  icon: string;
  updatedBy: string;
  updatedAt: string;
  heading: string;
  intro: string;
  highlighted: string;
  cursorOwner: (typeof people)[number];
  secondCursorOwner: (typeof people)[number];
  checklist: { id: string; label: string; initialDone: boolean }[];
  comment: {
    quote: string;
    author: (typeof people)[number];
    text: string;
  };
  aiSummary: {
    text: string;
    bullets: string[];
  };
}

const mockPages: Record<PageKey, MockPage> = {
  launch: {
    id: "launch",
    section: "Product",
    title: "Launch notes",
    icon: "📝",
    updatedBy: "Amara",
    updatedAt: "2m ago",
    heading: "What we're shipping",
    intro:
      "The collaborative editor is ready for the whole team. Open any page and edit together with changes landing as you type",
    highlighted: "the page is the focus",
    cursorOwner: people[1],
    secondCursorOwner: people[0],
    checklist: [
      { id: "l1", label: "Draft the launch post", initialDone: true },
      { id: "l2", label: "Review the onboarding flow", initialDone: false },
      {
        id: "l3",
        label: "Share invite link with the team",
        initialDone: false,
      },
    ],
    comment: {
      quote: "the page is the focus",
      author: people[2],
      text: "Matches the new sidebar density nicely. Ready to ship.",
    },
    aiSummary: {
      text: "Launch notes outline a ready-to-ship collaborative editor with real-time presence.",
      bullets: [
        "1 of 3 checklist items completed",
        "Next: review onboarding & share invite link",
      ],
    },
  },
  protocol: {
    id: "protocol",
    section: "Engineering",
    title: "Sync protocol",
    icon: "📄",
    updatedBy: "Chidi",
    updatedAt: "14m ago",
    heading: "Offline-first persistence",
    intro:
      "Every edit writes to local storage first and merges deterministically over WebSockets when a connection returns",
    highlighted: "zero lost keystrokes",
    cursorOwner: people[0],
    secondCursorOwner: people[2],
    checklist: [
      { id: "p1", label: "Debounce database snapshots", initialDone: true },
      {
        id: "p2",
        label: "Flush pending stores on shutdown",
        initialDone: true,
      },
      { id: "p3", label: "Verify reconnect after sleep", initialDone: false },
    ],
    comment: {
      quote: "zero lost keystrokes",
      author: people[1],
      text: "Tested across two browser tabs going offline and back.",
    },
    aiSummary: {
      text: "Documents write locally first via IndexedDB and sync over WebSockets on reconnect.",
      bullets: [
        "Snapshots debounced & flushed on shutdown",
        "Remaining: verify reconnect after sleep",
      ],
    },
  },
  handbook: {
    id: "handbook",
    section: "Product",
    title: "Team handbook",
    icon: "🗺️",
    updatedBy: "Tobi",
    updatedAt: "1h ago",
    heading: "How we write together",
    intro:
      "Keep notes short, link related docs in the page tree, and leave feedback directly on the line it refers to",
    highlighted: "decisions live in docs",
    cursorOwner: people[2],
    secondCursorOwner: people[1],
    checklist: [
      { id: "h1", label: "Add new hires via invite link", initialDone: true },
      { id: "h2", label: "Keep meeting notes in Product", initialDone: false },
    ],
    comment: {
      quote: "decisions live in docs",
      author: people[0],
      text: "Worth pinning this near the top of the workspace tree.",
    },
    aiSummary: {
      text: "Short team guidelines for organizing notes, linking docs, and reviewing inline.",
      bullets: [
        "Keep meeting notes inside Product",
        "Invite new hires with the workspace link",
      ],
    },
  },
};

const sidebarGroups: {
  label: string;
  icon: string;
  items: { key?: PageKey; label: string; icon: string; presence?: string }[];
}[] = [
  {
    label: "Product",
    icon: "📂",
    items: [
      {
        key: "launch",
        label: "Launch notes",
        icon: "📝",
        presence: people[1].color,
      },
      {
        key: "handbook",
        label: "Team handbook",
        icon: "🗺️",
        presence: people[0].color,
      },
      { label: "Meeting notes", icon: "📌" },
    ],
  },
  {
    label: "Engineering",
    icon: "⚙️",
    items: [
      {
        key: "protocol",
        label: "Sync protocol",
        icon: "📄",
        presence: people[2].color,
      },
      { label: "Offline guide", icon: "📄" },
    ],
  },
];

function Cursor({ name, color }: { name: string; color: string }) {
  return (
    <span className="relative ml-0.5 inline-block align-baseline">
      <span
        className="landing-cursor-caret inline-block h-[1.05em] w-0.5 translate-y-[0.15em] rounded-full"
        style={{ backgroundColor: color }}
      />
      <span
        className="absolute -top-5 left-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none"
        style={{ backgroundColor: color, color: presenceTextColor(color) }}
      >
        {name}
      </span>
    </span>
  );
}

export function ProductMockup() {
  const [activePage, setActivePage] = useState<PageKey>("launch");
  const [offline, setOffline] = useState(false);
  const [rightTab, setRightTab] = useState<"ai" | "comments">("ai");
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const page of Object.values(mockPages)) {
      for (const item of page.checklist) {
        initial[item.id] = item.initialDone;
      }
    }
    return initial;
  });

  const page = mockPages[activePage];

  function toggleItem(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="mx-auto w-full max-w-5xl rounded-[1.5rem] border border-border/80 bg-muted/40 p-1.5 text-left sm:p-2">
      <div className="overflow-hidden rounded-[calc(1.5rem-0.5rem)] border border-border bg-card">
        <div className="flex min-h-[400px] sm:min-h-[460px]">
          <aside className="hidden w-56 shrink-0 flex-col border-r border-border/80 bg-sidebar p-3 md:flex">
            <div className="flex items-center gap-2 rounded-lg px-2 py-1.5">
              <span className="flex size-5 items-center justify-center rounded-md bg-primary text-[10px] font-medium text-primary-foreground">
                L
              </span>
              <span className="text-xs font-medium text-foreground">
                Acme Product
              </span>
            </div>

            <div className="mt-2 flex h-7 items-center gap-2 rounded-lg border border-border bg-background px-2 text-[11px] text-muted-foreground">
              <MagnifyingGlass className="size-3" />
              <span>Quick find</span>
              <kbd className="ml-auto rounded border border-border px-1 font-mono text-[9px]">
                ⌘K
              </kbd>
            </div>

            <ul className="mt-3 flex-1 space-y-2.5">
              {sidebarGroups.map((group) => (
                <li key={group.label}>
                  <div className="flex h-6 items-center gap-2 px-2 text-[11px] text-muted-foreground">
                    <span aria-hidden="true" className="text-[11px]">
                      {group.icon}
                    </span>
                    <span className="truncate">{group.label}</span>
                  </div>
                  <ul className="mt-0.5 space-y-0.5">
                    {group.items.map((item) => {
                      const isActive = item.key === activePage;
                      const isInteractive = Boolean(item.key);

                      return (
                        <li key={item.label}>
                          {isInteractive ? (
                            <button
                              type="button"
                              onClick={() => setActivePage(item.key!)}
                              aria-pressed={isActive}
                              className={cn(
                                "flex h-7 w-full items-center gap-2 rounded-lg pl-5 pr-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                                isActive
                                  ? "bg-muted font-medium text-foreground"
                                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                              )}
                            >
                              <span aria-hidden="true" className="text-[11px]">
                                {item.icon}
                              </span>
                              <span className="truncate">{item.label}</span>
                              {item.presence && !offline && (
                                <span
                                  className="ml-auto size-1.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: item.presence }}
                                />
                              )}
                            </button>
                          ) : (
                            <div className="flex h-7 items-center gap-2 rounded-lg pl-5 pr-2 text-xs text-muted-foreground/70">
                              <span aria-hidden="true" className="text-[11px]">
                                {item.icon}
                              </span>
                              <span className="truncate">{item.label}</span>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>

            <div className="flex h-7 items-center gap-2 rounded-lg px-2 text-xs text-muted-foreground">
              <Plus className="size-3" />
              <span>New page</span>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-11 items-center justify-between gap-3 border-b border-border/80 px-4">
              <div className="flex min-w-0 items-center gap-2">
                <p className="truncate text-xs text-muted-foreground">
                  {page.section} <span className="px-1 text-border">/</span>{" "}
                  <span className="text-foreground">{page.title}</span>
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <div className="hidden -space-x-1.5 sm:flex">
                  {people.map((person) => (
                    <span
                      key={person.name}
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full text-[10px] font-medium ring-2 ring-card transition-opacity",
                        offline && "opacity-40"
                      )}
                      style={{
                        backgroundColor: person.color,
                        color: presenceTextColor(person.color),
                      }}
                    >
                      {person.initials}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setOffline((prev) => !prev)}
                  aria-label={
                    offline
                      ? "Switch preview to connected"
                      : "Switch preview to offline"
                  }
                  title="Toggle offline preview"
                  className="inline-flex h-6 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 text-[11px] text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      offline ? "bg-warning" : "bg-success"
                    )}
                  />
                  {offline ? "Offline, 2 pending" : "Connected"}
                </button>
                <span className="hidden h-6 items-center gap-1 rounded-full border border-border bg-background px-2 text-[11px] font-medium text-foreground xl:inline-flex">
                  <PhoneCall className="size-3 text-success" />
                  Join (2)
                </span>
                <span className="hidden h-6 items-center gap-1 rounded-full border border-border bg-background px-2 text-[11px] text-muted-foreground md:inline-flex">
                  <Globe className="size-3" />
                  Share
                </span>
                <span className="hidden h-6 items-center gap-1 rounded-full border border-border bg-background px-2 text-[11px] text-muted-foreground xl:inline-flex">
                  <Export className="size-3" />
                  Export
                </span>
                <button
                  type="button"
                  onClick={() => setRightTab("comments")}
                  className="hidden h-6 items-center gap-1 rounded-full border border-border bg-background px-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
                >
                  <ChatCircle className="size-3" />1
                </button>
              </div>
            </div>

            {offline && (
              <div className="flex items-center gap-2 border-b border-border/70 bg-warning/10 px-4 py-1.5 text-[11px] text-foreground/85">
                <WifiSlash className="size-3.5 shrink-0 text-warning" />
                <span>
                  You&apos;re offline. Changes are saved locally and sync when
                  you&apos;re back.
                </span>
              </div>
            )}

            <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_228px]">
              <div key={page.id} className="p-5 sm:p-8">
                <div className="mx-auto w-full max-w-lg">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{page.icon}</span>
                    <span className="text-xl font-medium tracking-tight text-foreground sm:text-2xl">
                      {page.title}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Updated by {page.updatedBy} · {page.updatedAt}
                  </p>

                  <div className="mt-6 space-y-4 text-[13px] leading-relaxed sm:text-sm">
                    <p className="font-medium text-foreground">
                      {page.heading}
                    </p>

                    <p className="text-foreground/80">
                      {page.intro}
                      {!offline && (
                        <Cursor
                          name={page.cursorOwner.name}
                          color={page.cursorOwner.color}
                        />
                      )}
                    </p>

                    <ul className="space-y-1.5">
                      {page.checklist.map((item) => {
                        const isDone = Boolean(checked[item.id]);
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => toggleItem(item.id)}
                              className="flex w-full items-center gap-2.5 rounded-lg py-0.5 text-left transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                            >
                              <span
                                className={cn(
                                  "flex size-4 shrink-0 items-center justify-center rounded-md border transition-colors",
                                  isDone
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background"
                                )}
                              >
                                {isDone && <Check className="size-2.5" />}
                              </span>
                              <span
                                className={cn(
                                  "transition-colors",
                                  isDone
                                    ? "text-muted-foreground line-through"
                                    : "text-foreground/85"
                                )}
                              >
                                {item.label}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    <p className="text-foreground/80">
                      Simple rule:{" "}
                      <span
                        className="rounded px-1 py-0.5"
                        style={{
                          backgroundColor: `${page.secondCursorOwner.color}24`,
                        }}
                      >
                        {page.highlighted}
                      </span>
                      {!offline && (
                        <Cursor
                          name={page.secondCursorOwner.name}
                          color={page.secondCursorOwner.color}
                        />
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="hidden border-l border-border/80 bg-muted/20 p-3.5 lg:flex lg:flex-col lg:gap-3">
                <div
                  role="tablist"
                  aria-label="Page sidebar"
                  className="flex items-center gap-1 rounded-lg border border-border/80 bg-background/70 p-0.5 text-[11px]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === "ai"}
                    onClick={() => setRightTab("ai")}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1 rounded-md py-1 font-medium transition-colors",
                      rightTab === "ai"
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <LoomMark className="h-2.5 text-primary" />
                    Koda
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === "comments"}
                    onClick={() => setRightTab("comments")}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1 rounded-md py-1 font-medium transition-colors",
                      rightTab === "comments"
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <ChatCircle className="size-3" />
                    Comments
                  </button>
                </div>

                {rightTab === "ai" ? (
                  <div className="flex flex-1 flex-col gap-2.5">
                    <div className="ml-auto rounded-2xl rounded-br-md border border-border/60 bg-muted/75 px-2.5 py-1.5 text-[11px] text-foreground">
                      Summarize this page
                    </div>
                    <div className="space-y-2 rounded-xl border border-border/80 bg-background p-3 text-[11px] leading-relaxed text-foreground/85">
                      <p>{page.aiSummary.text}</p>
                      <ul className="space-y-1 text-muted-foreground">
                        {page.aiSummary.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-1.5">
                            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex items-center gap-1 pt-1">
                        <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-medium text-foreground">
                          Insert
                        </span>
                        <span className="rounded-full px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          Append
                        </span>
                        <span className="ml-auto inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
                          <Copy className="size-2.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border/80 bg-background p-3">
                    <p className="border-l-2 border-primary/50 pl-2 text-[11px] text-muted-foreground">
                      &ldquo;{page.comment.quote}&rdquo;
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <span
                        className="flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-medium"
                        style={{
                          backgroundColor: page.comment.author.color,
                          color: presenceTextColor(page.comment.author.color),
                        }}
                      >
                        {page.comment.author.initials}
                      </span>
                      <span className="text-[11px] font-medium text-foreground">
                        {page.comment.author.name}
                      </span>
                      <span className="ml-auto text-[10px] text-muted-foreground">
                        now
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                      {page.comment.text}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-1 pt-2.5 text-[11px] text-muted-foreground">
        <span>
          Try switching pages, toggling Koda / Comments, checking tasks, or
          going offline.
        </span>
        <span className="hidden font-mono text-[10px] sm:inline">
          interactive preview
        </span>
      </div>
    </div>
  );
}
