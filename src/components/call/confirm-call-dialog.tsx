"use client";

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
  const joiningExisting = otherCount > 0;
  const title = joiningExisting ? "Join voice call?" : "Start voice call?";
  const description = joiningExisting
    ? `${otherCount === 1 ? "1 person is" : `${otherCount} people are`} in this call. Your microphone will turn on when you join.`
    : "Your microphone will turn on and other editors and owners in this workspace will be able to join.";
  const confirmLabel = joiningExisting ? "Join call" : "Start call";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {joiningExisting ? (
              <PhoneCall className="size-[18px]" />
            ) : (
              <Phone className="size-[18px]" />
            )}
          </span>
          <DialogHeader className="min-w-0 gap-1 pt-0.5 pr-8">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
        </div>
        <DialogFooter>
          <DialogClose
            render={
              <Button variant="outline" size="sm" className="h-9 rounded-full">
                Cancel
              </Button>
            }
          />
          <Button
            size="sm"
            onClick={onConfirm}
            className="h-9 rounded-full gap-1.5"
          >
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
