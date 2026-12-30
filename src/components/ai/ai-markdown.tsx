"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Block =
  | { type: "heading"; level: 1 | 2 | 3 | 4; text: string }
  | { type: "code"; language: string; code: string }
  | { type: "blockquote"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "checklist"; items: { checked: boolean; text: string }[] }
  | { type: "hr" }
  | { type: "paragraph"; text: string };

const INLINE_PATTERN =
  /(`[^`]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIndex = 0;

  INLINE_PATTERN.lastIndex = 0;
  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${tokenIndex++}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded-md border border-border/70 bg-muted/70 px-1.5 py-0.5 font-mono text-[12px] text-foreground"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      nodes.push(
        <strong key={key} className="font-medium text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (
      (token.startsWith("*") && token.endsWith("*")) ||
      (token.startsWith("_") && token.endsWith("_"))
    ) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("[") && match[2]) {
      const labelEnd = token.indexOf("](");
      const label = token.slice(1, labelEnd);
      nodes.push(
        <a
          key={key}
          href={match[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-2 transition-opacity hover:opacity-80"
        >
          {label}
        </a>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({
        type: "code",
        language,
        code: codeLines.join("\n"),
      });
      continue;
    }

    if (/^([-*_]){3,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      blocks.push({
        type: "heading",
        level,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
        quoteLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    if (/^[-*]\s+\[[ xX]\]\s+/.test(trimmed)) {
      const items: { checked: boolean; text: string }[] = [];
      while (
        i < lines.length &&
        /^[-*]\s+\[[ xX]\]\s+/.test((lines[i] ?? "").trim())
      ) {
        const current = (lines[i] ?? "").trim();
        const checked = /^[-*]\s+\[[xX]\]\s+/.test(current);
        items.push({
          checked,
          text: current.replace(/^[-*]\s+\[[ xX]\]\s+/, ""),
        });
        i++;
      }
      blocks.push({ type: "checklist", items });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const next = (lines[i] ?? "").trim();
      if (
        !next ||
        next.startsWith("```") ||
        /^([-*_]){3,}$/.test(next) ||
        /^(#{1,4})\s+/.test(next) ||
        next.startsWith(">") ||
        /^[-*]\s+/.test(next) ||
        /^\d+\.\s+/.test(next)
      ) {
        break;
      }
      paragraphLines.push(lines[i] ?? "");
      i++;
    }
    blocks.push({
      type: "paragraph",
      text: paragraphLines.join("\n"),
    });
  }

  return blocks;
}

export function AiMarkdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const blocks = parseBlocks(content);

  return (
    <div
      className={cn(
        "space-y-3 break-words text-[13.5px] leading-[1.68] text-foreground/92",
        className
      )}
    >
      {blocks.map((block, index) => {
        const key = `b-${index}`;

        switch (block.type) {
          case "heading": {
            const headingClasses =
              block.level === 1
                ? "text-[15.5px] font-medium tracking-[-0.015em] text-foreground pt-1"
                : block.level === 2
                  ? "text-[14.5px] font-medium tracking-[-0.01em] text-foreground pt-1"
                  : "text-[13.5px] font-medium text-foreground pt-0.5";
            return (
              <p key={key} className={headingClasses}>
                {renderInline(block.text, key)}
              </p>
            );
          }

          case "code":
            return (
              <div
                key={key}
                className="overflow-hidden rounded-xl border border-border/80 bg-muted/50"
              >
                {block.language && (
                  <div className="border-b border-border/60 px-3 py-1 font-mono text-[11px] text-muted-foreground">
                    {block.language}
                  </div>
                )}
                <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12px] leading-relaxed text-foreground">
                  <code>{block.code}</code>
                </pre>
              </div>
            );

          case "blockquote":
            return (
              <blockquote
                key={key}
                className="border-l-2 border-primary/45 pl-3 text-muted-foreground"
              >
                {block.lines.map((quoteLine, qIndex) => (
                  <p key={`${key}-q-${qIndex}`}>
                    {renderInline(quoteLine, `${key}-q-${qIndex}`)}
                  </p>
                ))}
              </blockquote>
            );

          case "checklist":
            return (
              <ul key={key} className="space-y-1.5 pl-0.5">
                {block.items.map((item, itemIndex) => (
                  <li
                    key={`${key}-c-${itemIndex}`}
                    className="flex items-start gap-2.5"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-[5px] flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border",
                        item.checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/45"
                      )}
                    >
                      {item.checked && (
                        <svg
                          viewBox="0 0 12 12"
                          className="size-2.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M2.5 6.2 5 8.7 9.5 3.5" />
                        </svg>
                      )}
                    </span>
                    <span
                      className={cn(
                        item.checked && "text-muted-foreground line-through"
                      )}
                    >
                      {renderInline(item.text, `${key}-c-${itemIndex}`)}
                    </span>
                  </li>
                ))}
              </ul>
            );

          case "ul":
            return (
              <ul
                key={key}
                className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground/70"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-u-${itemIndex}`} className="pl-0.5">
                    {renderInline(item, `${key}-u-${itemIndex}`)}
                  </li>
                ))}
              </ul>
            );

          case "ol":
            return (
              <ol
                key={key}
                className="list-decimal space-y-1.5 pl-5 marker:text-muted-foreground/70"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-o-${itemIndex}`} className="pl-0.5">
                    {renderInline(item, `${key}-o-${itemIndex}`)}
                  </li>
                ))}
              </ol>
            );

          case "hr":
            return <hr key={key} className="border-border/70" />;

          case "paragraph":
          default:
            return (
              <p key={key} className="whitespace-pre-wrap">
                {renderInline(block.text, key)}
              </p>
            );
        }
      })}
    </div>
  );
}
