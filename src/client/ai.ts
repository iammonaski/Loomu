import type { BlockNoteEditor } from "@blocknote/core";
import {
  stripOuterCodeFence,
  type AiAction,
  type AiChatMessage,
} from "@/domain/ai";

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

/**
 * Insert or append AI-generated Markdown into BlockNote so edits flow through
 * Yjs like normal typing (preserving collaboration, offline sync, and undo).
 */
export async function applyAiMarkdown(
  editor: BlockNoteEditor,
  markdown: string,
  mode: "append" | "cursor" | "replace"
): Promise<boolean> {
  const cleaned = stripOuterCodeFence(markdown);
  if (!cleaned) return false;

  const blocks = await editor.tryParseMarkdownToBlocks(cleaned);
  if (blocks.length === 0) return false;

  if (mode === "replace") {
    const selection = editor.getSelection();
    if (selection && selection.blocks.length > 0) {
      editor.replaceBlocks(selection.blocks, blocks);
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
