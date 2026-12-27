"use client";

import type { PartialBlock } from "@blocknote/core";
import { SideMenuExtension } from "@blocknote/core/extensions";
import {
  AddBlockButton,
  BlockColorsItem,
  DragHandleButton,
  DragHandleMenu,
  RemoveBlockItem,
  SideMenu,
  TableColumnHeaderItem,
  TableRowHeaderItem,
  useBlockNoteEditor,
  useComponentsContext,
  useExtensionState,
  usePortalElement,
} from "@blocknote/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowsLeftRight,
  Check,
  CheckSquare,
  Code,
  Copy,
  CopySimple,
  ListBullets,
  ListNumbers,
  Palette,
  Quotes,
  Rows,
  TextHOne,
  TextHThree,
  TextHTwo,
  TextT,
  Trash,
  CaretRight,
  Columns,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import {
  canTurnIntoBlock,
  extractBlockPlainText,
  isCurrentTurnIntoOption,
  stripIdsForDuplicate,
  TURN_INTO_OPTIONS,
  type TurnIntoOption,
} from "@/components/editor/block-actions";

const TURN_INTO_ICONS: Record<string, typeof TextT> = {
  paragraph: TextT,
  "heading-1": TextHOne,
  "heading-2": TextHTwo,
  "heading-3": TextHThree,
  bulletListItem: ListBullets,
  numberedListItem: ListNumbers,
  checkListItem: CheckSquare,
  toggleListItem: CaretRight,
  quote: Quotes,
  codeBlock: Code,
};

function DuplicateBlockItem() {
  const Components = useComponentsContext()!;
  const editor = useBlockNoteEditor();
  const block = useExtensionState(SideMenuExtension, {
    editor,
    selector: (state) => (state ? editor.getBlock(state.blockId) : undefined),
  });

  if (!block) return null;

  return (
    <Components.Generic.Menu.Item
      className="bn-menu-item"
      icon={<CopySimple className="size-4" />}
      onClick={() => {
        const current = editor.getBlock(block.id);
        if (!current) return;
        const copy = stripIdsForDuplicate(
          current as unknown as Parameters<typeof stripIdsForDuplicate>[0]
        );
        const inserted = editor.insertBlocks(
          [copy as unknown as PartialBlock],
          current,
          "after"
        )[0];
        if (inserted) {
          editor.setTextCursorPosition(inserted, "end");
          editor.focus();
        }
      }}
    >
      Duplicate
    </Components.Generic.Menu.Item>
  );
}

function CopyBlockTextItem() {
  const Components = useComponentsContext()!;
  const editor = useBlockNoteEditor();
  const block = useExtensionState(SideMenuExtension, {
    editor,
    selector: (state) => (state ? editor.getBlock(state.blockId) : undefined),
  });

  if (!block) return null;

  const text = extractBlockPlainText(
    block as unknown as Parameters<typeof extractBlockPlainText>[0]
  );

  if (!text) return null;

  return (
    <Components.Generic.Menu.Item
      className="bn-menu-item"
      icon={<Copy className="size-4" />}
      onClick={() => {
        void navigator.clipboard
          .writeText(text)
          .then(() => toast.success("Block copied"))
          .catch(() => toast.error("Couldn't copy that block"));
      }}
    >
      Copy text
    </Components.Generic.Menu.Item>
  );
}

function MoveBlockItems() {
  const Components = useComponentsContext()!;
  const editor = useBlockNoteEditor();
  const block = useExtensionState(SideMenuExtension, {
    editor,
    selector: (state) => (state ? editor.getBlock(state.blockId) : undefined),
  });

  if (!block) return null;

  const canMoveUp = Boolean(editor.getPrevBlock(block.id));
  const canMoveDown = Boolean(editor.getNextBlock(block.id));

  return (
    <>
      <Components.Generic.Menu.Item
        className="bn-menu-item"
        disabled={!canMoveUp}
        icon={<ArrowUp className="size-4" />}
        onClick={() => {
          if (!canMoveUp) return;
          editor.moveBlocksUp(block.id);
          editor.focus();
        }}
      >
        Move up
      </Components.Generic.Menu.Item>
      <Components.Generic.Menu.Item
        className="bn-menu-item"
        disabled={!canMoveDown}
        icon={<ArrowDown className="size-4" />}
        onClick={() => {
          if (!canMoveDown) return;
          editor.moveBlocksDown(block.id);
          editor.focus();
        }}
      >
        Move down
      </Components.Generic.Menu.Item>
    </>
  );
}

