"use client";

import { useEffect, useMemo, useRef } from "react";
import { SuggestionMenu } from "@blocknote/core/extensions";
import {
  useBlockNoteEditor,
  type DefaultReactSuggestionItem,
  type SuggestionMenuProps,
} from "@blocknote/react";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

const GROUP_BY_KEY: Record<string, string> = {
  paragraph: "Basic blocks",
  bullet_list: "Basic blocks",
  numbered_list: "Basic blocks",
  check_list: "Basic blocks",
  toggle_list: "Basic blocks",
  quote: "Basic blocks",
  code_block: "Basic blocks",
  divider: "Basic blocks",
  heading: "Headings",
  heading_2: "Headings",
  heading_3: "Headings",
  heading_4: "Subheadings",
  heading_5: "Subheadings",
  heading_6: "Subheadings",
  toggle_heading: "Subheadings",
  toggle_heading_2: "Subheadings",
  toggle_heading_3: "Subheadings",
  table: "Content",
  emoji: "Others",
};

const SHORTCUT_HINT_BY_KEY: Record<string, string> = {
  heading: "#",
  heading_2: "##",
  heading_3: "###",
  bullet_list: "-",
  numbered_list: "1.",
  check_list: "[]",
  toggle_list: ">",
  quote: '"',
  code_block: "```",
  divider: "---",
};

const KEY_ORDER = [
  "paragraph",
  "bullet_list",
  "numbered_list",
  "check_list",
  "toggle_list",
  "quote",
  "code_block",
  "divider",
  "heading",
  "heading_2",
  "heading_3",
  "heading_4",
  "heading_5",
  "heading_6",
  "toggle_heading",
  "toggle_heading_2",
  "toggle_heading_3",
  "table",
  "emoji",
];

type KeyedSuggestionItem = DefaultReactSuggestionItem & { key?: string };

function itemKey(item: DefaultReactSuggestionItem): string | undefined {
  return (item as KeyedSuggestionItem).key;
}

// Uploads are out of scope for v1, and the default media items only accept a
// pasted URL, so keep them out of the slash menu.
const HIDDEN_ITEM_KEYS = new Set(["image", "video", "audio", "file"]);

/**
 * Group and order the default slash items so the menu reads like Notion:
 * text and lists first, then headings, media, advanced and others.
 */
export function prepareSlashMenuItems(
  items: DefaultReactSuggestionItem[]
): DefaultReactSuggestionItem[] {
  return items
    .filter((item) => {
      const key = itemKey(item);
      return !key || !HIDDEN_ITEM_KEYS.has(key);
    })
    .map((item) => {
      const key = itemKey(item);
      const group = key ? GROUP_BY_KEY[key] : item.group;
      return group ? { ...item, group } : item;
    })
    .sort((a, b) => {
      const aKey = itemKey(a);
      const bKey = itemKey(b);
      const aRank = aKey ? KEY_ORDER.indexOf(aKey) : -1;
      const bRank = bKey ? KEY_ORDER.indexOf(bKey) : -1;
      return (
        (aRank === -1 ? KEY_ORDER.length : aRank) -
        (bRank === -1 ? KEY_ORDER.length : bRank)
      );
    });
}

function SlashMenuItem({
  item,
  index,
  selected,
  onSelect,
}: {
  item: DefaultReactSuggestionItem;
  index: number;
  selected: boolean;
  onSelect: (item: DefaultReactSuggestionItem) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (selected) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [selected]);

  return (
    <button
      ref={ref}
      id={`bn-suggestion-menu-item-${index}`}
      type="button"
      role="option"
      aria-selected={selected}
      tabIndex={-1}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onSelect(item)}
      className={cn(
        "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors select-none sm:min-h-10",
        selected
          ? "bg-accent text-accent-foreground"
          : "text-popover-foreground hover:bg-accent/70"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md border border-border/70 bg-background/60 text-muted-foreground [&_svg]:size-4",
          selected &&
            "border-foreground/15 bg-background text-accent-foreground"
        )}
      >
        {item.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium leading-tight">
          {item.title}
        </span>
        {item.subtext && (
          <span className="block truncate text-[11px] leading-snug text-muted-foreground">
            {item.subtext}
          </span>
        )}
      </span>
      {(item.badge || SHORTCUT_HINT_BY_KEY[itemKey(item) ?? ""]) && (
        <kbd className="shrink-0 rounded border border-border/70 bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] font-normal leading-none text-muted-foreground">
          {item.badge || SHORTCUT_HINT_BY_KEY[itemKey(item) ?? ""]}
        </kbd>
      )}
    </button>
  );
}

