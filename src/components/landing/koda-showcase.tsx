"use client";

import { useState } from "react";
import {
  Check,
  CheckSquare,
  Copy,
  FileText,
  Lock,
  NotePencil,
  ShieldCheck,
  TextAa,
} from "@phosphor-icons/react/dist/ssr";
import { LoomMark } from "@/components/brand/loom-logo";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

type ActionKey = "summarize" | "action_items" | "draft" | "improve";

interface ShowcaseAction {
  key: ActionKey;
  label: string;
  description: string;
  icon: typeof FileText;
  prompt: string;
  applyLabel: string;
  lines: { type: "heading" | "text" | "bullet" | "check"; content: string }[];
}

const showcaseActions: ShowcaseAction[] = [
  {
    key: "summarize",
    label: "Summarize page",
    description: "Short overview and key takeaways",
    icon: FileText,
    prompt: "Summarize this page with a short overview and key bullets.",
    applyLabel: "Insert",
    lines: [
      {
        type: "text",
        content:
          "The collaborative editor is ready for rollout. Teams can edit live with named cursors, keep writing offline, and jump straight into a workspace voice call.",
      },
      {
        type: "bullet",
        content: "Offline edits queue in IndexedDB and merge cleanly via Yjs",
      },
      {
        type: "bullet",
        content: "Public pages publish read-only at a shareable URL",
      },
      {
        type: "bullet",
        content: "Editors use Koda to draft; viewers get one-click summaries",
      },
    ],
  },
  {
    key: "action_items",
    label: "Extract action items",
    description: "Turn notes into a task checklist",
    icon: CheckSquare,
    prompt: "Extract concrete next steps as a Markdown checkbox list.",
    applyLabel: "Append",
    lines: [
      { type: "heading", content: "Next steps" },
      { type: "check", content: "Finalize onboarding checklist with Amara" },
      {
        type: "check",
        content: "Test reconnect merge after closing laptop offline",
      },
      {
        type: "check",
        content: "Share read-only launch notes link with stakeholders",
      },
    ],
  },
  {
    key: "draft",
    label: "Draft a section",
    description: "Structured writing that fits the page",
    icon: NotePencil,
    prompt: "Draft a short rollout checklist section for this page.",
    applyLabel: "Insert",
    lines: [
      { type: "heading", content: "Rollout plan" },
      {
        type: "text",
        content:
          "Enable the workspace for product and engineering first, verify voice call audio devices, and rotate invite links after onboarding contractors.",
      },
      {
        type: "bullet",
        content: "Day 1 — Internal dogfooding with live comment reviews",
      },
      {
        type: "bullet",
        content: "Day 3 — Publish changelog page to /share/[token]",
      },
    ],
  },
  {
    key: "improve",
    label: "Improve selection",
    description: "Tighten and polish highlighted text",
    icon: TextAa,
    prompt: "Rewrite the selected paragraph to be clearer and more concise.",
    applyLabel: "Replace selection",
    lines: [
      {
        type: "text",
        content:
          "Every edit syncs live across your team and saves locally when offline. Once you reconnect, changes merge automatically with zero lost keystrokes.",
      },
    ],
  },
];

export function KodaShowcase() {
  const [activeKey, setActiveKey] = useState<ActionKey>("summarize");
  const active =
    showcaseActions.find((item) => item.key === activeKey) ??
    showcaseActions[0]!;

  return (
    <section id="koda-ai" className="scroll-mt-20 border-t border-border/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
          {/* Left column: copy + interactive action picker */}
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
              <LoomMark className="h-3.5 text-primary" />
              <span>Meet Koda AI</span>
            </div>

            <h2 className="mt-5 text-balance text-2xl font-medium tracking-[-0.025em] text-foreground sm:text-4xl">
              An AI writing partner that respects how your team collaborates
            </h2>

            <p className="mt-4 max-w-lg text-pretty text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              Draft sections, extract action items, tighten selections, or
              summarize long docs right beside the editor. Accepted output
              inserts straight through Yjs — so edits sync live and stay
              undoable.
            </p>

            <div
              role="tablist"
              aria-label="Koda AI actions"
              className="mt-8 space-y-1.5"
            >
              {showcaseActions.map((item) => {
                const Icon = item.icon;
                const isActive = item.key === activeKey;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveKey(item.key)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      isActive
                        ? "border-border bg-card shadow-xs"
                        : "border-transparent bg-transparent hover:bg-muted/50"
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "bg-muted/70 text-muted-foreground"
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-medium text-foreground">
                        {item.label}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* Right column: realistic Koda sidebar preview */}
          <Reveal delay={80} className="lg:pt-4">
            <div className="rounded-[1.5rem] border border-border/80 bg-muted/40 p-1.5 sm:p-2">
              <div className="overflow-hidden rounded-[calc(1.5rem-0.5rem)] border border-border bg-card">
                {/* Panel header */}
                <div className="flex h-12 items-center justify-between border-b border-border/80 px-4">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <LoomMark className="h-3.5" />
                    </span>
                    <span className="text-[13px] font-medium text-foreground">
                      Koda
                    </span>
                    <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] text-muted-foreground">
                      Launch notes
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    streaming · live
                  </span>
                </div>

                {/* Conversation preview */}
                <div className="space-y-4 p-5 sm:p-6">
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md border border-border/60 bg-muted/75 px-3.5 py-2.5 text-[13px] leading-relaxed text-foreground">
                      {active.prompt}
                    </div>
                  </div>

                  <div
                    key={active.key}
                    className="space-y-2.5 text-[13px] leading-relaxed text-foreground/90"
                  >
                    {active.lines.map((line, idx) => {
                      if (line.type === "heading") {
                        return (
                          <p
                            key={idx}
                            className="text-sm font-medium text-foreground"
                          >
                            {line.content}
                          </p>
                        );
                      }
                      if (line.type === "bullet") {
                        return (
                          <div key={idx} className="flex items-start gap-2.5">
                            <span className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                            <span>{line.content}</span>
                          </div>
                        );
                      }
                      if (line.type === "check") {
                        return (
                          <div key={idx} className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
                              <Check className="size-2.5 opacity-0" />
                            </span>
                            <span>{line.content}</span>
                          </div>
                        );
                      }
                      return <p key={idx}>{line.content}</p>;
                    })}

                    <div className="flex flex-wrap items-center gap-1.5 pt-2">
                      <span className="inline-flex h-7 items-center rounded-full border border-border bg-background px-3 text-[11px] font-medium text-foreground">
                        {active.applyLabel}
                      </span>
                      <span className="inline-flex h-7 items-center rounded-full px-2.5 text-[11px] font-medium text-muted-foreground">
                        Append
                      </span>
                      <span className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] text-muted-foreground">
                        <Copy className="size-3" />
                        Copy
                      </span>
                    </div>
                  </div>
                </div>

                {/* Role & privacy footer inside card */}
                <div className="grid grid-cols-1 gap-3 border-t border-border/80 bg-muted/30 px-5 py-3.5 text-[11px] text-muted-foreground sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <Lock className="size-3.5 shrink-0 text-foreground/70" />
                    <span>
                      Viewers &amp; locked pages get read-only summaries
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-3.5 shrink-0 text-success" />
                    <span>No chat history stored in Postgres</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] text-muted-foreground">
              <span>
                Bring any OpenAI-compatible provider (Groq, OpenAI, OpenRouter,
                Ollama).
              </span>
              <span className="font-mono text-[10px]">
                untitled pages auto-titled
              </span>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
