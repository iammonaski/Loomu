"use client";

import { useEffect, useState } from "react";
import {
  ArrowUp,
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
  const [feedback, setFeedback] = useState<"applied" | "copied" | null>(null);
  const active =
    showcaseActions.find((item) => item.key === activeKey) ??
    showcaseActions[0]!;

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 1600);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleSelectAction = (key: ActionKey) => {
    setActiveKey(key);
    setFeedback(null);
  };

  const handleCopy = () => {
    const text = active.lines
      .map((line) =>
        line.type === "bullet"
          ? `• ${line.content}`
          : line.type === "check"
            ? `- [ ] ${line.content}`
            : line.content
      )
      .join("\n");
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setFeedback("copied");
  };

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
                    onClick={() => handleSelectAction(item.key)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      isActive
                        ? "border-border bg-card"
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

          {/* Right column: single elevated Koda panel preview */}
          <Reveal delay={80} className="lg:pt-2">
            <div className="overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-[0_24px_60px_-32px_color-mix(in_oklch,var(--foreground)_28%,transparent)]">
              {/* Panel header */}
              <div className="flex h-12 items-center justify-between border-b border-border/70 bg-foreground/[0.02] px-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-6.5 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                    <LoomMark className="h-3.5" />
                  </span>
                  <span className="text-[13px] font-medium text-foreground">
                    Koda
                  </span>
                  <span aria-hidden="true" className="text-border">
                    /
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground">
                    <FileText className="size-3.5 shrink-0 opacity-75" />
                    <span className="truncate">Launch notes</span>
                  </span>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/70 bg-background/50 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-success" />
                  <span>live</span>
                </span>
              </div>

              {/* Conversation preview — fixed min-height avoids jumping across tabs */}
              <div className="flex min-h-[17rem] flex-col justify-between gap-5 p-4 sm:min-h-[18.5rem] sm:p-6">
                <div key={active.key} className="landing-enter space-y-5">
                  {/* User prompt */}
                  <div className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-md border border-border/60 bg-foreground/[0.06] px-3.5 py-2.5 text-[13px] leading-relaxed text-foreground">
                      {active.prompt}
                    </div>
                  </div>

                  {/* Assistant output (unboxed for clean reading measure) */}
                  <div className="max-w-[96%] space-y-3 text-[13.5px] leading-[1.6] text-foreground/90">
                    {active.lines.map((line, idx) => {
                      if (line.type === "heading") {
                        return (
                          <p
                            key={idx}
                            className="text-[13.5px] font-medium tracking-[-0.01em] text-foreground"
                          >
                            {line.content}
                          </p>
                        );
                      }
                      if (line.type === "bullet") {
                        return (
                          <div key={idx} className="flex items-start gap-2.5">
                            <span className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-primary/80" />
                            <span className="text-foreground/85">
                              {line.content}
                            </span>
                          </div>
                        );
                      }
                      if (line.type === "check") {
                        return (
                          <div key={idx} className="flex items-start gap-2.5">
                            <span className="mt-[0.22rem] flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-border bg-foreground/[0.03] text-muted-foreground">
                              <Check className="size-2.5 opacity-0" />
                            </span>
                            <span className="text-foreground/85">
                              {line.content}
                            </span>
                          </div>
                        );
                      }
                      return (
                        <p key={idx} className="text-foreground/90">
                          {line.content}
                        </p>
                      );
                    })}
                  </div>
                </div>

                {/* Interactive action row */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setFeedback("applied")}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      feedback === "applied"
                        ? "bg-success/15 text-success"
                        : "bg-foreground text-background hover:bg-foreground/90"
                    )}
                  >
                    {feedback === "applied" ? (
                      <>
                        <Check className="size-3.5" />
                        <span>Inserted via Yjs</span>
                      </>
                    ) : (
                      active.applyLabel
                    )}
                  </button>

                  {active.applyLabel !== "Append" && (
                    <button
                      type="button"
                      onClick={() => setFeedback("applied")}
                      className="inline-flex h-8 items-center rounded-full px-3 text-xs font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-foreground/[0.06] hover:text-foreground active:scale-[0.97] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      Append
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-foreground/[0.06] hover:text-foreground active:scale-[0.97] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {feedback === "copied" ? (
                      <>
                        <Check className="size-3.5 text-success" />
                        <span className="text-foreground">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Quiet composer bar */}
              <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-foreground/[0.03] px-4 py-2.5">
                  <span className="truncate text-xs text-muted-foreground/80">
                    Ask Koda to revise, shorten, or translate…
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex size-6.5 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-muted-foreground"
                  >
                    <ArrowUp className="size-3.5" />
                  </span>
                </div>
              </div>

              {/* Single-line balanced trust footer */}
              <div className="flex flex-col gap-2 border-t border-border/70 bg-foreground/[0.02] px-4 py-3 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center gap-1.5">
                  <Lock className="size-3.5 shrink-0 text-foreground/65" />
                  <span className="whitespace-nowrap">
                    Read-only for viewers &amp; locked pages
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 shrink-0 text-success" />
                  <span className="whitespace-nowrap">
                    Zero chat history stored
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
