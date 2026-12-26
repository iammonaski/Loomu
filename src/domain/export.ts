/**
 * Pure helpers for exporting a page. Block shapes mirror the subset of
 * BlockNote's default blocks the exporters understand, without importing
 * BlockNote so this module stays dependency-free and testable.
 */

export interface ExportText {
  type: "text";
  text: string;
  styles?: Record<string, unknown>;
}

export interface ExportLink {
  type: "link";
  href: string;
  content: ExportText[];
}

export type ExportInline = ExportText | ExportLink | { type: string };

export interface ExportTableCell {
  type: "tableCell";
  content?: ExportInline[];
}

export interface ExportTableContent {
  type: "tableContent";
  headerRows?: number;
  headerCols?: number;
  rows: { cells: (ExportInline[] | ExportTableCell)[] }[];
}

export interface ExportBlock {
  type: string;
  props?: Record<string, unknown>;
  content?: ExportInline[] | ExportTableContent;
  children?: ExportBlock[];
}

/** Plain text of an inline content array (styled text and links). */
export function inlineContentToText(
  content: ExportInline[] | undefined
): string {
  if (!content) return "";
  let text = "";
  for (const item of content) {
    if (
      item.type === "text" &&
      "text" in item &&
      typeof item.text === "string"
    ) {
      text += item.text;
    } else if (
      item.type === "link" &&
      "content" in item &&
      Array.isArray(item.content)
    ) {
      text += inlineContentToText(item.content as ExportInline[]);
    }
  }
  return text;
}

function cellContent(cell: ExportInline[] | ExportTableCell): string {
  if (Array.isArray(cell)) return inlineContentToText(cell);
  if (cell && cell.type === "tableCell") {
    return inlineContentToText(cell.content);
  }
  return "";
}

/** Extract table rows as plain-text cell strings. */
export function tableRows(content: ExportTableContent): string[][] {
  return content.rows.map((row) => row.cells.map(cellContent));
}

