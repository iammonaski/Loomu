"use client";

import {
  AddCommentButton,
  BasicTextStyleButton,
  ColorStyleButton,
  CreateLinkButton,
  FormattingToolbar,
  NestBlockButton,
  TableCellMergeButton,
  UnnestBlockButton,
} from "@blocknote/react";

function ToolbarDivider() {
  return (
    <span
      aria-hidden="true"
      className="mx-0.5 h-4 w-px shrink-0 bg-border/80"
    />
  );
}

/**
 * Compact, contextual formatting toolbar shown when text is selected.
 * Keeps controls grouped logically without duplicating the slash menu's
 * block-type picker.
 */
export function EditorFormattingToolbar() {
  return (
    <FormattingToolbar>
      <BasicTextStyleButton basicTextStyle="bold" key="boldStyleButton" />
      <BasicTextStyleButton basicTextStyle="italic" key="italicStyleButton" />
      <BasicTextStyleButton
        basicTextStyle="underline"
        key="underlineStyleButton"
      />
      <BasicTextStyleButton basicTextStyle="strike" key="strikeStyleButton" />
      <BasicTextStyleButton basicTextStyle="code" key="codeStyleButton" />

      <ToolbarDivider />

      <ColorStyleButton key="colorStyleButton" />
      <CreateLinkButton key="createLinkButton" />

      <ToolbarDivider />

      <NestBlockButton key="nestBlockButton" />
      <UnnestBlockButton key="unnestBlockButton" />
      <TableCellMergeButton key="tableCellMergeButton" />

      <AddCommentButton key="addCommentButton" />
    </FormattingToolbar>
  );
}
