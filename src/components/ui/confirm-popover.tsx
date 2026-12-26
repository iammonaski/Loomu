"use client";

import {
  useCallback,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { CircleNotch, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface ConfirmPopoverProps {
  /** Title shown at the top of the confirmation card. */
  title: string;
  /** Short explanation of what the action will do. */
  description?: ReactNode;
  /** Label for the confirming button. Defaults to "Confirm". */
  confirmLabel?: string;
  /** Label for the cancel button. Defaults to "Cancel". */
  cancelLabel?: string;
  /** Icon rendered in the warning badge. Defaults to a warning circle. */
  icon?: ReactNode;
  /**
   * Runs when the person confirms. The popover stays open while the promise is
   * pending, closes when it resolves, and stays open if it rejects so the
   * caller can surface the error and the person can retry.
   */
  onConfirm: () => void | Promise<void>;
  /**
   * Element that opens the confirmation. When omitted, control the popover
   * with `open` / `onOpenChange` and position it with `anchor`.
   */
  trigger?: ReactElement;
  /** Element the popover is positioned against in controlled mode. */
  anchor?: Element | null;
  /** Controlled open state. Leave undefined for uncontrolled usage. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  /** Keep the popover this many pixels away from the viewport edges. */
  collisionPadding?: number;
  className?: string;
}

/**
 * Reusable confirmation popover for destructive or non-reversible actions.
 * The mutation only runs after the person presses the confirm button, and the
 * confirm button shows a spinner while `onConfirm` is pending. The popover is
 * modal: outside interaction and Escape are blocked until the request settles.
 */
export function ConfirmPopover({
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  icon,
  onConfirm,
  trigger,
  anchor,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  side = "bottom",
  align = "end",
  sideOffset = 8,
  collisionPadding = 12,
  className,
}: ConfirmPopoverProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (controlledOpen === undefined) setUncontrolledOpen(nextOpen);
      controlledOnOpenChange?.(nextOpen);
    },
    [controlledOpen, controlledOnOpenChange]
  );
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  async function handleConfirm() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      // The caller surfaces the error; keep the popover open for a retry.
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        // Keep the popover open while the mutation is in flight so the spinner
        // stays visible until the request settles.
        if (!nextOpen && pendingRef.current) {
          eventDetails.cancel();
          return;
        }
        setOpen(nextOpen);
      }}
      modal
    >
      {trigger && <PopoverTrigger render={trigger} />}
      <PopoverContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        anchor={anchor}
        className={cn("w-80 gap-3 rounded-2xl p-4 shadow-xl", className)}
      >
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            {icon ?? <WarningCircle className="size-[18px]" weight="fill" />}
          </span>
          <PopoverHeader className="min-w-0 gap-1 pt-0.5">
            <PopoverTitle className="text-sm font-medium">{title}</PopoverTitle>
            {description && (
              <PopoverDescription className="text-xs leading-relaxed">
                {description}
              </PopoverDescription>
            )}
          </PopoverHeader>
        </div>
        <div className="flex items-center justify-end gap-2">
          <PopoverClose
            disabled={pending}
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-full px-3"
              />
            }
          >
            {cancelLabel}
          </PopoverClose>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => void handleConfirm()}
            disabled={pending}
            className="h-8 rounded-full px-3"
          >
            {pending && <CircleNotch className="size-3.5 animate-spin" />}
            {confirmLabel}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
