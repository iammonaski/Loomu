"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowClockwise,
  Lock,
} from "@phosphor-icons/react/dist/ssr";

const subscribeNoop = () => () => {};
const getClientOrigin = () => `${window.location.origin}/`;
const getServerOrigin = () => "/";

export function ProductMockup() {
  const address = useSyncExternalStore(
    subscribeNoop,
    getClientOrigin,
    getServerOrigin
  );

  return (
    <div className="mx-auto w-full max-w-5xl rounded-[1.5rem] border border-border/80 bg-muted/40 p-1.5 text-left sm:p-2">
      <div className="overflow-hidden rounded-[calc(1.5rem-0.5rem)] border border-border bg-card shadow-sm">
        {/* Mock browser chrome */}
        <div className="flex h-10 items-center gap-3 border-b border-border/80 bg-muted/45 px-3 sm:h-11 sm:px-4">
          {/* Window controls */}
          <div
            className="flex shrink-0 items-center gap-1.5"
            aria-hidden="true"
          >
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
          </div>

          {/* Nav buttons (desktop) */}
          <div
            className="hidden shrink-0 items-center gap-1 text-muted-foreground/60 sm:flex"
            aria-hidden="true"
          >
            <ArrowLeft className="size-3.5" />
            <ArrowRight className="size-3.5" />
            <ArrowClockwise className="ml-0.5 size-3.5" />
          </div>

          {/* Address bar */}
          <div className="mx-auto flex h-6 min-w-0 max-w-md flex-1 items-center justify-center gap-1.5 rounded-md border border-border/80 bg-background px-2.5 text-[11px] text-muted-foreground sm:h-7 sm:rounded-lg sm:text-xs">
            <Lock
              className="size-3 shrink-0 text-muted-foreground/70"
              aria-hidden="true"
            />
            <span className="truncate font-mono">{address}</span>
          </div>

          {/* Spacer to keep address bar visually centered */}
          <div className="hidden w-12 shrink-0 sm:block" aria-hidden="true" />
        </div>

        {/* Product screenshot */}
        <div className="relative aspect-video w-full overflow-hidden bg-background">
          <Image
            src="/landing/product-preview.png"
            alt="Loomu workspace showing a nested page tree, collaborative document editor with a table and outline, live presence indicators, and the Koda AI sidebar"
            width={1920}
            height={1080}
            priority
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1024px"
            className="block h-full w-full object-cover object-top"
          />
        </div>
      </div>
    </div>
  );
}
