"use client";

import type { BlockNoteEditor } from "@blocknote/core";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  LevelFormat,
  LevelSuffix,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
  type IParagraphOptions,
  type ParagraphChild,
} from "docx";
import { jsPDF } from "jspdf";
import {
  blocksToPlainText,
  buildStandaloneHtml,
  escapeHtml,
  exportFileName,
  inlineContentToText,
  markdownExport,
  pdfSafeText,
  plainTextExport,
  tableRows,
  type ExportBlock,
  type ExportInline,
  type ExportLink,
  type ExportTableContent,
  type ExportText,
} from "@/domain/export";

export type ExportFormat = "md" | "html" | "txt" | "docx" | "pdf";

export interface ExportFormatMeta {
  format: ExportFormat;
  label: string;
  extension: string;
  mime: string;
}

export const EXPORT_FORMATS: ExportFormatMeta[] = [
  {
    format: "md",
    label: "Markdown",
    extension: "md",
    mime: "text/markdown;charset=utf-8",
  },
  {
    format: "html",
    label: "HTML",
    extension: "html",
    mime: "text/html;charset=utf-8",
  },
  {
    format: "txt",
    label: "Plain text",
    extension: "txt",
    mime: "text/plain;charset=utf-8",
  },
  {
    format: "docx",
    label: "Word",
    extension: "docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  { format: "pdf", label: "PDF", extension: "pdf", mime: "application/pdf" },
];

export function formatMeta(format: ExportFormat): ExportFormatMeta {
  const meta = EXPORT_FORMATS.find((item) => item.format === format);
  if (!meta) throw new Error(`Unsupported export format: ${format}`);
  return meta;
}

export interface ExportDocument {
  title: string;
  blocks: ExportBlock[];
}

/** Convert the live editor state into the plain shape the exporters use. */
export function readExportDocument(
  editor: BlockNoteEditor,
  title: string
): ExportDocument {
  return {
    title: title.trim() || "Untitled",
    blocks: editor.document as unknown as ExportBlock[],
  };
}

// --- Shared inline helpers -------------------------------------------------

type StyleMap = Record<string, unknown> | undefined;

function isStyledText(item: ExportInline): item is ExportText {
  return item.type === "text" && typeof (item as ExportText).text === "string";
}

function isLink(item: ExportInline): item is ExportLink {
  return item.type === "link" && Array.isArray((item as ExportLink).content);
}

function hasStyle(styles: StyleMap, key: string): boolean {
  return styles?.[key] === true;
}

function styleString(styles: StyleMap, key: string): string | null {
  const value = styles?.[key];
  return typeof value === "string" && value !== "default" ? value : null;
}

// --- HTML body -------------------------------------------------------------

function inlineToHtml(inline: ExportInline[]): string {
  let html = "";
  for (const item of inline) {
    if (isStyledText(item)) {
      let text = escapeHtml(item.text);
      const styles = item.styles;
      if (hasStyle(styles, "code")) text = `<code>${text}</code>`;
      if (hasStyle(styles, "bold")) text = `<strong>${text}</strong>`;
      if (hasStyle(styles, "italic")) text = `<em>${text}</em>`;
      if (hasStyle(styles, "underline")) text = `<u>${text}</u>`;
      if (hasStyle(styles, "strike")) text = `<s>${text}</s>`;
      const color = styleString(styles, "textColor");
      if (color) {
        // BlockNote colour names are not CSS values; keep the text but do not
        // invent a palette colour in the standalone export.
        text = `<span>${text}</span>`;
      }
      html += text;
    } else if (isLink(item)) {
      const href = escapeHtml(item.href);
      html += `<a href="${href}">${inlineToHtml(item.content)}</a>`;
    }
  }
  return html;
}

function blockChildrenToHtml(blocks: ExportBlock[], tag: "ul" | "ol"): string {
  return `<${tag}>${blocks
    .map((block) => {
      const inline = Array.isArray(block.content) ? block.content : [];
      const text =
        block.type === "checkListItem"
          ? `${block.props?.checked === true ? "[x]" : "[ ]"} ${inlineToHtml(inline)}`
          : inlineToHtml(inline);
      let nested = "";
      if (block.children && block.children.length > 0) {
        // Nested numbered items stay numbered; everything else nests as a
        // bullet list under the parent item.
        const childTag = block.children.every(
          (child) => child.type === "numberedListItem"
        )
          ? "ol"
          : "ul";
        nested = blockChildrenToHtml(block.children, childTag);
      }
      return `<li>${text}${nested}</li>`;
    })
    .join("")}</${tag}>`;
}

/** Convert blocks to the semantic HTML body used in the HTML export. */
export function blocksToHtml(blocks: ExportBlock[]): string {
  const parts: string[] = [];
  let index = 0;
  while (index < blocks.length) {
    const block = blocks[index]!;
    if (
      block.type === "bulletListItem" ||
      block.type === "checkListItem" ||
      block.type === "toggleListItem"
    ) {
      const run: ExportBlock[] = [];
      while (
        index < blocks.length &&
        (blocks[index]!.type === "bulletListItem" ||
          blocks[index]!.type === "checkListItem" ||
          blocks[index]!.type === "toggleListItem")
      ) {
        run.push(blocks[index]!);
        index += 1;
      }
      parts.push(blockChildrenToHtml(run, "ul"));
      continue;
    }
    if (block.type === "numberedListItem") {
      const run: ExportBlock[] = [];
      while (
        index < blocks.length &&
        blocks[index]!.type === "numberedListItem"
      ) {
        run.push(blocks[index]!);
        index += 1;
      }
      parts.push(blockChildrenToHtml(run, "ol"));
      continue;
    }

    const inline = Array.isArray(block.content)
      ? inlineToHtml(block.content)
      : "";
    const nested =
      block.children && block.children.length > 0
        ? blocksToHtml(block.children)
        : "";
    switch (block.type) {
      case "heading": {
        const level =
          typeof block.props?.level === "number"
            ? Math.min(6, Math.max(1, block.props.level))
            : 1;
        parts.push(`<h${level}>${inline}</h${level}>${nested}`);
        break;
      }
      case "paragraph":
        parts.push(`<p>${inline}</p>${nested}`);
        break;
      case "quote":
        parts.push(`<blockquote>${inline}</blockquote>${nested}`);
        break;
      case "codeBlock": {
        const code = Array.isArray(block.content)
          ? inlineContentToText(block.content)
          : "";
        parts.push(`<pre><code>${escapeHtml(code)}</code></pre>`);
        break;
      }
      case "divider":
        parts.push("<hr>");
        break;
      case "table": {
        if (block.content && !Array.isArray(block.content)) {
          const table = block.content as ExportTableContent;
          const headerRows = table.headerRows ?? 0;
          const headerCols = table.headerCols ?? 0;
          const rows = table.rows
            .map((row, rowIndex) => {
              const cells = row.cells
                .map((cell, cellIndex) => {
                  const content = Array.isArray(cell)
                    ? inlineToHtml(cell)
                    : cell.type === "tableCell"
                      ? inlineToHtml(cell.content ?? [])
                      : "";
                  const isHeader =
                    rowIndex < headerRows || cellIndex < headerCols;
                  return isHeader
                    ? `<th>${content}</th>`
                    : `<td>${content}</td>`;
                })
                .join("");
              return `<tr>${cells}</tr>`;
            })
            .join("");
          parts.push(`<table>${rows}</table>`);
        }
        break;
      }
      case "image":
      case "video":
      case "audio":
      case "file": {
        const label =
          block.type === "image"
            ? "Image"
            : block.type === "file"
              ? "File"
              : block.type.charAt(0).toUpperCase() + block.type.slice(1);
        const caption =
          typeof block.props?.caption === "string" && block.props.caption
            ? block.props.caption
            : typeof block.props?.name === "string" && block.props.name
              ? block.props.name
              : "untitled";
        parts.push(`<p><em>[${label}: ${escapeHtml(caption)}]</em></p>`);
        break;
      }
      default:
        if (inline) parts.push(`<p>${inline}</p>`);
        break;
    }
    index += 1;
  }
  return parts.join("\n");
}

// --- DOCX ------------------------------------------------------------------

const DOCX_HEADING_LEVELS: Record<
  number,
  (typeof HeadingLevel)[keyof typeof HeadingLevel]
> = {
  1: HeadingLevel.HEADING_1,
  2: HeadingLevel.HEADING_2,
  3: HeadingLevel.HEADING_3,
  4: HeadingLevel.HEADING_4,
  5: HeadingLevel.HEADING_5,
  6: HeadingLevel.HEADING_6,
};

function docxRunOptions(styles: StyleMap) {
  const options: {
    bold?: boolean;
    italics?: boolean;
    strike?: boolean;
    underline?: { type: (typeof UnderlineType)[keyof typeof UnderlineType] };
    font?: string;
  } = {};
  if (hasStyle(styles, "bold")) options.bold = true;
  if (hasStyle(styles, "italic")) options.italics = true;
  if (hasStyle(styles, "strike")) options.strike = true;
  if (hasStyle(styles, "underline")) {
    options.underline = { type: UnderlineType.SINGLE };
  }
  if (hasStyle(styles, "code")) options.font = "Courier New";
  return options;
}

function docxInline(inline: ExportInline[]): ParagraphChild[] {
  const children: ParagraphChild[] = [];
  for (const item of inline) {
    if (isStyledText(item)) {
      const options = docxRunOptions(item.styles);
      // Split on newlines so Word renders hard line breaks inside a run.
      const lines = item.text.split("\n");
      lines.forEach((line, lineIndex) => {
        if (lineIndex > 0) {
          children.push(new TextRun({ break: 1 }));
        }
        if (line.length > 0) {
          children.push(new TextRun({ text: line, ...options }));
        }
      });
    } else if (isLink(item)) {
      children.push(
        new ExternalHyperlink({
          link: item.href,
          children: item.content.map((part) => {
            const options = docxRunOptions(part.styles);
            return new TextRun({
              text: part.text,
              ...options,
              underline: { type: UnderlineType.SINGLE },
              color: "4F46E5",
            });
          }),
        })
      );
    }
  }
  return children;
}

function docxParagraphOptions(
  block: ExportBlock,
  depth = 0
): IParagraphOptions {
  const text = Array.isArray(block.content)
    ? inlineContentToText(block.content)
    : "";
  const children = Array.isArray(block.content)
    ? docxInline(block.content)
    : [];
  const level = Math.min(8, Math.max(0, depth));
  switch (block.type) {
    case "heading": {
      const headingDepth =
        typeof block.props?.level === "number"
          ? Math.min(6, Math.max(1, block.props.level))
          : 1;
      return {
        heading: DOCX_HEADING_LEVELS[headingDepth],
        spacing: { before: headingDepth === 1 ? 240 : 200, after: 120 },
        children,
      };
    }
    case "bulletListItem":
    case "toggleListItem":
      return { bullet: { level }, children };
    case "checkListItem": {
      const checked = block.props?.checked === true;
      return {
        children: [
          new TextRun({ text: `${checked ? "[x]" : "[ ]"} ` }),
          ...children,
        ],
        indent: { left: 360 + level * 360 },
      };
    }
    case "numberedListItem":
      return { numbering: { reference: "numbered", level }, children };
    case "quote":
      return {
        border: {
          left: {
            style: BorderStyle.SINGLE,
            size: 12,
            color: "D4D4D4",
            space: 8,
          },
        },
        indent: { left: 240 },
        spacing: { before: 80, after: 160 },
        children,
      };
    case "codeBlock":
      return {
        shading: { type: ShadingType.CLEAR, fill: "F5F5F5" },
        spacing: { before: 80, after: 160 },
        children: text.split("\n").flatMap((line, index) => {
          const runs: ParagraphChild[] = [];
          if (index > 0) runs.push(new TextRun({ break: 1 }));
          if (line.length > 0) {
            runs.push(
              new TextRun({ text: line, font: "Courier New", size: 20 })
            );
          }
          return runs;
        }),
      };
    case "divider":
      return {
        border: {
          bottom: {
            style: BorderStyle.SINGLE,
            size: 6,
            color: "D4D4D4",
            space: 1,
          },
        },
        spacing: { before: 160, after: 160 },
        children: [new TextRun("")],
      };
    case "image":
    case "video":
    case "audio":
    case "file": {
      const label =
        block.type === "image"
          ? "Image"
          : block.type === "file"
            ? "File"
            : block.type.charAt(0).toUpperCase() + block.type.slice(1);
      const caption =
        typeof block.props?.caption === "string" && block.props.caption
          ? block.props.caption
          : typeof block.props?.name === "string" && block.props.name
            ? block.props.name
            : "untitled";
      return {
        children: [
          new TextRun({ text: `[${label}: ${caption}]`, italics: true }),
        ],
      };
    }
    case "paragraph":
    default:
      return { children };
  }
}

function docxTable(block: ExportBlock): Table | null {
  if (!block.content || Array.isArray(block.content)) return null;
  const table = block.content as ExportTableContent;
  const headerRows = table.headerRows ?? 0;
  const rows = table.rows.map((row, rowIndex) => {
    const cells = row.cells.map((cell) => {
      const inline = Array.isArray(cell)
        ? cell
        : cell.type === "tableCell"
          ? (cell.content ?? [])
          : [];
      const children = docxInline(inline);
      return new TableCell({
        shading:
          rowIndex < headerRows
            ? { type: ShadingType.CLEAR, fill: "F5F5F5" }
            : undefined,
        children: [
          new Paragraph({
            children: children.length > 0 ? children : [new TextRun("")],
          }),
        ],
      });
    });
    return new TableRow({ children: cells });
  });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows,
  });
}

