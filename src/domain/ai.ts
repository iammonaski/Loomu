export const aiActions = [
  "chat",
  "summarize",
  "draft",
  "continue",
  "action_items",
  "improve",
] as const;

export type AiAction = (typeof aiActions)[number];

export const MAX_AI_CONTEXT_CHARS = 12_000;
export const MAX_AI_SELECTION_CHARS = 4_000;
export const MAX_AI_HISTORY_MESSAGES = 12;

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiPromptInput {
  action: AiAction;
  pageTitle: string;
  pageContext: string;
  selection?: string;
  messages: AiChatMessage[];
}

export interface OpenAiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Truncate text safely on a character limit with a marker when cut. */
export function truncateAiContext(
  text: string,
  maxChars: number = MAX_AI_CONTEXT_CHARS
): string {
  const normalized = text.trim();
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars).trimEnd()}\n\n[Truncated for length]`;
}

/** Remove wrapping markdown code fences when a model wraps its entire reply. */
export function stripOuterCodeFence(text: string): string {
  const trimmed = text.trim();
  const match = /^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i.exec(trimmed);
  return match ? match[1].trim() : trimmed;
}

/**
 * Extract a leading H1 (`# Title`) from AI markdown so an untitled page can
 * adopt it as its real page title instead of duplicating it in the body.
 */
export function extractLeadingTitle(markdown: string): {
  title: string | null;
  body: string;
} {
  const normalized = markdown.replace(/\r\n/g, "\n").trimStart();
  const match = /^#\s+([^\n]+)(?:\n+([\s\S]*))?$/.exec(normalized);
  if (!match) {
    return { title: null, body: markdown };
  }
  const rawTitle = (match[1] ?? "")
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .trim();
  if (!rawTitle) {
    return { title: null, body: markdown };
  }
  const title = rawTitle.slice(0, 200).trim();
  const body = (match[2] ?? "").trimStart();
  return { title, body };
}

/** Return the default user prompt for a one-click AI action. */
export function defaultPromptForAction(action: AiAction): string {
  switch (action) {
    case "summarize":
      return "Summarize this page clearly with a short overview and key bullet points.";
    case "draft":
      return "Draft a well-structured continuation or new section that fits this page.";
    case "continue":
      return "Continue writing naturally from where this page leaves off.";
    case "action_items":
      return "Extract concrete action items and next steps as a Markdown checkbox list.";
    case "improve":
      return "Rewrite the selected text to be clearer, sharper, and more concise.";
    case "chat":
    default:
      return "";
  }
}

/** Build the OpenAI-compatible message array sent to the configured LLM. */
export function buildAiMessages(input: AiPromptInput): OpenAiMessage[] {
  const title = input.pageTitle.trim() || "Untitled";
  const context = truncateAiContext(input.pageContext, MAX_AI_CONTEXT_CHARS);
  const selection = input.selection
    ? truncateAiContext(input.selection, MAX_AI_SELECTION_CHARS)
    : "";

  const systemLines = [
    "You are Syncora AI, a concise writing assistant inside a collaborative block editor.",
    "Write clean Markdown only (headings, paragraphs, bullet lists, numbered lists, task lists with `- [ ]`, quotes, and tables when helpful).",
    "Do not include conversational preamble like 'Sure!' or 'Here is a summary:' — output the requested content directly so it can be inserted straight into the page.",
    "Stay faithful to the provided page context. If the page is empty, draft helpful starter content based on the title and prompt.",
    "",
    `Page title: ${title}`,
  ];

  if (context) {
    systemLines.push("", "Page content:", "---", context, "---");
  }

  if (selection) {
    systemLines.push("", "Selected text:", "---", selection, "---");
  }

  const history = input.messages
    .slice(-MAX_AI_HISTORY_MESSAGES)
    .map((message) => ({
      role: message.role,
      content: message.content.trim(),
    }))
    .filter((message) => message.content.length > 0);

  if (history.length === 0) {
    const fallback = defaultPromptForAction(input.action);
    if (fallback) {
      history.push({ role: "user", content: fallback });
    }
  }

  return [{ role: "system", content: systemLines.join("\n") }, ...history];
}

/** Return true if a role may use the requested AI action. */
export function isSummarizeOnlyAction(action: AiAction): boolean {
  return action === "summarize";
}
