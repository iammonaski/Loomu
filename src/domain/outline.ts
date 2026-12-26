import { type ExportBlock, inlineContentToText } from "./export";

export type HeadingLevel = 1 | 2 | 3;
export type OutlineDepth = 0 | 1 | 2;

export interface OutlineBlock extends ExportBlock {
  id?: string;
  children?: OutlineBlock[];
}

export interface OutlineHeading {
  id: string;
  level: HeadingLevel;
  depth: OutlineDepth;
  text: string;
}

function clampHeadingLevel(raw: unknown): HeadingLevel {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return 1;
  const rounded = Math.round(raw);
  if (rounded <= 1) return 1;
  if (rounded >= 3) return 3;
  return 2;
}

function clampDepth(raw: number): OutlineDepth {
  if (raw <= 0) return 0;
  if (raw >= 2) return 2;
  return 1;
}

/**
 * Extract non-empty heading blocks from a BlockNote-shaped document tree in
 * reading order, with depth normalized relative to the shallowest heading.
 */
export function extractOutlineHeadings(
  blocks: readonly OutlineBlock[]
): OutlineHeading[] {
  const rawHeadings: Omit<OutlineHeading, "depth">[] = [];

  function walk(nodes: readonly OutlineBlock[]) {
    for (const block of nodes) {
      if (
        block.type === "heading" &&
        typeof block.id === "string" &&
        block.id.length > 0
      ) {
        const text = inlineContentToText(
          Array.isArray(block.content) ? block.content : undefined
        ).trim();
        if (text.length > 0) {
          rawHeadings.push({
            id: block.id,
            level: clampHeadingLevel(block.props?.level),
            text,
          });
        }
      }
      if (block.children && block.children.length > 0) {
        walk(block.children);
      }
    }
  }

  walk(blocks);
  if (rawHeadings.length === 0) return [];

  let minLevel: HeadingLevel = 3;
  for (const heading of rawHeadings) {
    if (heading.level < minLevel) {
      minLevel = heading.level;
    }
  }

  return rawHeadings.map((heading) => ({
    ...heading,
    depth: clampDepth(heading.level - minLevel),
  }));
}