/** Build the Word document. The page title is the first Heading 1. */
export async function exportToDocx(doc: ExportDocument): Promise<Blob> {
  const children: (Paragraph | Table)[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: doc.title })],
    }),
  ];

  const visit = (blocks: ExportBlock[], depth: number) => {
    for (const block of blocks) {
      if (block.type === "table") {
        const table = docxTable(block);
        if (table) {
          children.push(table);
        } else {
          children.push(new Paragraph(docxParagraphOptions(block, depth)));
        }
        continue;
      }
      children.push(new Paragraph(docxParagraphOptions(block, depth)));
      if (block.children && block.children.length > 0) {
        visit(block.children, depth + 1);
      }
    }
  };
  visit(doc.blocks, 0);

  const document = new Document({
    title: doc.title,
    creator: "Syncora",
    numbering: {
      config: [
        {
          reference: "numbered",
          levels: Array.from({ length: 9 }, (_, level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            suffix: LevelSuffix.SPACE,
            style: {
              paragraph: {
                indent: { left: 720 + level * 360, hanging: 360 },
              },
            },
          })),
        },
      ],
    },
    sections: [{ children }],
  });

  return Packer.toBlob(document);
}

// --- PDF -------------------------------------------------------------------

const PDF_MARGIN = 56;
const PDF_PAGE_WIDTH = 595.28;
const PDF_PAGE_HEIGHT = 841.89;
const PDF_CONTENT_WIDTH = PDF_PAGE_WIDTH - PDF_MARGIN * 2;

