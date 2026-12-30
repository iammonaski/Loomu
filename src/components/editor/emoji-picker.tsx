"use client";

import { useMemo, useRef, useState } from "react";
import {
  Briefcase,
  Compass,
  FileText,
  Leaf,
  MagnifyingGlass,
  Shapes,
  Shuffle,
  Smiley,
  Trash,
  Wrench,
  X,
} from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface EmojiOption {
  emoji: string;
  label: string;
  keywords?: string;
}

interface EmojiCategory {
  id: string;
  label: string;
  icon: typeof FileText;
  items: EmojiOption[];
}

const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: "docs",
    label: "Docs & work",
    icon: FileText,
    items: [
      { emoji: "📄", label: "Document", keywords: "page file paper doc" },
      { emoji: "📝", label: "Note", keywords: "memo write draft edit" },
      { emoji: "📋", label: "Clipboard", keywords: "list tasks form" },
      { emoji: "📌", label: "Pin", keywords: "pushpin bookmark important" },
      { emoji: "📍", label: "Location pin", keywords: "place map spot" },
      { emoji: "📎", label: "Paperclip", keywords: "attach link file" },
      { emoji: "📚", label: "Books", keywords: "library study read wiki" },
      { emoji: "📖", label: "Open book", keywords: "read guide manual" },
      { emoji: "📓", label: "Notebook", keywords: "journal diary notes" },
      { emoji: "📔", label: "Journal", keywords: "diary log cover" },
      { emoji: "📕", label: "Red book", keywords: "book read" },
      { emoji: "📗", label: "Green book", keywords: "book read" },
      { emoji: "📘", label: "Blue book", keywords: "book read" },
      { emoji: "📙", label: "Orange book", keywords: "book read" },
      { emoji: "🗂️", label: "Card dividers", keywords: "index organize tabs" },
      { emoji: "📁", label: "Folder", keywords: "directory archive" },
      { emoji: "📂", label: "Open folder", keywords: "directory files" },
      { emoji: "🗃️", label: "File box", keywords: "archive storage cabinet" },
      { emoji: "📅", label: "Calendar", keywords: "date schedule plan" },
      { emoji: "🗓️", label: "Spiral calendar", keywords: "agenda events" },
      { emoji: "⏰", label: "Alarm clock", keywords: "time reminder deadline" },
      { emoji: "⏱️", label: "Stopwatch", keywords: "timer sprint focus" },
      { emoji: "⏳", label: "Hourglass", keywords: "time waiting progress" },
      { emoji: "📊", label: "Bar chart", keywords: "analytics metrics data" },
      { emoji: "📈", label: "Growth chart", keywords: "up trend stats kpi" },
      { emoji: "📉", label: "Down chart", keywords: "drop trend stats" },
      { emoji: "🧾", label: "Receipt", keywords: "invoice bill expense" },
      { emoji: "💼", label: "Briefcase", keywords: "business work job" },
      { emoji: "📦", label: "Package", keywords: "box shipping product" },
      { emoji: "🏷️", label: "Label", keywords: "tag price category" },
      { emoji: "🔖", label: "Bookmark", keywords: "save mark tag" },
      { emoji: "✉️", label: "Envelope", keywords: "email mail message" },
    ],
  },
  {
    id: "tech",
    label: "Tech & craft",
    icon: Wrench,
    items: [
      { emoji: "💻", label: "Laptop", keywords: "computer code dev mac" },
      { emoji: "🖥️", label: "Desktop", keywords: "monitor screen pc" },
      { emoji: "📱", label: "Phone", keywords: "mobile app ios android" },
      { emoji: "⌨️", label: "Keyboard", keywords: "type input shortcut" },
      { emoji: "🖱️", label: "Mouse", keywords: "click pointer" },
      { emoji: "🧑‍💻", label: "Developer", keywords: "coder engineer tech" },
      { emoji: "⚙️", label: "Gear", keywords: "settings config system" },
      { emoji: "🛠️", label: "Tools", keywords: "build fix hammer wrench" },
      { emoji: "🔧", label: "Wrench", keywords: "repair settings tune" },
      { emoji: "🔨", label: "Hammer", keywords: "build craft make" },
      { emoji: "🪛", label: "Screwdriver", keywords: "fix tweak" },
      { emoji: "🧪", label: "Test tube", keywords: "experiment lab science" },
      { emoji: "🔬", label: "Microscope", keywords: "research science bio" },
      { emoji: "🧬", label: "DNA", keywords: "science genetics health" },
      { emoji: "🤖", label: "Robot", keywords: "ai bot automation" },
      { emoji: "🧠", label: "Brain", keywords: "think mind idea ai" },
      { emoji: "🐛", label: "Bug", keywords: "issue error fix qa" },
      { emoji: "🔐", label: "Locked key", keywords: "security auth privacy" },
      { emoji: "🔒", label: "Lock", keywords: "private secure" },
      { emoji: "🔑", label: "Key", keywords: "access token password" },
      { emoji: "🛡️", label: "Shield", keywords: "protect security safe" },
      { emoji: "🌐", label: "Globe", keywords: "web internet world url" },
      { emoji: "☁️", label: "Cloud", keywords: "server deploy weather" },
      { emoji: "🎨", label: "Palette", keywords: "design art color ui" },
      { emoji: "🖌️", label: "Paintbrush", keywords: "draw design art" },
      { emoji: "✏️", label: "Pencil", keywords: "write sketch edit" },
      { emoji: "🖊️", label: "Pen", keywords: "write sign draft" },
      { emoji: "📐", label: "Ruler", keywords: "measure design layout" },
      { emoji: "🧩", label: "Puzzle", keywords: "plugin module integration" },
      { emoji: "📷", label: "Camera", keywords: "photo image media" },
      { emoji: "🎬", label: "Clapperboard", keywords: "video film movie" },
      { emoji: "🎙️", label: "Microphone", keywords: "audio voice podcast" },
    ],
  },
  {
    id: "ideas",
    label: "Ideas & status",
    icon: Briefcase,
    items: [
      { emoji: "💡", label: "Idea", keywords: "bulb tip insight brainstorm" },
      { emoji: "🚀", label: "Rocket", keywords: "launch ship startup fast" },
      { emoji: "🎯", label: "Target", keywords: "goal okr focus aim" },
      { emoji: "🔥", label: "Fire", keywords: "hot urgent streak trending" },
      { emoji: "⚡", label: "Bolt", keywords: "fast energy power quick" },
      { emoji: "⭐", label: "Star", keywords: "favorite best rating" },
      { emoji: "🌟", label: "Glowing star", keywords: "highlight shine top" },
      { emoji: "💎", label: "Gem", keywords: "value quality premium" },
      { emoji: "🏆", label: "Trophy", keywords: "win award prize goal" },
      { emoji: "🥇", label: "Gold medal", keywords: "first win rank" },
      { emoji: "🎉", label: "Party", keywords: "celebrate launch yay" },
      { emoji: "🎊", label: "Confetti", keywords: "celebrate fun" },
      { emoji: "✅", label: "Check", keywords: "done complete todo ok" },
      { emoji: "☑️", label: "Check box", keywords: "task done tick" },
      { emoji: "✔️", label: "Check mark", keywords: "done yes" },
      { emoji: "❌", label: "Cross mark", keywords: "no cancel blocked" },
      { emoji: "⚠️", label: "Warning", keywords: "alert caution risk" },
      { emoji: "🚧", label: "Construction", keywords: "wip progress draft" },
      { emoji: "🚩", label: "Red flag", keywords: "alert issue risk" },
      { emoji: "🏁", label: "Checkered flag", keywords: "finish done race" },
      { emoji: "💰", label: "Money bag", keywords: "budget revenue finance" },
      { emoji: "💵", label: "Dollar", keywords: "money cash pay price" },
      { emoji: "💳", label: "Credit card", keywords: "payment billing" },
      { emoji: "📣", label: "Megaphone", keywords: "announce news marketing" },
      { emoji: "📢", label: "Loudspeaker", keywords: "update broadcast" },
      { emoji: "🔔", label: "Bell", keywords: "notify alert reminder" },
      { emoji: "💬", label: "Speech bubble", keywords: "chat comment discuss" },
      { emoji: "💭", label: "Thought bubble", keywords: "think idea note" },
      { emoji: "❓", label: "Question", keywords: "faq help ask" },
      { emoji: "❗", label: "Exclamation", keywords: "important note alert" },
      { emoji: "🔍", label: "Search", keywords: "find lookup inspect" },
      { emoji: "🔗", label: "Link", keywords: "url connect chain" },
    ],
  },
  {
    id: "nature",
    label: "Nature & life",
    icon: Leaf,
    items: [
      { emoji: "🌱", label: "Seedling", keywords: "grow start new plant" },
      { emoji: "🌿", label: "Herb", keywords: "leaf green nature" },
      { emoji: "🍀", label: "Clover", keywords: "luck green nature" },
      { emoji: "🌳", label: "Tree", keywords: "nature forest growth" },
      { emoji: "🌲", label: "Evergreen", keywords: "pine tree forest" },
      { emoji: "🌸", label: "Blossom", keywords: "flower spring pink" },
      { emoji: "🌻", label: "Sunflower", keywords: "flower bright happy" },
      { emoji: "🌹", label: "Rose", keywords: "flower love red" },
      { emoji: "☀️", label: "Sun", keywords: "morning day bright sunrise" },
      { emoji: "🌅", label: "Sunrise", keywords: "morning dawn start" },
      { emoji: "🌄", label: "Mountain sunrise", keywords: "morning outdoor" },
      { emoji: "🌙", label: "Moon", keywords: "night sleep evening" },
      { emoji: "🌊", label: "Wave", keywords: "ocean water flow beach" },
      { emoji: "🌈", label: "Rainbow", keywords: "color sky happy" },
      { emoji: "❄️", label: "Snowflake", keywords: "winter cold ice" },
      { emoji: "☕", label: "Coffee", keywords: "morning drink break cafe" },
      { emoji: "🍵", label: "Tea", keywords: "drink calm break" },
      { emoji: "🍕", label: "Pizza", keywords: "food lunch party" },
      { emoji: "🍎", label: "Apple", keywords: "food health fruit" },
      { emoji: "🎵", label: "Music", keywords: "song audio playlist" },
      { emoji: "🎧", label: "Headphones", keywords: "music focus listen" },
      { emoji: "🎮", label: "Gamepad", keywords: "game play fun" },
      { emoji: "🏃", label: "Runner", keywords: "fitness exercise run" },
      { emoji: "🧘", label: "Meditation", keywords: "calm wellness yoga" },
    ],
  },
  {
    id: "places",
    label: "Places & travel",
    icon: Compass,
    items: [
      { emoji: "🏠", label: "House", keywords: "home base main" },
      { emoji: "🏡", label: "Home garden", keywords: "house life" },
      { emoji: "🏢", label: "Office", keywords: "building work company" },
      { emoji: "🏫", label: "School", keywords: "study class campus learn" },
      { emoji: "🏛️", label: "Classical building", keywords: "museum bank" },
      { emoji: "🏗️", label: "Building site", keywords: "architecture build" },
      { emoji: "🧭", label: "Compass", keywords: "guide direction explore" },
      { emoji: "🗺️", label: "World map", keywords: "travel plan guide" },
      { emoji: "⛰️", label: "Mountain", keywords: "hike climb goal peak" },
      { emoji: "🏝️", label: "Island", keywords: "vacation beach holiday" },
      { emoji: "✈️", label: "Airplane", keywords: "flight travel trip" },
      { emoji: "🚗", label: "Car", keywords: "drive commute road" },
      { emoji: "🚆", label: "Train", keywords: "commute rail travel" },
      { emoji: "🚲", label: "Bicycle", keywords: "bike ride commute" },
      { emoji: "🛸", label: "UFO", keywords: "space sci-fi fun" },
      { emoji: "🌍", label: "Earth", keywords: "world global planet" },
    ],
  },
  {
    id: "people",
    label: "People & mood",
    icon: Smiley,
    items: [
      { emoji: "👋", label: "Wave", keywords: "hello welcome hi" },
      { emoji: "🤝", label: "Handshake", keywords: "deal partner agree" },
      { emoji: "🙌", label: "Raised hands", keywords: "celebrate team praise" },
      { emoji: "👏", label: "Clap", keywords: "applause kudos bravo" },
      { emoji: "👍", label: "Thumbs up", keywords: "approve good ok" },
      { emoji: "❤️", label: "Heart", keywords: "love favorite care" },
      { emoji: "💜", label: "Purple heart", keywords: "love loomu brand" },
      { emoji: "💙", label: "Blue heart", keywords: "love trust" },
      { emoji: "💚", label: "Green heart", keywords: "love growth" },
      { emoji: "🧡", label: "Orange heart", keywords: "love warm" },
      { emoji: "😊", label: "Smile", keywords: "happy mood glad" },
      { emoji: "🤩", label: "Star eyes", keywords: "excited awesome" },
      { emoji: "🤔", label: "Thinking", keywords: "wonder question ponder" },
      { emoji: "😎", label: "Cool", keywords: "sunglasses chill" },
      { emoji: "👥", label: "People", keywords: "team group users members" },
      { emoji: "🗣️", label: "Speaking", keywords: "talk speech meeting" },
      { emoji: "👀", label: "Eyes", keywords: "look review watch" },
      { emoji: "🎁", label: "Gift", keywords: "present bonus surprise" },
    ],
  },
  {
    id: "symbols",
    label: "Colors & marks",
    icon: Shapes,
    items: [
      { emoji: "🟣", label: "Purple circle", keywords: "dot status color" },
      { emoji: "🔵", label: "Blue circle", keywords: "dot status color" },
      { emoji: "🟢", label: "Green circle", keywords: "dot status done" },
      { emoji: "🟡", label: "Yellow circle", keywords: "dot status wip" },
      { emoji: "🟠", label: "Orange circle", keywords: "dot status color" },
      { emoji: "🔴", label: "Red circle", keywords: "dot status urgent" },
      { emoji: "⚫", label: "Black circle", keywords: "dot dark color" },
      { emoji: "⚪", label: "White circle", keywords: "dot light color" },
      { emoji: "1️⃣", label: "One", keywords: "number first step" },
      { emoji: "2️⃣", label: "Two", keywords: "number second step" },
      { emoji: "3️⃣", label: "Three", keywords: "number third step" },
      { emoji: "4️⃣", label: "Four", keywords: "number fourth step" },
      { emoji: "♾️", label: "Infinity", keywords: "loop endless forever" },
      { emoji: "➕", label: "Plus", keywords: "add new" },
      { emoji: "➡️", label: "Right arrow", keywords: "next forward" },
      { emoji: "🔄", label: "Refresh", keywords: "sync repeat cycle" },
    ],
  },
];