function TurnIntoSubMenu() {
  const Components = useComponentsContext()!;
  const portalElement = usePortalElement();
  const editor = useBlockNoteEditor();
  const block = useExtensionState(SideMenuExtension, {
    editor,
    selector: (state) => (state ? editor.getBlock(state.blockId) : undefined),
  });

  if (!block || !canTurnIntoBlock(block.type)) {
    return null;
  }

  const currentLevel =
    block.type === "heading" &&
    "level" in (block.props as Record<string, unknown>)
      ? (block.props as { level?: unknown }).level
      : undefined;

  function applyTurnInto(option: TurnIntoOption) {
    if (!block) return;
    const current = editor.getBlock(block.id);
    if (!current) return;

    const update = option.props
      ? ({ type: option.type, props: option.props } as PartialBlock)
      : ({ type: option.type } as PartialBlock);

    editor.updateBlock(current.id, update);
    editor.setTextCursorPosition(current.id, "end");
    editor.focus();
  }

  return (
    <Components.Generic.Menu.Root
      sub={true}
      position="right"
      portalElement={portalElement}
    >
      <Components.Generic.Menu.Trigger sub={true}>
        <Components.Generic.Menu.Item
          className="bn-menu-item"
          subTrigger={true}
          icon={<ArrowsLeftRight className="size-4" />}
        >
          Turn into
        </Components.Generic.Menu.Item>
      </Components.Generic.Menu.Trigger>
      <Components.Generic.Menu.Dropdown
        sub={true}
        className="bn-menu-dropdown bn-turn-into-menu"
      >
        {TURN_INTO_OPTIONS.map((option) => {
          const Icon = TURN_INTO_ICONS[option.id] ?? TextT;
          const active = isCurrentTurnIntoOption(
            option,
            block.type,
            currentLevel
          );
          return (
            <Components.Generic.Menu.Item
              key={option.id}
              className="bn-menu-item"
              checked={active}
              icon={<Icon className="size-4" />}
              onClick={() => applyTurnInto(option)}
            >
              <span className="flex flex-1 items-center justify-between gap-2">
                <span>{option.label}</span>
                {active && <Check className="size-3.5 shrink-0 text-primary" />}
              </span>
            </Components.Generic.Menu.Item>
          );
        })}
      </Components.Generic.Menu.Dropdown>
    </Components.Generic.Menu.Root>
  );
}

/** Contextual block actions menu triggered from a block's drag handle. */
export function EditorDragHandleMenu() {
  const Components = useComponentsContext()!;

  return (
    <DragHandleMenu>
      <TurnIntoSubMenu />
      <DuplicateBlockItem />
      <CopyBlockTextItem />
      <Components.Generic.Menu.Divider />
      <MoveBlockItems />
      <BlockColorsItem>
        <span className="flex items-center gap-2">
          <Palette className="size-4" />
          Colors
        </span>
      </BlockColorsItem>
      <TableRowHeaderItem>
        <span className="flex items-center gap-2">
          <Rows className="size-4" />
          Header row
        </span>
      </TableRowHeaderItem>
      <TableColumnHeaderItem>
        <span className="flex items-center gap-2">
          <Columns className="size-4" />
          Header column
        </span>
      </TableColumnHeaderItem>
      <Components.Generic.Menu.Divider />
      <RemoveBlockItem>
        <span className="flex items-center gap-2">
          <Trash className="size-4" />
          Delete
        </span>
      </RemoveBlockItem>
    </DragHandleMenu>
  );
}

/** Refined hover side menu with add (+) and drag/actions handle. */
export function EditorSideMenu() {
  return (
    <SideMenu>
      <AddBlockButton />
      <DragHandleButton dragHandleMenu={EditorDragHandleMenu} />
    </SideMenu>
  );
}
