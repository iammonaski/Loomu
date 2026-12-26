import {
  ChatCircle,
  Check,
  MagnifyingGlass,
  Plus,
} from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { presencePalette, presenceTextColor } from "@/domain/colors";

const people = [
  { name: "Amara", initials: "AO", color: presencePalette[0] },
  { name: "Chidi", initials: "CE", color: presencePalette[2] },
  { name: "Tobi", initials: "TA", color: presencePalette[4] },
] as const;

interface MockTreeItem {
  label: string;
  icon: string;
  active?: boolean;
  presence?: string;
  children?: MockTreeItem[];
}

const tree: MockTreeItem[] = [
  {
    label: "Product",
    icon: "📂",
    children: [
      {
        label: "Launch notes",
        icon: "📝",
        active: true,
        presence: people[1].color,
      },
      { label: "Q3 roadmap", icon: "🗺️", presence: people[0].color },
      { label: "Meeting notes", icon: "📌" },
    ],
  },
  {
    label: "Engineering",
    icon: "⚙️",
    children: [
      { label: "Sync protocol", icon: "📄" },
      { label: "Offline guide", icon: "📄" },
    ],
  },
];

const checklist = [
  { label: "Draft the launch post", done: true },
  { label: "Review the onboarding flow", done: false },
  { label: "Share invite link with the team", done: false },
];

function Cursor({ name, color }: { name: string; color: string }) {
  return (
    <span className="relative ml-0.5 inline-block align-baseline">
      <span
        className="inline-block h-[1.05em] w-0.5 translate-y-[0.15em] rounded-full"
        style={{ backgroundColor: color }}
      />
      <span
        className="absolute -top-5 left-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none"
        style={{ backgroundColor: color, color: presenceTextColor(color) }}
      >
        {name}
      </span>
    </span>
  );
}

function TreeItem({
  item,
  nested = false,
}: {
  item: MockTreeItem;
  nested?: boolean;
}) {
  return (
    <li>
      <div
        className={cn(
          "flex h-7 items-center gap-2 rounded-lg px-2 text-xs",
          nested && "pl-5",
          item.active
            ? "bg-muted font-medium text-foreground"
            : "text-muted-foreground"
        )}
      >
        <span aria-hidden="true" className="text-[11px]">
          {item.icon}
        </span>
        <span className="truncate">{item.label}</span>
        {item.presence && (
          <span
            className="ml-auto size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: item.presence }}
          />
        )}
      </div>
      {item.children && (
        <ul className="mt-0.5 space-y-0.5">
          {item.children.map((child) => (
            <TreeItem key={child.label} item={child} nested />
          ))}
        </ul>
      )}
    </li>
  );
}

export function ProductMockup() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-card text-left"
    >
      <div className="flex min-h-[380px] sm:min-h-[440px]">
        <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-sidebar p-3 md:flex">
          <div className="flex items-center gap-2 rounded-lg px-2 py-1.5">
            <span className="flex size-5 items-center justify-center rounded-md bg-primary text-[10px] font-medium text-primary-foreground">
              S
            </span>
            <span className="text-xs font-medium text-foreground">
              Acme Product
            </span>
          </div>

          <div className="mt-2 flex h-7 items-center gap-2 rounded-lg border border-border bg-background px-2 text-[11px] text-muted-foreground">
            <MagnifyingGlass className="size-3" />
            <span>Quick find</span>
            <kbd className="ml-auto rounded border border-border px-1 font-mono text-[9px]">
              ⌘K
            </kbd>
          </div>

          <ul className="mt-3 flex-1 space-y-0.5">
            {tree.map((item) => (
              <TreeItem key={item.label} item={item} />
            ))}
          </ul>

          <div className="flex h-7 items-center gap-2 rounded-lg px-2 text-xs text-muted-foreground">
            <Plus className="size-3" />
            <span>New page</span>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-11 items-center justify-between gap-3 border-b border-border px-4">
            <p className="truncate text-xs text-muted-foreground">
              Product <span className="px-1 text-border">/</span>{" "}
              <span className="text-foreground">Launch notes</span>
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden -space-x-1.5 sm:flex">
                {people.map((person) => (
                  <span
                    key={person.name}
                    className="flex size-6 items-center justify-center rounded-full text-[10px] font-medium ring-2 ring-card"
                    style={{
                      backgroundColor: person.color,
                      color: presenceTextColor(person.color),
                    }}
                  >
                    {person.initials}
                  </span>
                ))}
              </div>
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-border bg-background px-2 text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-success" />
                Connected
              </span>
              <span className="hidden h-6 items-center gap-1 rounded-full border border-border bg-background px-2 text-[11px] text-muted-foreground sm:inline-flex">
                <ChatCircle className="size-3" />1
              </span>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_220px]">
            <div className="p-5 sm:p-8">
              <div className="mx-auto w-full max-w-lg">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">📝</span>
                  <span className="text-xl font-medium tracking-tight sm:text-2xl">
                    Launch notes
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Updated by Amara · 2m ago
                </p>

                <div className="mt-6 space-y-4 text-[13px] leading-relaxed sm:text-sm">
                  <p className="font-medium text-foreground">
                    What we&apos;re shipping
                  </p>

                  <p className="text-foreground/80">
                    The collaborative editor is ready for the whole team. Open
                    any page and edit together with changes landing as you type
                    <Cursor name={people[1].name} color={people[1].color} />
                  </p>

                  <ul className="space-y-2">
                    {checklist.map((item) => (
                      <li
                        key={item.label}
                        className="flex items-center gap-2.5"
                      >
                        <span
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center rounded-md border",
                            item.done
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border"
                          )}
                        >
                          {item.done && <Check className="size-2.5" />}
                        </span>
                        <span
                          className={cn(
                            item.done
                              ? "text-muted-foreground line-through"
                              : "text-foreground/85"
                          )}
                        >
                          {item.label}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <p className="text-foreground/80">
                    Keep the interface quiet:{" "}
                    <span
                      className="rounded px-1 py-0.5"
                      style={{ backgroundColor: `${people[0].color}24` }}
                    >
                      the page is the focus
                    </span>
                    <Cursor name={people[0].name} color={people[0].color} />
                  </p>
                </div>
              </div>
            </div>

            <div className="hidden border-l border-border bg-muted/20 p-4 lg:flex lg:flex-col lg:gap-3">
              <p className="text-[11px] font-medium text-muted-foreground">
                Comments
              </p>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="border-l-2 border-primary/50 pl-2 text-[11px] text-muted-foreground">
                  &ldquo;the page is the focus&rdquo;
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <span
                    className="flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-medium"
                    style={{
                      backgroundColor: people[2].color,
                      color: presenceTextColor(people[2].color),
                    }}
                  >
                    {people[2].initials}
                  </span>
                  <span className="text-[11px] font-medium text-foreground">
                    Tobi
                  </span>
                  <span className="ml-auto text-[10px] text-muted-foreground">
                    now
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  Matches the new sidebar density nicely. Ready to ship.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
