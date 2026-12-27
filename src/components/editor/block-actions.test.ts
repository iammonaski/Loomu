import { describe, expect, it } from "vitest";
import {
  canTurnIntoBlock,
  extractBlockPlainText,
  isCurrentTurnIntoOption,
  stripIdsForDuplicate,
  TURN_INTO_OPTIONS,
} from "./block-actions";

describe("canTurnIntoBlock", () => {
  it("allows text-compatible block types", () => {
    expect(canTurnIntoBlock("paragraph")).toBe(true);
    expect(canTurnIntoBlock("heading")).toBe(true);
    expect(canTurnIntoBlock("bulletListItem")).toBe(true);
    expect(canTurnIntoBlock("numberedListItem")).toBe(true);
    expect(canTurnIntoBlock("checkListItem")).toBe(true);
    expect(canTurnIntoBlock("toggleListItem")).toBe(true);
    expect(canTurnIntoBlock("quote")).toBe(true);
    expect(canTurnIntoBlock("codeBlock")).toBe(true);
  });

  it("rejects non-text blocks such as tables, dividers and images", () => {
    expect(canTurnIntoBlock("table")).toBe(false);
    expect(canTurnIntoBlock("divider")).toBe(false);
    expect(canTurnIntoBlock("image")).toBe(false);
  });
});

describe("isCurrentTurnIntoOption", () => {
  it("matches heading level accurately", () => {
    const h1 = TURN_INTO_OPTIONS.find((item) => item.id === "heading-1")!;
    const h2 = TURN_INTO_OPTIONS.find((item) => item.id === "heading-2")!;
    expect(isCurrentTurnIntoOption(h1, "heading", 1)).toBe(true);
    expect(isCurrentTurnIntoOption(h1, "heading", 2)).toBe(false);
    expect(isCurrentTurnIntoOption(h2, "heading", 2)).toBe(true);
  });

  it("matches non-heading block types", () => {
    const quote = TURN_INTO_OPTIONS.find((item) => item.id === "quote")!;
    expect(isCurrentTurnIntoOption(quote, "quote")).toBe(true);
    expect(isCurrentTurnIntoOption(quote, "paragraph")).toBe(false);
  });
});

describe("stripIdsForDuplicate", () => {
  it("recursively removes ids and preserves nested content", () => {
    const original = {
      id: "parent-id",
      type: "toggleListItem",
      props: { textColor: "default" },
      content: [{ type: "text", text: "Parent", styles: { bold: true } }],
      children: [
        {
          id: "child-id",
          type: "paragraph",
          content: [{ type: "text", text: "Child", styles: {} }],
          children: [],
        },
      ],
    };

    const duplicated = stripIdsForDuplicate(original);
    expect(duplicated).not.toHaveProperty("id");
    expect(duplicated.type).toBe("toggleListItem");
    expect(duplicated.props).toEqual({ textColor: "default" });
    expect(duplicated.content).toEqual(original.content);
    expect(duplicated.children).toHaveLength(1);
    const child = duplicated.children?.[0] as Record<string, unknown>;
    expect(child).not.toHaveProperty("id");
    expect(child.type).toBe("paragraph");
  });
});

describe("extractBlockPlainText", () => {
  it("extracts inline text including nested children", () => {
    const block = {
      type: "bulletListItem",
      content: [
        { type: "text", text: "Hello " },
        { type: "link", content: [{ type: "text", text: "world" }] },
      ],
      children: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Nested line" }],
        },
      ],
    };

    expect(extractBlockPlainText(block)).toBe("Hello world\nNested line");
  });

  it("formats divider blocks as markdown rule", () => {
    expect(extractBlockPlainText({ type: "divider" })).toBe("---");
  });

  it("formats table blocks with tab-separated cells", () => {
    const table = {
      type: "table",
      content: {
        rows: [
          {
            cells: [
              [{ type: "text", text: "Name" }],
              [{ type: "text", text: "Role" }],
            ],
          },
          {
            cells: [
              [{ type: "text", text: "Ada" }],
              [{ type: "text", text: "Owner" }],
            ],
          },
        ],
      },
    };

    expect(extractBlockPlainText(table)).toBe("Name\tRole\nAda\tOwner");
  });
});
