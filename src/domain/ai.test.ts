import { describe, expect, it } from "vitest";
import {
  buildAiMessages,
  defaultPromptForAction,
  isSummarizeOnlyAction,
  MAX_AI_HISTORY_MESSAGES,
  stripOuterCodeFence,
  truncateAiContext,
} from "./ai";

describe("truncateAiContext", () => {
  it("returns short text unchanged", () => {
    expect(truncateAiContext("  Hello world  ", 50)).toBe("Hello world");
  });

  it("truncates long text and appends a marker", () => {
    const result = truncateAiContext("a".repeat(100), 20);
    expect(result).toContain("[Truncated for length]");
    expect(result.startsWith("a".repeat(20))).toBe(true);
  });
});

describe("stripOuterCodeFence", () => {
  it("removes wrapping markdown fences", () => {
    expect(stripOuterCodeFence("```markdown\n# Title\n- item\n```")).toBe(
      "# Title\n- item"
    );
  });

  it("leaves normal markdown untouched", () => {
    expect(stripOuterCodeFence("# Title\n\nBody")).toBe("# Title\n\nBody");
  });
});

describe("buildAiMessages", () => {
  it("includes title, context, selection, and default summarize prompt", () => {
    const messages = buildAiMessages({
      action: "summarize",
      pageTitle: "Launch Plan",
      pageContext: "Ship on Friday.",
      selection: "Friday",
      messages: [],
    });

    expect(messages[0]?.role).toBe("system");
    expect(messages[0]?.content).toContain("Page title: Launch Plan");
    expect(messages[0]?.content).toContain("Ship on Friday.");
    expect(messages[0]?.content).toContain("Selected text:");
    expect(messages[1]).toEqual({
      role: "user",
      content: defaultPromptForAction("summarize"),
    });
  });

  it("keeps only the most recent history messages", () => {
    const history = Array.from(
      { length: MAX_AI_HISTORY_MESSAGES + 4 },
      (_, i) => ({
        role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
        content: `msg-${i}`,
      })
    );

    const messages = buildAiMessages({
      action: "chat",
      pageTitle: "Notes",
      pageContext: "",
      messages: history,
    });

    expect(messages).toHaveLength(1 + MAX_AI_HISTORY_MESSAGES);
    expect(messages[1]?.content).toBe("msg-4");
  });

  it("identifies summarize as the viewer-allowed action", () => {
    expect(isSummarizeOnlyAction("summarize")).toBe(true);
    expect(isSummarizeOnlyAction("draft")).toBe(false);
    expect(isSummarizeOnlyAction("chat")).toBe(false);
  });
});