type FontStyle = "normal" | "bold" | "italic" | "bolditalic";

interface PdfTextSpan {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  link: boolean;
}

function pdfSpans(inline: ExportInline[]): PdfTextSpan[] {
  const spans: PdfTextSpan[] = [];
  const push = (text: string, styles: StyleMap, link: boolean) => {
    if (!text) return;
    spans.push({
      text,
      bold: hasStyle(styles, "bold"),
      italic: hasStyle(styles, "italic"),
      underline: hasStyle(styles, "underline"),
      strike: hasStyle(styles, "strike"),
      code: hasStyle(styles, "code"),
      link,
    });
  };
  for (const item of inline) {
    if (isStyledText(item)) {
      push(item.text, item.styles, false);
    } else if (isLink(item)) {
      for (const part of item.content) {
        push(part.text, part.styles, true);
      }
    }
  }
  return spans;
}

interface PdfOptions {
  fontSize: number;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  color?: [number, number, number];
  indent?: number;
  spaceBefore?: number;
  spaceAfter?: number;
  lineHeight?: number;
}

/** A tiny cursor-based PDF writer with simple pagination. */
class PdfWriter {
  private doc: jsPDF;
  private y = PDF_MARGIN;
  private cursor = PDF_MARGIN;

  constructor(title: string) {
    this.doc = new jsPDF({ unit: "pt", format: "a4" });
    this.doc.setProperties({ title, creator: "Syncora" });
  }

