"use client";

import { useState } from "react";
import type { BlockNoteEditor } from "@blocknote/core";
import {
  Check,
  CircleNotch,
  Copy,
  Export,
  FileDoc,
  FileHtml,
  FileMd,
  FilePdf,
  FileTxt,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import {
  copyPageAsMarkdown,
  EXPORT_FORMATS,
  exportPage,
  type ExportFormat,
} from "@/client/export-page";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const FORMAT_ICONS: Record<ExportFormat, typeof FileMd> = {
  md: FileMd,
  html: FileHtml,
  txt: FileTxt,
  docx: FileDoc,
  pdf: FilePdf,
};

/**
 * "Export as" menu in the page top bar. Exports from the live editor, so the
 * file reflects the page exactly as it is on screen (including edits not yet
 * persisted or made offline).
 */
export function ExportMenu({
  editor,
  title,
}: {
  editor: BlockNoteEditor | null;
  title: string;
}) {
  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);
  const [copied, setCopied] = useState(false);
  const disabled = editor === null || busyFormat !== null;

  async function handleExport(format: ExportFormat) {
    if (!editor || busyFormat) return;
    setBusyFormat(format);
    try {
      await exportPage(editor, title, format);
      toast.success(`Exported ${title.trim() || "Untitled"}.${format}`);
    } catch (error) {
      console.error("[export] failed to export page", error);
      toast.error("Couldn't export that page. Try again");
    } finally {
      setBusyFormat(null);
    }
  }

  async function handleCopyMarkdown() {
    if (!editor) return;
    try {
      await copyPageAsMarkdown(editor, title);
      setCopied(true);
      toast.success("Copied as Markdown");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy the page. Try again");
    }
  }

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Export page"
                  disabled={disabled}
                  className="size-7 rounded-lg text-muted-foreground hover:bg-muted/80 hover:text-foreground data-[popup-open]:bg-muted data-[popup-open]:text-foreground"
                />
              }
            >
              {busyFormat !== null ? (
                <CircleNotch className="size-4 animate-spin" />
              ) : (
                <Export className="size-4" />
              )}
            </DropdownMenuTrigger>
          }
        />
        <TooltipContent side="bottom">Export page</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Export as</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuItem
          disabled={disabled}
          onClick={() => void handleCopyMarkdown()}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          Copy as Markdown
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {EXPORT_FORMATS.map((meta) => {
            const Icon = FORMAT_ICONS[meta.format];
            return (
              <DropdownMenuItem
                key={meta.format}
                disabled={disabled}
                onClick={() => void handleExport(meta.format)}
              >
                {busyFormat === meta.format ? (
                  <CircleNotch className="size-4 animate-spin" />
                ) : (
                  <Icon className="size-4" />
                )}
                {meta.label}
                <DropdownMenuShortcut className="font-mono text-[11px]">
                  .{meta.extension}
                </DropdownMenuShortcut>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Submenu version of ExportMenu for embedding inside the page's "More actions"
 * menu so the top bar stays uncluttered.
 */
export function ExportSubMenu({
  editor,
  title,
}: {
  editor: BlockNoteEditor | null;
  title: string;
}) {
  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);
  const [copied, setCopied] = useState(false);
  const disabled = editor === null || busyFormat !== null;

  async function handleExport(format: ExportFormat) {
    if (!editor || busyFormat) return;
    setBusyFormat(format);
    try {
      await exportPage(editor, title, format);
      toast.success(`Exported ${title.trim() || "Untitled"}.${format}`);
    } catch (error) {
      console.error("[export] failed to export page", error);
      toast.error("Couldn't export that page. Try again");
    } finally {
      setBusyFormat(null);
    }
  }

  async function handleCopyMarkdown() {
    if (!editor) return;
    try {
      await copyPageAsMarkdown(editor, title);
      setCopied(true);
      toast.success("Copied as Markdown");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy the page. Try again");
    }
  }

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger disabled={editor === null}>
        {busyFormat !== null ? (
          <CircleNotch className="size-4 animate-spin" />
        ) : (
          <Export className="size-4" />
        )}
        Export page
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-52">
        <DropdownMenuItem
          disabled={disabled}
          onClick={() => void handleCopyMarkdown()}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          Copy as Markdown
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {EXPORT_FORMATS.map((meta) => {
            const Icon = FORMAT_ICONS[meta.format];
            return (
              <DropdownMenuItem
                key={meta.format}
                disabled={disabled}
                onClick={() => void handleExport(meta.format)}
              >
                {busyFormat === meta.format ? (
                  <CircleNotch className="size-4 animate-spin" />
                ) : (
                  <Icon className="size-4" />
                )}
                {meta.label}
                <DropdownMenuShortcut className="font-mono text-[11px]">
                  .{meta.extension}
                </DropdownMenuShortcut>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