interface SlashMenuEntry {
  item: DefaultReactSuggestionItem;
  index: number;
}

const POPOVER_CLASS =
  "w-[340px] max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-lg";

export function EditorSlashMenu({
  items,
  loadingState,
  selectedIndex,
  onItemClick,
}: SuggestionMenuProps<DefaultReactSuggestionItem>) {
  const editor = useBlockNoteEditor();
  const suggestionMenu = editor.getExtension(SuggestionMenu);

  const groups = useMemo(() => {
    const result: {
      group: string | undefined;
      entries: SlashMenuEntry[];
    }[] = [];
    items.forEach((item, index) => {
      const last = result[result.length - 1];
      if (last && last.group === item.group) {
        last.entries.push({ item, index });
      } else {
        result.push({ group: item.group, entries: [{ item, index }] });
      }
    });
    return result;
  }, [items]);

  if (loadingState === "loading-initial") {
    return (
      <div id="bn-suggestion-menu" role="listbox" className={POPOVER_CLASS}>
        <div className="space-y-1.5 p-1.5" aria-hidden="true">
          <div className="h-3.5 w-20 rounded-md bg-muted/70" />
          <div className="h-9 rounded-xl bg-muted/50" />
          <div className="h-9 rounded-xl bg-muted/50" />
          <div className="h-9 rounded-xl bg-muted/50" />
        </div>
      </div>
    );
  }

  return (
    <div id="bn-suggestion-menu" role="listbox" className={POPOVER_CLASS}>
      <div className="max-h-[min(360px,calc(100dvh-10rem))] overflow-y-auto overscroll-contain sm:max-h-[min(460px,calc(100vh-8rem))]">
        {groups.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-3 py-8 text-center">
            <span className="flex size-9 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-muted-foreground">
              <MagnifyingGlass className="size-4" />
            </span>
            <p className="text-[13px] font-medium text-foreground">
              No matching blocks
            </p>
            <p className="text-xs text-muted-foreground">
              Try a different keyword or press Esc to keep writing.
            </p>
          </div>
        ) : (
          groups.map((group, groupIndex) => (
            <div key={group.group ?? `group-${groupIndex}`}>
              {group.group && (
                <div
                  className={cn(
                    "px-2 pb-1 text-[10.5px] font-medium tracking-wide text-muted-foreground/85 uppercase",
                    groupIndex === 0 ? "pt-1" : "pt-2.5"
                  )}
                >
                  {group.group}
                </div>
              )}
              {group.entries.map(({ item, index }) => (
                <SlashMenuItem
                  key={`${item.title}-${index}`}
                  item={item}
                  index={index}
                  selected={index === selectedIndex}
                  onSelect={(selectedItem) => onItemClick?.(selectedItem)}
                />
              ))}
              {groupIndex < groups.length - 1 && (
                <div
                  role="separator"
                  className="mx-2 my-1.5 h-px bg-border/80"
                />
              )}
            </div>
          ))
        )}
      </div>
      <div className="mt-1 flex items-center justify-between border-t border-border/70 px-2 pt-1.5 pb-0.5 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-border/80 bg-muted/50 px-1 py-px font-mono text-[10px]">
              ↑↓
            </kbd>
            Navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-border/80 bg-muted/50 px-1 py-px font-mono text-[10px]">
              ↵
            </kbd>
            Insert
          </span>
        </div>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => suggestionMenu?.closeMenu()}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <kbd className="rounded border border-border/80 bg-muted/50 px-1 py-px font-mono text-[10px]">
            Esc
          </kbd>
          Close
        </button>
      </div>
    </div>
  );
}
