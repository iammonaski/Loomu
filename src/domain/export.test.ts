import { describe, expect, it } from "vitest";
import {
  blocksToPlainText,
  buildStandaloneHtml,
  escapeHtml,
  exportFileName,
  inlineContentToText,
  markdownExport,
  pdfSafeText,
  plainTextExport,
  sanitizeFileName,
  tableRows,
  type ExportBlock,
} from "./export";

const paragraph = (text: string): ExportBlock => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});

describe("inlineContentToText", () => {
  it("joins styled text and link content in order", () => {
    expect(
      inlineContentToText([
        { type: "text", text: "Read " },
        {
          type: "link",
          href: "https://example.com",
          content: [{ type: "text", text: "the docs" }],
        },
        { type: "text", text: " now" },
      ])
    ).toBe("Read the docs now");
  });

  it("returns an empty string for missing content", () => {
    expect(inlineContentToText(undefined)).toBe("");
    expect(inlineContentToText([])).toBe("");
  });
});

describe("tableRows", () => {
  it("extracts plain text cells from plain and tableCell rows", () => {
    expect(
      tableRows({
        type: "tableContent",
        headerRows: 1,
        rows: [
          {
            cells: [
              [{ type: "text", text: "Name" }],
              [{ type: "text", text: "Role" }],
            ],
          },
          {
            cells: [
              {
                type: "tableCell",
                content: [{ type: "text", text: "Ada" }],
              },
              {
                type: "tableCell",
                content: [{ type: "text", text: "Owner" }],
              },
            ],
          },
        ],
      })
    ).toEqual([
      ["Name", "Role"],
      ["Ada", "Owner"],
    ]);
  });
});

describe("blocksToPlainText", () => {
  it("renders headings, paragraphs and lists with markers", () => {
    const blocks: ExportBlock[] = [
      {
        type: "heading",
        props: { level: 2 },
        content: [{ type: "text", text: "Plan" }],
      },
      paragraph("First paragraph"),
      { type: "bulletListItem", content: [{ type: "text", text: "One" }] },
      { type: "bulletListItem", content: [{ type: "text", text: "Two" }] },
      { type: "numberedListItem", content: [{ type: "text", text: "Step" }] },
      {
        type: "numberedListItem",
        content: [{ type: "text", text: "Step again" }],
      },
      {
        type: "checkListItem",
        props: { checked: true },
        content: [{ type: "text", text: "Done" }],
      },
      {
        type: "checkListItem",
        props: { checked: false },
        content: [{ type: "text", text: "Todo" }],
      },
    ];

    expect(blocksToPlainText(blocks)).toBe(
      [
        "Plan",
        "",
        "First paragraph",
        "",
        "- One",
        "- Two",
        "1. Step",
        "2. Step again",
        "[x] Done",
        "[ ] Todo",
      ].join("\n")
    );
  });

  it("restarts numbering after a non-list block and indents nested lists", () => {
    const blocks: ExportBlock[] = [
      { type: "numberedListItem", content: [{ type: "text", text: "A" }] },
      {
        type: "numberedListItem",
        content: [{ type: "text", text: "B" }],
        children: [
          {
            type: "bulletListItem",
            content: [{ type: "text", text: "B child" }],
          },
        ],
      },
      paragraph("Break"),
      { type: "numberedListItem", content: [{ type: "text", text: "C" }] },
    ];

    expect(blocksToPlainText(blocks)).toBe(
      ["1. A", "2. B", "  - B child", "", "Break", "", "1. C"].join("\n")
    );
  });

  it("renders quotes, code, dividers, tables and media placeholders", () => {
    const blocks: ExportBlock[] = [
      { type: "quote", content: [{ type: "text", text: "Quoted" }] },
      {
        type: "codeBlock",
        content: [
          { type: "text", text: "const x = 1;\n" },
          { type: "text", text: "const y = 2;" },
        ],
      },
      { type: "divider" },
      {
        type: "table",
        content: {
          type: "tableContent",
          rows: [
            {
              cells: [
                [{ type: "text", text: "A" }],
                [{ type: "text", text: "B" }],
              ],
            },
            {
              cells: [
                [{ type: "text", text: "1" }],
                [{ type: "text", text: "2" }],
              ],
            },
          ],
        },
      },
      {
        type: "image",
        props: { caption: "Diagram", name: "diagram.png", url: "x" },
      },
      { type: "file", props: { name: "spec.pdf", url: "x" } },
      { type: "toggleListItem", content: [{ type: "text", text: "Toggle" }] },
    ];

    expect(blocksToPlainText(blocks)).toBe(
      [
        "> Quoted",
        "",
        "const x = 1;",
        "const y = 2;",
        "",
        "---",
        "",
        "A | B",
        "1 | 2",
        "",
        "[Image: Diagram]",
        "",
        "[File: spec.pdf]",
        "",
        "- Toggle",
      ].join("\n")
    );
  });
});