  private fontName(style: FontStyle, code: boolean): string {
    if (code) return "courier";
    if (style === "bold" || style === "bolditalic") return "helvetica";
    return "helvetica";
  }

  private fontStyle(style: FontStyle): string {
    return style;
  }

  private ensureSpace(height: number) {
    if (this.y + height > PDF_PAGE_HEIGHT - PDF_MARGIN) {
      this.doc.addPage();
      this.y = PDF_MARGIN;
      this.cursor = PDF_MARGIN;
    }
  }

  newParagraph(options: PdfOptions) {
    this.y += options.spaceBefore ?? 0;
    this.ensureSpace(options.fontSize * (options.lineHeight ?? 1.35));
  }

  /**
   * Write styled inline spans, wrapping at the content width. Spans keep their
   * own font weight/style, so bold words inside a sentence stay bold.
   */
  writeSpans(spans: PdfTextSpan[], options: PdfOptions, prefix = ""): void {
    const baseStyle: FontStyle =
      options.bold && options.italic
        ? "bolditalic"
        : options.bold
          ? "bold"
          : options.italic
            ? "italic"
            : "normal";
    const indent = options.indent ?? 0;
    const maxWidth = PDF_CONTENT_WIDTH - indent;
    const lineHeight = options.fontSize * (options.lineHeight ?? 1.35);

    // Build a flat list of words with their style so wrapping can happen
    // across span boundaries.
    const words: { text: string; span: PdfTextSpan }[] = [];
    if (prefix) {
      words.push({
        text: prefix,
        span: {
          text: prefix,
          bold: false,
          italic: false,
          underline: false,
          strike: false,
          code: false,
          link: false,
        },
      });
    }
    for (const span of spans) {
      const parts = span.text.split(/(\s+)/).filter((part) => part.length > 0);
      for (const part of parts) {
        words.push({ text: part, span });
      }
    }

    if (words.length === 0) {
      this.y += lineHeight;
      return;
    }

    this.cursor = PDF_MARGIN + indent;
    let lineStarted = false;

    const startLine = () => {
      this.ensureSpace(lineHeight);
      this.cursor = PDF_MARGIN + indent;
      lineStarted = false;
    };

    startLine();

    for (const word of words) {
      const span = word.span;
      const style: FontStyle = span.bold
        ? span.italic
          ? "bolditalic"
          : "bold"
        : span.italic
          ? "italic"
          : baseStyle;
      const useCode = span.code || Boolean(options.code);
      this.doc.setFont(this.fontName(style, useCode), this.fontStyle(style));
      this.doc.setFontSize(options.fontSize);
      const safe = pdfSafeText(word.text);
      if (safe.length === 0) continue;
      const width = this.doc.getTextWidth(safe);
      const isWhitespace = /^\s+$/.test(word.text);

      if (!lineStarted && isWhitespace) continue;
      if (lineStarted && this.cursor + width > PDF_MARGIN + indent + maxWidth) {
        this.y += lineHeight;
        startLine();
        if (isWhitespace) continue;
      }

      const color: [number, number, number] = span.link
        ? [79, 70, 229]
        : (options.color ?? [26, 26, 26]);
      this.doc.setTextColor(color[0], color[1], color[2]);
      this.doc.text(safe, this.cursor, this.y + options.fontSize * 0.9);

      if (span.underline || span.link) {
        this.doc.setDrawColor(color[0], color[1], color[2]);
        this.doc.setLineWidth(0.6);
        this.doc.line(
          this.cursor,
          this.y + options.fontSize * 1.05,
          this.cursor + width,
          this.y + options.fontSize * 1.05
        );
      }
      if (span.strike) {
        this.doc.setDrawColor(color[0], color[1], color[2]);
        this.doc.setLineWidth(0.6);
        this.doc.line(
          this.cursor,
          this.y + options.fontSize * 0.62,
          this.cursor + width,
          this.y + options.fontSize * 0.62
        );
      }

      this.cursor += width;
      lineStarted = true;
    }

    this.y += lineHeight + (options.spaceAfter ?? 0);
  }

