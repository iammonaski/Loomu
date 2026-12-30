"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CheckCircle,
  CircleNotch,
  Info,
  Warning,
  XCircle,
} from "@phosphor-icons/react/dist/ssr";
import { useIsDesktop } from "@/client/use-is-desktop";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();
  const isDesktop = useIsDesktop();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position={isDesktop ? "bottom-center" : "top-center"}
      offset={{ bottom: 20 }}
      mobileOffset={{ top: 56, left: 16, right: 16 }}
      gap={8}
      visibleToasts={4}
      className="toaster group"
      icons={{
        success: (
          <span className="flex size-6 items-center justify-center rounded-full bg-success/14 text-success">
            <CheckCircle className="size-4" weight="fill" />
          </span>
        ),
        info: (
          <span className="flex size-6 items-center justify-center rounded-full bg-primary/14 text-primary">
            <Info className="size-4" weight="fill" />
          </span>
        ),
        warning: (
          <span className="flex size-6 items-center justify-center rounded-full bg-warning/14 text-warning">
            <Warning className="size-4" weight="fill" />
          </span>
        ),
        error: (
          <span className="flex size-6 items-center justify-center rounded-full bg-destructive/14 text-destructive">
            <XCircle className="size-4" weight="fill" />
          </span>
        ),
        loading: (
          <span className="flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <CircleNotch className="size-4 animate-spin" />
          </span>
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "1rem",
          "--width": "fit-content",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast loomu-toast",
          title: "loomu-toast-title",
          description: "loomu-toast-description",
          icon: "loomu-toast-icon",
          actionButton: "loomu-toast-action",
          cancelButton: "loomu-toast-cancel",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