const ALL_EMOJIS: EmojiOption[] = EMOJI_CATEGORIES.flatMap((c) => c.items);

export function PageIconPicker({
  icon,
  canEdit,
  pending,
  onSelect,
}: {
  icon: string | null;
  canEdit: boolean;
  pending: boolean;
  onSelect: (icon: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>(
    EMOJI_CATEGORIES[0].id
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const filteredCategories = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return EMOJI_CATEGORIES;

    return EMOJI_CATEGORIES.map((category) => ({
      ...category,
      items: category.items.filter(
        (option) =>
          option.label.toLowerCase().includes(normalized) ||
          option.keywords?.toLowerCase().includes(normalized) ||
          category.label.toLowerCase().includes(normalized)
      ),
    })).filter((category) => category.items.length > 0);
  }, [query]);

  const totalMatches = useMemo(
    () =>
      filteredCategories.reduce(
        (sum, category) => sum + category.items.length,
        0
      ),
    [filteredCategories]
  );

  if (!canEdit) {
    if (!icon) return null;
    return (
      <span className="flex size-11 shrink-0 items-center justify-center text-[38px] leading-none">
        <span aria-hidden="true">{icon}</span>
        <span className="sr-only">Page icon</span>
      </span>
    );
  }

  function select(nextIcon: string | null) {
    setOpen(false);
    setQuery("");
    setHoveredLabel(null);
    onSelect(nextIcon);
  }

  function handleRandom() {
    const candidates =
      ALL_EMOJIS.length > 1
        ? ALL_EMOJIS.filter((item) => item.emoji !== icon)
        : ALL_EMOJIS;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (pick) select(pick.emoji);
  }

  function jumpToCategory(categoryId: string) {
    setActiveCategory(categoryId);
    const container = scrollRef.current;
    const section = sectionRefs.current[categoryId];
    if (container && section) {
      container.scrollTo({
        top: Math.max(0, section.offsetTop - 8),
        behavior: "smooth",
      });
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setQuery("");
          setHoveredLabel(null);
        }
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={icon ? "Change page icon" : "Add page icon"}
            className={cn(
              "group flex shrink-0 cursor-pointer items-center justify-center rounded-lg transition-[background-color,color,transform] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none active:scale-95 disabled:pointer-events-none disabled:opacity-50",
              icon
                ? "size-12 text-[40px] leading-none hover:bg-muted/80"
                : "h-7 gap-1.5 px-2 text-xs text-muted-foreground/75 hover:bg-muted/80 hover:text-foreground"
            )}
            disabled={pending}
          />
        }
      >
        {icon ? (
          <span aria-hidden="true">{icon}</span>
        ) : (
          <>
            <Smiley className="size-3.5" aria-hidden="true" />
            <span className="transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:opacity-65">
              Add icon
            </span>
          </>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-[min(352px,calc(100vw-24px))] gap-0 overflow-hidden rounded-2xl border border-border/80 bg-popover/98 p-0 shadow-2xl ring-0 backdrop-blur-md"
      >
        {/* Search & quick actions header */}
        <div className="flex items-center gap-1.5 border-b border-border/60 px-3 py-2.5">
          <div className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-xl border border-border/60 bg-muted/45 px-2.5 transition-[background-color,border-color] duration-150 focus-within:border-foreground/20 focus-within:bg-background">
            <MagnifyingGlass className="size-3.5 shrink-0 text-muted-foreground/75" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search icons…"
              aria-label="Search icons"
              className="h-full w-full bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground/65 outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label="Random icon"
                  onClick={handleRandom}
                  className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted/80 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-92"
                />
              }
            >
              <Shuffle className="size-4" />
            </TooltipTrigger>
            <TooltipContent side="top">Random icon</TooltipContent>
          </Tooltip>

          {icon && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    aria-label="Remove icon"
                    onClick={() => select(null)}
                    className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-destructive/12 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-92"
                  />
                }
              >
                <Trash className="size-4" />
              </TooltipTrigger>
              <TooltipContent side="top">Remove icon</TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* Scrollable categorized emoji grid */}
        <div
          ref={scrollRef}
          onMouseLeave={() => setHoveredLabel(null)}
          onScroll={() => {
            if (query.trim()) return;
            const container = scrollRef.current;
            if (!container) return;
            const scrollTop = container.scrollTop + 28;
            let current = EMOJI_CATEGORIES[0].id;
            for (const category of EMOJI_CATEGORIES) {
              const el = sectionRefs.current[category.id];
              if (el && el.offsetTop <= scrollTop) {
                current = category.id;
              }
            }
            setActiveCategory(current);
          }}
          className="relative max-h-[296px] overflow-y-auto px-3 pb-3"
        >
          {totalMatches === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 py-14 text-center">
              <span className="mb-1 flex size-10 items-center justify-center rounded-2xl border border-border/70 bg-muted/45 text-muted-foreground">
                <MagnifyingGlass className="size-4" />
              </span>
              <p className="text-[13px] font-medium text-foreground">
                No icons found
              </p>
              <p className="text-[12px] text-muted-foreground">
                Try &ldquo;doc&rdquo;, &ldquo;bug&rdquo;, or &ldquo;star&rdquo;
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredCategories.map((category) => (
                <section
                  key={category.id}
                  ref={(el) => {
                    sectionRefs.current[category.id] = el;
                  }}
                >
                  <div className="sticky top-0 z-10 -mx-1 bg-popover/95 px-1 pt-2.5 pb-1.5 backdrop-blur-xs">
                    <h3 className="px-1 text-[10.5px] font-medium tracking-wider text-muted-foreground/75 uppercase">
                      {category.label}
                    </h3>
                  </div>
                  <div
                    role="group"
                    aria-label={category.label}
                    className="grid grid-cols-8 gap-1"
                  >
                    {category.items.map((option) => {
                      const isSelected = option.emoji === icon;
                      return (
                        <button
                          key={`${category.id}-${option.label}`}
                          type="button"
                          aria-label={option.label}
                          aria-pressed={isSelected}
                          title={option.label}
                          onMouseEnter={() => setHoveredLabel(option.label)}
                          onFocus={() => setHoveredLabel(option.label)}
                          onClick={() => select(option.emoji)}
                          className={cn(
                            "flex aspect-square w-full cursor-pointer items-center justify-center rounded-lg text-[19px] leading-none transition-[background-color,transform] duration-120 ease-out hover:scale-110 hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-95",
                            isSelected &&
                              "bg-primary/12 ring-1 ring-primary/40 hover:bg-primary/18"
                          )}
                        >
                          <span aria-hidden="true">{option.emoji}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Footer: category jump bar + live hover label */}
        <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-2.5 py-1.5">
          {query.trim() ? (
            <div className="flex h-7 w-full items-center justify-between px-1 text-[11.5px] text-muted-foreground">
              <span className="truncate font-medium text-foreground/85">
                {hoveredLabel ?? "Search results"}
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground/75">
                {totalMatches} {totalMatches === 1 ? "icon" : "icons"}
              </span>
            </div>
          ) : (
            <div className="flex w-full items-center gap-0.5">
              {EMOJI_CATEGORIES.map((category) => {
                const Icon = category.icon;
                const active = activeCategory === category.id;
                return (
                  <Tooltip key={category.id}>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          aria-label={`Jump to ${category.label}`}
                          onClick={() => jumpToCategory(category.id)}
                          className={cn(
                            "flex h-7 flex-1 cursor-pointer items-center justify-center rounded-lg transition-[background-color,color,transform] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-95",
                            active
                              ? "bg-background text-foreground shadow-xs"
                              : "text-muted-foreground/85 hover:bg-muted/60 hover:text-foreground"
                          )}
                        />
                      }
                    >
                      <Icon
                        className="size-3.5"
                        weight={active ? "fill" : "regular"}
                      />
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      {category.label}
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