  writePlain(text: string, options: PdfOptions) {
    this.writeSpans(
      [
        {
          text,
          bold: options.bold ?? false,
          italic: options.italic ?? false,
          underline: false,
          strike: false,
          code: options.code ?? false,
          link: false,
        },
      ],
      options
    );
  }

  /** Write a quote with a vertical bar beside every line. */
  writeQuote(spans: PdfTextSpan[]) {
    this.newParagraph({ fontSize: 11, spaceBefore: 4 });
    const startY = this.y;
    this.writeSpans(
      spans,
      { fontSize: 11, indent: 18, color: [82, 82, 82], spaceAfter: 6 },
      ""
    );
    const endY = this.y;
    this.doc.setDrawColor(212, 212, 212);
    this.doc.setLineWidth(2);
    this.doc.line(
      PDF_MARGIN,
      startY,
      PDF_MARGIN,
      Math.max(startY + 12, endY - 6)
    );
  }

  horizontalRule() {
    this.ensureSpace(18);
    this.doc.setDrawColor(212, 212, 212);
    this.doc.setLineWidth(0.75);
    this.doc.line(
      PDF_MARGIN,
      this.y + 8,
      PDF_PAGE_WIDTH - PDF_MARGIN,
      this.y + 8
    );
    this.y += 20;
  }