describe("plainTextExport", () => {
  it("puts the page title first with a blank line before the body", () => {
    expect(plainTextExport("My page", [paragraph("Body")])).toBe(
      "My page\n\nBody\n"
    );
  });

  it("falls back to Untitled for a blank title and handles an empty body", () => {
    expect(plainTextExport("   ", [])).toBe("Untitled\n");
  });
});

describe("markdownExport", () => {
  it("adds the title as an H1 above the exported markdown", () => {
    expect(markdownExport("My page", "Body text\n")).toBe(
      "# My page\n\nBody text\n"
    );
  });

  it("does not leave an extra blank line for an empty body", () => {
    expect(markdownExport("My page", "   ")).toBe("# My page\n");
  });
});

describe("sanitizeFileName and exportFileName", () => {
  it("replaces characters that are invalid in file names", () => {
    expect(sanitizeFileName('Q1/Q2: "Plan" <draft>')).toBe("Q1 Q2 Plan draft");
  });

  it("trims surrounding whitespace and dots", () => {
    expect(sanitizeFileName("  ..My page..  ")).toBe("My page");
  });

  it("falls back to Untitled when nothing remains", () => {
    expect(sanitizeFileName("   ")).toBe("Untitled");
    expect(sanitizeFileName("///")).toBe("Untitled");
  });

  it("caps long names without splitting characters", () => {
    const name = sanitizeFileName("😀".repeat(100));
    expect(Array.from(name)).toHaveLength(80);
  });

  it("builds a file name with the extension", () => {
    expect(exportFileName("My page", "md")).toBe("My page.md");
    expect(exportFileName("My page", ".PDF")).toBe("My page.pdf");
  });
});

describe("buildStandaloneHtml", () => {
  it("wraps the body in a complete HTML document with the escaped title as H1", () => {
    const html = buildStandaloneHtml("A <B> & C", "<p>Body</p>");
    expect(html).toContain("<!doctype html>");
    expect(html).toContain("<title>A &lt;B&gt; &amp; C</title>");
    expect(html).toContain("<h1>A &lt;B&gt; &amp; C</h1>");
    expect(html).toContain("<p>Body</p>");
    expect(html.trim().endsWith("</html>")).toBe(true);
  });

  it("escapes HTML characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;"
    );
  });
});

describe("pdfSafeText", () => {
  it("maps typographic characters to ASCII equivalents", () => {
    expect(pdfSafeText("“Quotes” — it’s… • done")).toBe(
      '"Quotes" - it\'s... - done'
    );
  });

  it("keeps Latin-1 characters that standard PDF fonts can draw", () => {
    expect(pdfSafeText("Café résumé — naïve")).toBe("Café résumé - naïve");
  });

  it("drops characters outside Latin-1 instead of emitting garbage", () => {
    expect(pdfSafeText("Hello 😀 中文 world")).toBe("Hello   world");
  });

  it("keeps newlines and tabs", () => {
    expect(pdfSafeText("a\tb\nc")).toBe("a\tb\nc");
  });
});
