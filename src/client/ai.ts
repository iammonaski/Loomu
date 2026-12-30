import type { BlockNoteEditor } from "@blocknote/core";
import {
  extractLeadingTitle,
  stripOuterCodeFence,
  type AiAction,
  type AiChatMessage,
} from "@/domain/ai";
import {
  MAX_SAVED_AI_MESSAGES,
  savedAiChatSchema,
  type SavedAiMessage,
} from "@/shared/schemas";

const AI_CHAT_STORAGE_PREFIX = "syncora:ai-chat:";

export function aiChatStorageKey(workspaceId: string, pageId: string): string {
  return `${AI_CHAT_STORAGE_PREFIX}${workspaceId}:${pageId}`;
}

export function loadSavedAiChat(
  workspaceId: string,
  pageId: string
): { messages: SavedAiMessage[]; draft: string } {
  if (typeof window === "undefined") {
    return { messages: [], draft: "" };
  }
  try {
    const raw = window.localStorage.getItem(
      aiChatStorageKey(workspaceId, pageId)
    );
    if (!raw) return { messages: [], draft: "" };
    const parsed = savedAiChatSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return { messages: [], draft: "" };
    return {
      messages: parsed.data.messages.filter((m) => m.content.trim().length > 0),
      draft: parsed.data.draft,
    };
  } catch {
    return { messages: [], draft: "" };
  }
}

export function saveAiChat(
  workspaceId: string,
  pageId: string,
  messages: SavedAiMessage[],
  draft: string
): void {
  if (typeof window === "undefined") return;
  const key = aiChatStorageKey(workspaceId, pageId);
  const nonEmpty = messages
    .filter((m) => m.content.trim().length > 0)
    .slice(-MAX_SAVED_AI_MESSAGES);

  try {
    if (nonEmpty.length === 0 && !draft) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(
      key,
      JSON.stringify({ messages: nonEmpty, draft })
    );
  } catch {
    // Ignore quota or private-browsing storage errors.
  }
}

export function clearSavedAiChat(workspaceId: string, pageId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(aiChatStorageKey(workspaceId, pageId));
  } catch {
    // Ignore storage errors.
  }
}

export interface StreamAiParams {
  workspaceId: string;
  pageId: string;
  action: AiAction;
  pageTitle: string;
  pageContext: string;
  selection?: string;
  messages: AiChatMessage[];
  signal: AbortSignal;
  onChunk: (fullText: string) => void;
}

/** Stream plain UTF-8 chunks from `/api/ai` into `onChunk`. */
export async function streamAiResponse(
  params: StreamAiParams
): Promise<string> {
  const response = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      workspaceId: params.workspaceId,
      pageId: params.pageId,
      action: params.action,
      pageTitle: params.pageTitle,
      pageContext: params.pageContext,
      selection: params.selection,
      messages: params.messages,
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    let message = "Couldn't generate a response. Try again.";
    try {
      const data = (await response.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // Keep fallback message when body is not JSON.
    }
    throw new Error(message);
  }

  if (!response.body) {
    throw new Error("Empty response from AI server.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      accumulated += decoder.decode(value, { stream: true });
      params.onChunk(accumulated);
    }
    accumulated += decoder.decode();
    params.onChunk(accumulated);
    return accumulated;
  } finally {
    reader.releaseLock();
  }
}

/** Extract the page body as Markdown using BlockNote's lossy serializer. */
export async function extractPageMarkdown(
  editor: BlockNoteEditor | null
): Promise<string> {
  if (!editor) return "";
  try {
    return await editor.blocksToMarkdownLossy(editor.document);
  } catch (error) {
    console.error("[ai] Failed to serialize page markdown:", error);
    return "";
  }
}

/** Extract the currently selected text/blocks as Markdown, if any. */
export async function extractSelectedMarkdown(
  editor: BlockNoteEditor | null
): Promise<string> {
  if (!editor) return "";
  try {
    const selection = editor.getSelection();
    if (!selection || selection.blocks.length === 0) return "";
    return await editor.blocksToMarkdownLossy(selection.blocks);
  } catch {
    return "";
  }
}

function isSingleEmptyParagraph(editor: BlockNoteEditor): boolean {
  const docs = editor.document;
  if (docs.length !== 1) return false;
  const first = docs[0];
  if (!first || first.type !== "paragraph") return false;
  const content = Array.isArray(first.content) ? first.content : [];
  if (content.length === 0) return true;
  return content.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      "type" in item &&
      item.type === "text" &&
      "text" in item &&
      typeof item.text === "string" &&
      item.text.trim() === ""
  );
}

/**
 * Insert or append AI-generated Markdown into BlockNote so edits flow through
 * Yjs like normal typing (preserving collaboration, offline sync, and undo).
 */
export async function applyAiMarkdown(
  editor: BlockNoteEditor,
  markdown: string,
  mode: "append" | "cursor" | "replace",
  options?: {
    currentTitle?: string;
    onApplyTitle?: (title: string) => void;
  }
): Promise<boolean> {
  const cleaned = stripOuterCodeFence(markdown);
  if (!cleaned) return false;

  const isUntitled =
    !options?.currentTitle?.trim() ||
    options.currentTitle.trim().toLowerCase() === "untitled";

  let markdownToInsert = cleaned;
  let appliedTitle = false;

  if (mode !== "replace" && isUntitled && options?.onApplyTitle) {
    const extracted = extractLeadingTitle(cleaned);
    if (extracted.title) {
      options.onApplyTitle(extracted.title);
      markdownToInsert = extracted.body;
      appliedTitle = true;
    }
  }

  if (!markdownToInsert.trim()) {
    return appliedTitle;
  }

  const blocks = await editor.tryParseMarkdownToBlocks(markdownToInsert);
  if (blocks.length === 0) return appliedTitle;

  if (mode === "replace") {
    const selection = editor.getSelection();
    if (selection && selection.blocks.length > 0) {
      editor.replaceBlocks(selection.blocks, blocks);
      return true;
    }
  }

  if (isSingleEmptyParagraph(editor)) {
    const firstBlock = editor.document[0];
    if (firstBlock) {
      editor.replaceBlocks([firstBlock], blocks);
      return true;
    }
  }

  if (mode === "cursor") {
    try {
      const position = editor.getTextCursorPosition();
      editor.insertBlocks(blocks, position.block, "after");
      return true;
    } catch {
      // Fall back to appending at the end when cursor is not in a block.
    }
  }

  const allBlocks = editor.document;
  const lastBlock = allBlocks[allBlocks.length - 1];
  if (!lastBlock) return false;
  editor.insertBlocks(blocks, lastBlock, "after");
  return true;
}