  codeBlock(text: string) {
    const fontSize = 10;
    const lineHeight = 14;
    const padding = 8;
    const lines = text.split("\n");
    const wrapped: string[] = [];
    this.doc.setFont("courier", "normal");
    this.doc.setFontSize(fontSize);
    for (const line of lines) {
      const safe = pdfSafeText(line);
      if (safe.length === 0) {
        wrapped.push("");
        continue;
      }
      const pieces = this.doc.splitTextToSize(
        safe,
        PDF_CONTENT_WIDTH - padding * 2
      ) as string[];
      wrapped.push(...pieces);
    }
    const boxHeight = wrapped.length * lineHeight + padding * 2;
    this.ensureSpace(Math.min(boxHeight, PDF_PAGE_HEIGHT - PDF_MARGIN * 2));
    // Draw the code block page by page if it is taller than a page.
    let remaining = wrapped;
    while (remaining.length > 0) {
      const available = Math.floor(
        (PDF_PAGE_HEIGHT - PDF_MARGIN - this.y - padding * 2) / lineHeight
      );
      const fit = Math.max(1, available);
      const chunk = remaining.slice(0, fit);
      const height = chunk.length * lineHeight + padding * 2;
      this.doc.setFillColor(245, 245, 245);
      this.doc.rect(PDF_MARGIN, this.y, PDF_CONTENT_WIDTH, height, "F");
      this.doc.setFont("courier", "normal");
      this.doc.setFontSize(fontSize);
      this.doc.setTextColor(26, 26, 26);
      let lineY = this.y + padding + fontSize;
      for (const line of chunk) {
        if (line.length > 0) {
          this.doc.text(line, PDF_MARGIN + padding, lineY);
        }
        lineY += lineHeight;
      }
      this.y += height + 8;
      remaining = remaining.slice(fit);
      if (remaining.length > 0) {
        this.doc.addPage();
        this.y = PDF_MARGIN;
      }
    }
  }

