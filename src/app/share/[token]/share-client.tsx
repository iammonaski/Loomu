"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ArrowSquareOut, FileX, Globe } from "@phosphor-icons/react/dist/ssr";
import { createCollabProvider, type CollabConnection } from "@/client/collab";
import { LoomBadge } from "@/components/brand/loom-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { pageDocumentName } from "@/shared/documents";

function EditorLinesSkeleton() {
  return (
    <div className="space-y-3 pt-1" aria-hidden="true">
      <Skeleton className="h-4 w-full rounded-lg" />
      <Skeleton className="h-4 w-11/12 rounded-lg" />
      <Skeleton className="h-4 w-4/5 rounded-lg" />
    </div>
  );
}

const PublicEditor = dynamic(
  () =>
    import("@/components/editor/public-editor").then((mod) => mod.PublicEditor),
  {
    ssr: false,
    loading: () => <EditorLinesSkeleton />,
  }
);

interface PublicPageData {
  id: string;
  title: string;
  icon: string | null;
  updatedAt: string;
}

type ConnectionStatus = "connecting" | "connected" | "offline";

export function SharePageClient({ page }: { page: PublicPageData }) {
  const [connection, setConnection] = useState<
    (CollabConnection & { key: string }) | null
  >(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    let destroyConnection: (() => void) | null = null;

    void (async () => {
      const Y = await import("yjs");
      if (!active) return;

      const doc = new Y.Doc();
      const provider = await createCollabProvider(
        pageDocumentName(page.id),
        doc,
        {
          onTerminalClose: () => {
            if (active) setUnavailable(true);
          },
        }
      );
      if (!active) {
        provider.destroy();
        doc.destroy();
        return;
      }

      const handleStatus = ({ status: next }: { status: string }) => {
        if (!active) return;
        if (next === "connected") setStatus("connected");
        else if (next === "connecting") setStatus("connecting");
        else setStatus("offline");
      };

      provider.on("status", handleStatus);
      const nextConnection: CollabConnection & { key: string } = {
        key: page.id,
        doc,
        provider,
        destroy: () => {
          provider.off("status", handleStatus);
          provider.destroy();
          doc.destroy();
        },
      };
      destroyConnection = nextConnection.destroy;
      setConnection(nextConnection);
    })();

    return () => {
      active = false;
      destroyConnection?.();
    };
  }, [page.id]);

  if (unavailable) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <FileX className="size-6" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-foreground">
          This page is no longer public
        </h1>
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          The owner may have unpublished it, reset the share link, or moved it
          to trash.
        </p>
        <Button
          render={<Link href="/" />}
          variant="outline"
          size="sm"
          className="mt-6 rounded-full"
        >
          Go to Loomu
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-background/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label="Loomu home"
          >
            <LoomBadge size="sm" />
          </Link>
          <span className="text-muted-foreground/40" aria-hidden="true">
            /
          </span>
          <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-foreground">
            {page.icon && (
              <span aria-hidden="true" className="shrink-0 text-[15px]">
                {page.icon}
              </span>
            )}
            <span className="truncate">{page.title}</span>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className="hidden items-center gap-1.5 rounded-full border border-border/80 bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:inline-flex"
            title={
              status === "connected"
                ? "Receiving live updates"
                : status === "connecting"
                  ? "Connecting for live updates"
                  : "Offline"
            }
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                status === "connected"
                  ? "bg-success"
                  : status === "connecting"
                    ? "bg-warning"
                    : "bg-muted-foreground/60"
              )}
              aria-hidden="true"
            />
            <Globe className="size-3" />
            <span>View only</span>
          </span>
          <ThemeToggle />
          <Button
            render={<Link href="/" />}
            variant="ghost"
            size="sm"
            className="hidden h-8 gap-1 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground sm:inline-flex"
          >
            Try Loomu
            <ArrowSquareOut className="size-3.5" />
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <article className="mx-auto flex w-full max-w-[760px] flex-col px-4 pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-10 sm:pt-14 sm:pb-24 lg:px-12">
          <div className="flex flex-col">
            {page.icon && (
              <span
                aria-hidden="true"
                className="mb-2 text-[40px] leading-none sm:text-[48px]"
              >
                {page.icon}
              </span>
            )}
            <h1 className="text-[28px] font-semibold leading-[1.18] tracking-[-0.025em] text-foreground sm:text-[38px] sm:leading-[1.15] lg:text-[42px]">
              {page.title}
            </h1>
            <p className="mt-2.5 text-xs text-muted-foreground/70">
              Updated{" "}
              {formatDistanceToNow(new Date(page.updatedAt), {
                addSuffix: true,
              })}
            </p>
          </div>

          <div className="mt-6">
            {connection ? (
              <PublicEditor
                key={connection.key}
                doc={connection.doc}
                provider={connection.provider}
              />
            ) : (
              <EditorLinesSkeleton />
            )}
          </div>
        </article>
      </main>
    </div>
  );
}
