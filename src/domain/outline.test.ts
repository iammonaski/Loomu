import { describe, expect, it } from "vitest";
import { extractOutlineHeadings, type OutlineBlock } from "./outline";

describe("extractOutlineHeadings", () => {
  it("returns an empty array when there are no headings", () => {
    const blocks: OutlineBlock[] = [
      {
        id: "p1",
        type: "paragraph",
        content: [{ type: "text", text: "Hello world" }],
      },
    ];
    expect(extractOutlineHeadings(blocks)).toEqual([]);
  });

  it("extracts headings in document order including nested children", () => {
    const blocks: OutlineBlock[] = [
      {
        id: "h1",
        type: "heading",
        props: { level: 1 },
        content: [{ type: "text", text: "Overview" }],
      },
      {
        id: "toggle-1",
        type: "bulletListItem",
        content: [{ type: "text", text: "Item" }],
        children: [
          {
            id: "h2-nested",
            type: "heading",
            props: { level: 2 },
            content: [
              { type: "text", text: "Nested " },
              {
                type: "link",
                href: "https://example.com",
                content: [{ type: "text", text: "section" }],
              },
            ],
          },
        ],
      },
      {
        id: "h3",
        type: "heading",
        props: { level: 3 },
        content: [{ type: "text", text: "Details" }],
      },
    ];

    expect(extractOutlineHeadings(blocks)).toEqual([
      { id: "h1", level: 1, depth: 0, text: "Overview" },
      { id: "h2-nested", level: 2, depth: 1, text: "Nested section" },
      { id: "h3", level: 3, depth: 2, text: "Details" },
    ]);
  });

  it("skips empty or whitespace-only headings and blocks without ids", () => {
    const blocks: OutlineBlock[] = [
      {
        id: "empty",
        type: "heading",
        props: { level: 1 },
        content: [{ type: "text", text: "   " }],
      },
      {
        type: "heading",
        props: { level: 1 },
        content: [{ type: "text", text: "Missing id" }],
      },
      {
        id: "valid",
        type: "heading",
        props: { level: 2 },
        content: [{ type: "text", text: "  Real heading  " }],
      },
    ];

    expect(extractOutlineHeadings(blocks)).toEqual([
      { id: "valid", level: 2, depth: 0, text: "Real heading" },
    ]);
  });

  it("normalizes depth relative to the shallowest heading level", () => {
    const blocks: OutlineBlock[] = [
      {
        id: "a",
        type: "heading",
        props: { level: 2 },
        content: [{ type: "text", text: "First" }],
      },
      {
        id: "b",
        type: "heading",
        props: { level: 3 },
        content: [{ type: "text", text: "Second" }],
      },
    ];

    expect(extractOutlineHeadings(blocks)).toEqual([
      { id: "a", level: 2, depth: 0, text: "First" },
      { id: "b", level: 3, depth: 1, text: "Second" },
    ]);
  });

  it("clamps heading levels outside 1..3", () => {
    const blocks: OutlineBlock[] = [
      {
        id: "h0",
        type: "heading",
        props: { level: 0 },
        content: [{ type: "text", text: "Zero" }],
      },
      {
        id: "h5",
        type: "heading",
        props: { level: 5 },
        content: [{ type: "text", text: "Five" }],
      },
    ];

    expect(extractOutlineHeadings(blocks)).toEqual([
      { id: "h0", level: 1, depth: 0, text: "Zero" },
      { id: "h5", level: 3, depth: 2, text: "Five" },
    ]);
  });
});
