"use client";

import { useRef } from "react";
import { Phone, PhoneCall } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ConfirmCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  otherCount: number;
  onConfirm: () => void;
}

/**
 * Confirmation modal shown before starting or joining a workspace voice call
 * so the user explicitly opts in before their microphone turns on.
 */
export function ConfirmCallDialog({
  open,
  onOpenChange,
  otherCount,
  onConfirm,
}: ConfirmCallDialogProps) {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const joiningExisting = otherCount > 0;
  const title = joiningExisting ? "Join voice call?" : "Start voice call?";
  const description = joiningExisting
    ? `${otherCount === 1 ? "1 person is" : `${otherCount} people are`} in this call. Your microphone will turn on when you join.`
    : "Your microphone will turn on. Editors and owners in this workspace can join.";
  const confirmLabel = joiningExisting ? "Join call" : "Start call";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        initialFocus={titleRef}
        className="gap-0 overflow-hidden p-0 sm:max-w-[400px]"
      >
        <div className="flex items-start gap-3.5 p-5 sm:p-6">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-inset ring-primary/25">
            {joiningExisting ? (
              <PhoneCall className="size-5" />
            ) : (
              <Phone className="size-5" />
            )}
          </span>
          <DialogHeader className="min-w-0 gap-1.5 pr-8">
            <DialogTitle
              ref={titleRef}
              tabIndex={-1}
              className="text-base font-medium tracking-tight outline-none"
            >
              {title}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </DialogDescription>
          </DialogHeader>
        </div>
        <DialogFooter className="m-0 rounded-none border-t border-border/70 bg-muted/30 px-5 py-3.5 sm:px-6">
          <DialogClose
            render={
              <Button variant="ghost" className="h-9 rounded-full px-4">
                Cancel
              </Button>
            }
          />
          <Button onClick={onConfirm} className="h-9 gap-1.5 rounded-full px-4">
            {joiningExisting ? (
              <PhoneCall className="size-4" />
            ) : (
              <Phone className="size-4" />
            )}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