function stringProp(
  props: Record<string, unknown> | undefined,
  key: string
): string | null {
  const value = props?.[key];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function mediaPlaceholder(block: ExportBlock, fallback: string): string {
  const caption = stringProp(block.props, "caption");
  const name = stringProp(block.props, "name");
  return `[${fallback}: ${caption ?? name ?? "untitled"}]`;
}

function isListBlock(type: string): boolean {
  return (
    type === "bulletListItem" ||
    type === "numberedListItem" ||
    type === "checkListItem" ||
    type === "toggleListItem"
  );
}

/**
 * Convert blocks to readable plain text. Headings lose their level, lists
 * keep markers (nested lists are indented two spaces per level), numbered
 * lists restart after any non-list block, and code blocks keep line breaks.
 * At the top level, a blank line separates blocks unless both neighbours are
 * list items in the same run.
 */
export function blocksToPlainText(blocks: ExportBlock[]): string {
  const lines: string[] = [];

  const visit = (level: ExportBlock[], depth: number) => {
    let numbered = 0;
    let previousWasList: boolean | null = null;
    const indent = "  ".repeat(depth);
    for (const block of level) {
      const text = Array.isArray(block.content)
        ? inlineContentToText(block.content)
        : "";
      const isList = isListBlock(block.type);

      if (depth === 0 && lines.length > 0) {
        const previousLine = lines[lines.length - 1];
        const previousIsList = previousWasList === true;
        const currentContinuesList = isList && previousIsList;
        if (previousLine !== "" && !currentContinuesList) {
          lines.push("");
        }
      }

      switch (block.type) {
        case "heading":
        case "paragraph": {
          numbered = 0;
          lines.push(text);
          break;
        }
        case "toggleListItem": {
          numbered = 0;
          lines.push(`${indent}- ${text}`);
          break;
        }
        case "bulletListItem": {
          numbered = 0;
          lines.push(`${indent}- ${text}`);
          break;
        }
        case "numberedListItem": {
          numbered += 1;
          lines.push(`${indent}${numbered}. ${text}`);
          break;
        }
        case "checkListItem": {
          numbered = 0;
          const checked = block.props?.checked === true;
          lines.push(`${indent}[${checked ? "x" : " "}] ${text}`);
          break;
        }
        case "quote": {
          numbered = 0;
          lines.push(`> ${text}`);
          break;
        }
        case "codeBlock": {
          numbered = 0;
          lines.push(...text.split("\n").map((line) => `${indent}${line}`));
          break;
        }
        case "divider": {
          numbered = 0;
          lines.push("---");
          break;
        }
        case "table": {
          numbered = 0;
          if (block.content && !Array.isArray(block.content)) {
            for (const row of tableRows(block.content)) {
              lines.push(`${indent}${row.join(" | ")}`);
            }
          }
          break;
        }
        case "image":
        case "video":
        case "audio":
        case "file": {
          numbered = 0;
          const label =
            block.type === "image"
              ? "Image"
              : block.type === "file"
                ? "File"
                : block.type.charAt(0).toUpperCase() + block.type.slice(1);
          lines.push(`${indent}${mediaPlaceholder(block, label)}`);
          break;
        }
        default: {
          numbered = 0;
          if (text) lines.push(text);
          break;
        }
      }

      previousWasList = isList;
      if (block.children && block.children.length > 0) {
        visit(block.children, depth + 1);
      }
    }
  };

  visit(blocks, 0);
  return lines.join("\n");
}

/** Escape characters that are unsafe in HTML text and attributes. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const EXPORT_STYLES = `
  :root { color-scheme: light dark; }
  body {
    margin: 0 auto;
    max-width: 760px;
    padding: 48px 24px;
    font-family: "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
    font-size: 16px;
    line-height: 1.7;
    color: #1a1a1a;
    background: #ffffff;
  }
  h1 { font-size: 32px; line-height: 1.2; margin: 0 0 24px; font-weight: 600; }
  h2 { font-size: 24px; margin: 32px 0 12px; font-weight: 600; }
  h3 { font-size: 20px; margin: 24px 0 8px; font-weight: 600; }
  h4, h5, h6 { font-size: 16px; margin: 20px 0 8px; font-weight: 600; }
  p { margin: 0 0 12px; }
  ul, ol { margin: 0 0 12px; padding-left: 24px; }
  blockquote {
    margin: 0 0 12px;
    padding-left: 16px;
    border-left: 3px solid #d4d4d4;
    color: #525252;
  }
  pre {
    margin: 0 0 12px;
    padding: 12px 16px;
    overflow-x: auto;
    border-radius: 8px;
    background: #f5f5f5;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 14px;
  }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; }
  table { border-collapse: collapse; width: 100%; margin: 0 0 12px; }
  th, td { border: 1px solid #d4d4d4; padding: 6px 10px; text-align: left; }
  th { background: #f5f5f5; }
  hr { border: 0; border-top: 1px solid #d4d4d4; margin: 24px 0; }
  img { max-width: 100%; }
  @media (prefers-color-scheme: dark) {
    body { color: #ececec; background: #1f1f1f; }
    blockquote { border-color: #525252; color: #a3a3a3; }
    pre, th { background: #2b2b2b; }
    th, td { border-color: #525252; }
    hr { border-color: #525252; }
  }
`;

/** Wrap exported body HTML in a complete standalone document. */
export function buildStandaloneHtml(title: string, bodyHtml: string): string {
  const safeTitle = escapeHtml(title);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<style>${EXPORT_STYLES}</style>
</head>
<body>
<h1>${safeTitle}</h1>
${bodyHtml}
</body>
</html>
`;
}

/**
 * Add the page title as an H1 above BlockNote's Markdown output. The title
 * line always wins even if the body starts with another heading.
 */
export function markdownExport(title: string, bodyMarkdown: string): string {
  const heading = `# ${title.trim() || "Untitled"}`;
  const body = bodyMarkdown.trim();
  return body.length > 0 ? `${heading}\n\n${body}\n` : `${heading}\n`;
}

/** Plain text export: the title line followed by the page body. */
export function plainTextExport(title: string, blocks: ExportBlock[]): string {
  const heading = title.trim() || "Untitled";
  const body = blocksToPlainText(blocks);
  return body.length > 0 ? `${heading}\n\n${body}\n` : `${heading}\n`;
}

/**
 * Make text safe for the standard PDF fonts (Helvetica/Courier), which only
 * cover Latin-1. Curly quotes and dashes map to ASCII; everything else
 * outside Latin-1 (emoji, CJK, symbols) is dropped rather than rendered as
 * garbage glyphs.
 */
export function pdfSafeText(value: string): string {
  const replacements: Record<string, string> = {
    "\u2018": "'",
    "\u2019": "'",
    "\u201c": '"',
    "\u201d": '"',
    "\u2013": "-",
    "\u2014": "-",
    "\u2026": "...",
    "\u2022": "-",
    "\u00a0": " ",
  };
  let result = "";
  for (const character of value) {
    const replaced = replacements[character];
    if (replaced !== undefined) {
      result += replaced;
      continue;
    }
    const code = character.codePointAt(0) ?? 0;
    if (code === 9 || code === 10 || code === 13) {
      result += character;
    } else if (code >= 0x20 && code <= 0x7e) {
      result += character;
    } else if (code >= 0xa0 && code <= 0xff) {
      result += character;
    }
    // Other code points are omitted: standard PDF fonts cannot draw them.
  }
  return result;
}

const MAX_FILE_NAME_LENGTH = 80;

/** Make a page title safe to use as a download file name. */
export function sanitizeFileName(title: string): string {
  const cleaned = title
    // Control characters and characters invalid on Windows/macOS/Linux.
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+|\.+$/g, "")
    .trim();
  const characters = Array.from(cleaned).slice(0, MAX_FILE_NAME_LENGTH);
  const result = characters.join("").trim();
  return result.length > 0 ? result : "Untitled";
}

/** Build the download file name for a page and format extension. */
export function exportFileName(title: string, extension: string): string {
  const ext = extension.replace(/^\./, "").toLowerCase();
  return `${sanitizeFileName(title)}.${ext}`;
}