  table(rows: string[][], headerRows: number) {
    if (rows.length === 0) return;
    const columnCount = Math.max(...rows.map((row) => row.length));
    const columnWidth = PDF_CONTENT_WIDTH / columnCount;
    const fontSize = 10;
    const lineHeight = 13;
    const padding = 5;

    this.doc.setFontSize(fontSize);
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      const row = rows[rowIndex]!;
      const cells = Array.from({ length: columnCount }, (_, index) =>
        pdfSafeText(row[index] ?? "")
      );
      const isHeader = rowIndex < headerRows;
      this.doc.setFont(
        isHeader ? "helvetica" : "helvetica",
        isHeader ? "bold" : "normal"
      );
      const wrapped = cells.map((cell) =>
        cell.length > 0
          ? (this.doc.splitTextToSize(
              cell,
              columnWidth - padding * 2
            ) as string[])
          : [""]
      );
      const rowHeight =
        Math.max(...wrapped.map((lines) => lines.length)) * lineHeight +
        padding * 2;
      this.ensureSpace(rowHeight);
      const top = this.y;
      if (isHeader) {
        this.doc.setFillColor(245, 245, 245);
        this.doc.rect(PDF_MARGIN, top, PDF_CONTENT_WIDTH, rowHeight, "F");
      }
      this.doc.setDrawColor(212, 212, 212);
      this.doc.setLineWidth(0.5);
      this.doc.rect(PDF_MARGIN, top, PDF_CONTENT_WIDTH, rowHeight);
      this.doc.setTextColor(26, 26, 26);
      for (let column = 0; column < columnCount; column += 1) {
        const x = PDF_MARGIN + column * columnWidth;
        this.doc.line(x, top, x, top + rowHeight);
        const lines = wrapped[column]!;
        lines.forEach((line, lineIndex) => {
          this.doc.text(
            line,
            x + padding,
            top + padding + fontSize + lineIndex * lineHeight
          );
        });
      }
      this.y += rowHeight;
    }
    this.y += 10;
  }

  save(fileName: string) {
    this.doc.save(fileName);
  }
}

