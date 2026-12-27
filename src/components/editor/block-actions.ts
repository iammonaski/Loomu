export type TurnIntoBlockType =
  | "paragraph"
  | "heading"
  | "bulletListItem"
  | "numberedListItem"
  | "checkListItem"
  | "toggleListItem"
  | "quote"
  | "codeBlock";

export interface TurnIntoOption {
  id: string;
  label: string;
  type: TurnIntoBlockType;
  props?: { level?: 1 | 2 | 3 };
}

export const TURN_INTO_OPTIONS: readonly TurnIntoOption[] = [
  { id: "paragraph", label: "Text", type: "paragraph" },
  { id: "heading-1", label: "Heading 1", type: "heading", props: { level: 1 } },
  { id: "heading-2", label: "Heading 2", type: "heading", props: { level: 2 } },
  { id: "heading-3", label: "Heading 3", type: "heading", props: { level: 3 } },
  { id: "bulletListItem", label: "Bullet list", type: "bulletListItem" },
  { id: "numberedListItem", label: "Numbered list", type: "numberedListItem" },
  { id: "checkListItem", label: "To-do list", type: "checkListItem" },
  { id: "toggleListItem", label: "Toggle list", type: "toggleListItem" },
  { id: "quote", label: "Quote", type: "quote" },
  { id: "codeBlock", label: "Code block", type: "codeBlock" },
];

const TEXT_COMPATIBLE_TYPES = new Set<string>([
  "paragraph",
  "heading",
  "bulletListItem",
  "numberedListItem",
  "checkListItem",
  "toggleListItem",
  "quote",
  "codeBlock",
]);

/** Whether a block can safely convert to another inline-text block type. */
export function canTurnIntoBlock(blockType: string): boolean {
  return TEXT_COMPATIBLE_TYPES.has(blockType);
}

/** Whether a Turn Into option matches the block's current type and level. */
export function isCurrentTurnIntoOption(
  option: TurnIntoOption,
  blockType: string,
  level?: unknown
): boolean {
  if (option.type !== blockType) return false;
  if (option.type === "heading") {
    return (
      (option.props?.level ?? 1) === (typeof level === "number" ? level : 1)
    );
  }
  return true;
}

interface InlineNodeLike {
  type?: string;
  text?: string;
  content?: unknown;
}

interface BlockLike {
  id?: string;
  type: string;
  props?: Record<string, unknown>;
  content?: unknown;
  children?: BlockLike[];
}

/**
 * Create a deep copy of a block (and its nested children) without IDs so
 * BlockNote assigns fresh unique IDs on insertion.
 */
export function stripIdsForDuplicate(block: BlockLike): {
  type: string;
  props?: Record<string, unknown>;
  content?: unknown;
  children?: unknown[];
} {
  const copy: {
    type: string;
    props?: Record<string, unknown>;
    content?: unknown;
    children?: unknown[];
  } = {
    type: block.type,
  };

  if (block.props && typeof block.props === "object") {
    copy.props = structuredClone(block.props);
  }

  if (block.content !== undefined) {
    copy.content = structuredClone(block.content);
  }

  if (Array.isArray(block.children) && block.children.length > 0) {
    copy.children = block.children.map((child) => stripIdsForDuplicate(child));
  }

  return copy;
}

function readInlineText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((node) => {
      if (!node || typeof node !== "object") return "";
      const inline = node as InlineNodeLike;
      if (typeof inline.text === "string") return inline.text;
      if (inline.content !== undefined) return readInlineText(inline.content);
      return "";
    })
    .join("");
}

/** Extract readable plain text from a block and its children for Copy block. */
export function extractBlockPlainText(block: BlockLike): string {
  const parts: string[] = [];

  if (block.type === "divider") {
    parts.push("---");
  } else if (
    block.content &&
    typeof block.content === "object" &&
    !Array.isArray(block.content) &&
    "rows" in block.content &&
    Array.isArray((block.content as { rows: unknown[] }).rows)
  ) {
    const rows = (block.content as { rows: Array<{ cells?: unknown[] }> }).rows;
    for (const row of rows) {
      if (!Array.isArray(row.cells)) continue;
      const cellTexts = row.cells.map((cell) => {
        if (cell && typeof cell === "object" && "content" in cell) {
          return readInlineText((cell as { content: unknown }).content);
        }
        return readInlineText(cell);
      });
      parts.push(cellTexts.join("\t"));
    }
  } else {
    const text = readInlineText(block.content);
    if (text) parts.push(text);
  }

  if (Array.isArray(block.children)) {
    for (const child of block.children) {
      const childText = extractBlockPlainText(child);
      if (childText) parts.push(childText);
    }
  }

  return parts.join("\n");
}