/** Write one block (and its children). `numbered` tracks list counters. */
function writePdfBlocks(
  writer: PdfWriter,
  blocks: ExportBlock[],
  depth: number
) {
  const indent = depth * 16;
  let numbered = 0;
  for (const block of blocks) {
    const inline = Array.isArray(block.content) ? block.content : [];
    const spans = pdfSpans(inline);
    const text = inlineContentToText(inline);

    if (block.type !== "numberedListItem") numbered = 0;

    switch (block.type) {
      case "heading": {
        const level =
          typeof block.props?.level === "number"
            ? Math.min(6, Math.max(1, block.props.level))
            : 1;
        const fontSize =
          level === 1 ? 22 : level === 2 ? 18 : level === 3 ? 15 : 13;
        writer.newParagraph({
          fontSize,
          bold: true,
          spaceBefore: level === 1 ? 14 : 12,
          spaceAfter: 6,
        });
        writer.writeSpans(spans, { fontSize, bold: true, spaceAfter: 4 });
        break;
      }
      case "paragraph":
        writer.newParagraph({ fontSize: 11, spaceBefore: 2 });
        writer.writeSpans(spans, { fontSize: 11, spaceAfter: 6 });
        break;
      case "bulletListItem":
      case "toggleListItem":
        writer.writeSpans(
          spans,
          { fontSize: 11, indent: indent + 16, spaceAfter: 2 },
          "• "
        );
        break;
      case "numberedListItem":
        numbered += 1;
        writer.writeSpans(
          spans,
          { fontSize: 11, indent: indent + 16, spaceAfter: 2 },
          `${numbered}. `
        );
        break;
      case "checkListItem": {
        const checked = block.props?.checked === true;
        writer.writeSpans(
          spans,
          { fontSize: 11, indent: indent + 16, spaceAfter: 2 },
          checked ? "[x] " : "[ ] "
        );
        break;
      }
      case "quote":
        writer.writeQuote(spans);
        break;
      case "codeBlock":
        writer.newParagraph({ fontSize: 10, spaceBefore: 4 });
        writer.codeBlock(text);
        break;
      case "divider":
        writer.horizontalRule();
        break;
      case "table": {
        if (block.content && !Array.isArray(block.content)) {
          const table = block.content as ExportTableContent;
          writer.table(tableRows(table), table.headerRows ?? 0);
        }
        break;
      }
      case "image":
      case "video":
      case "audio":
      case "file": {
        const label =
          block.type === "image"
            ? "Image"
            : block.type === "file"
              ? "File"
              : block.type.charAt(0).toUpperCase() + block.type.slice(1);
        const caption =
          typeof block.props?.caption === "string" && block.props.caption
            ? block.props.caption
            : typeof block.props?.name === "string" && block.props.name
              ? block.props.name
              : "untitled";
        writer.writePlain(`[${label}: ${caption}]`, {
          fontSize: 11,
          italic: true,
          spaceAfter: 6,
        });
        break;
      }
      default:
        if (text) {
          writer.writeSpans(spans, { fontSize: 11, spaceAfter: 6 });
        }
        break;
    }

    if (block.children && block.children.length > 0) {
      writePdfBlocks(writer, block.children, depth + 1);
    }
  }
}

/** Build the PDF and trigger a download. Title is rendered as the top heading. */
export function exportToPdf(doc: ExportDocument, fileName: string): void {
  const writer = new PdfWriter(doc.title);
  writer.writeSpans(
    [
      {
        text: doc.title,
        bold: true,
        italic: false,
        underline: false,
        strike: false,
        code: false,
        link: false,
      },
    ],
    { fontSize: 24, bold: true, spaceAfter: 14 }
  );
  writePdfBlocks(writer, doc.blocks, 0);
  writer.save(fileName);
}

// --- Orchestration ---------------------------------------------------------

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a tick to start the download before revoking.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Produce the file for a format and trigger the browser download. */
export async function exportPage(
  editor: BlockNoteEditor,
  title: string,
  format: ExportFormat
): Promise<void> {
  const doc = readExportDocument(editor, title);
  const meta = formatMeta(format);
  const fileName = exportFileName(doc.title, meta.extension);

  switch (format) {
    case "md": {
      const markdown = markdownExport(
        doc.title,
        editor.blocksToMarkdownLossy()
      );
      downloadBlob(new Blob([markdown], { type: meta.mime }), fileName);
      return;
    }
    case "txt": {
      const text = plainTextExport(doc.title, doc.blocks);
      downloadBlob(new Blob([text], { type: meta.mime }), fileName);
      return;
    }
    case "html": {
      const body = blocksToHtml(doc.blocks);
      const html = buildStandaloneHtml(doc.title, body);
      downloadBlob(new Blob([html], { type: meta.mime }), fileName);
      return;
    }
    case "docx": {
      const blob = await exportToDocx(doc);
      downloadBlob(blob, fileName);
      return;
    }
    case "pdf": {
      exportToPdf(doc, fileName);
      return;
    }
  }
}

/** Copy the page as Markdown (title as H1) to the clipboard. */
export async function copyPageAsMarkdown(
  editor: BlockNoteEditor,
  title: string
): Promise<void> {
  const trimmed = title.trim() || "Untitled";
  const markdown = markdownExport(trimmed, editor.blocksToMarkdownLossy());
  await navigator.clipboard.writeText(markdown);
}

export { blocksToPlainText };
