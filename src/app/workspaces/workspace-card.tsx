"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Crown,
  Eye,
  FileText,
  PencilSimple,
} from "@phosphor-icons/react/dist/ssr";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { pickUserColor, presenceTextColor } from "@/domain/colors";
import { cn } from "@/lib/utils";
import type { WorkspaceRoleValue } from "@/shared/schemas";
import {
  formatMemberCount,
  formatPageCount,
  formatWorkspaceTimestamp,
  getInitials,
  getWorkspaceInitial,
  roleLabels,
  type WorkspaceMemberPreview,
  type WorkspaceSummary,
} from "./workspace-hub";

function RoleIcon({
  role,
  className,
}: {
  role: WorkspaceRoleValue;
  className?: string;
}) {
  switch (role) {
    case "owner":
      return <Crown className={className} weight="fill" aria-hidden="true" />;
    case "editor":
      return <PencilSimple className={className} aria-hidden="true" />;
    case "viewer":
      return <Eye className={className} aria-hidden="true" />;
  }
}

function RolePill({ role }: { role: WorkspaceRoleValue }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 text-[11px] font-medium whitespace-nowrap",
        role === "owner"
          ? "border-primary/25 bg-primary/10 text-primary"
          : "border-border bg-secondary/70 text-muted-foreground"
      )}
    >
      <RoleIcon role={role} className="size-3" />
      <span>{roleLabels[role]}</span>
    </span>
  );
}

function MemberAvatars({
  members,
  totalCount,
}: {
  members: WorkspaceMemberPreview[];
  totalCount: number;
}) {
  const visible = members.slice(0, 3);
  const overflow = Math.max(0, totalCount - visible.length);

  if (visible.length === 0) {
    return (
      <span className="text-xs text-muted-foreground">
        {formatMemberCount(totalCount)}
      </span>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <AvatarGroup className="-space-x-1.5 *:data-[slot=avatar]:ring-card">
        {visible.map((member) => {
          const color = pickUserColor(member.userId);
          return (
            <Avatar
              key={member.userId}
              size="sm"
              className="size-6"
              title={member.name}
            >
              {member.image && (
                <AvatarImage src={member.image} alt={member.name} />
              )}
              <AvatarFallback
                className="text-[10px] font-medium"
                style={{
                  backgroundColor: color,
                  color: presenceTextColor(color),
                }}
              >
                {getInitials(member.name)}
              </AvatarFallback>
            </Avatar>
          );
        })}
        {overflow > 0 && (
          <AvatarGroupCount className="size-6 bg-secondary text-[10px] font-medium text-muted-foreground ring-card">
            +{overflow}
          </AvatarGroupCount>
        )}
      </AvatarGroup>
      <span className="truncate text-xs text-muted-foreground">
        {formatMemberCount(totalCount)}
      </span>
    </div>
  );
}

export function WorkspaceCard({ workspace }: { workspace: WorkspaceSummary }) {
  const timestamp = formatWorkspaceTimestamp(workspace);
  const pageLabel = formatPageCount(workspace.pageCount);

  return (
    <Link
      href={`/w/${workspace.id}`}
      className="group flex h-full min-w-0 flex-col rounded-2xl border border-border bg-card p-5 transition-[transform,background-color,border-color] duration-200 ease-out outline-none hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-muted/35 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-0 active:scale-[0.995] motion-reduce:transform-none motion-reduce:transition-none"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-base font-medium text-foreground transition-colors duration-200 group-hover:border-foreground/15 group-hover:bg-foreground group-hover:text-background motion-reduce:transition-none"
        >
          {getWorkspaceInitial(workspace.name)}
        </span>
        <RolePill role={workspace.role} />
      </div>

      <div className="mt-4 min-w-0 flex-1 space-y-1.5">
        <h2 className="truncate text-[15px] font-medium tracking-tight text-foreground">
          {workspace.name}
        </h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <FileText className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{pageLabel}</span>
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{timestamp}</span>
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/60 pt-3.5">
        <MemberAvatars
          members={workspace.membersPreview}
          totalCount={workspace.memberCount}
        />
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[transform,color,background-color] duration-200 group-hover:translate-x-0.5 group-hover:bg-secondary group-hover:text-foreground motion-reduce:transform-none motion-reduce:transition-none"
        >
          <ArrowRight className="size-3.5" />
        </span>
      </div>
    </Link>
  );
}

export function WorkspaceRow({ workspace }: { workspace: WorkspaceSummary }) {
  const timestamp = formatWorkspaceTimestamp(workspace);
  const pageLabel = formatPageCount(workspace.pageCount);

  return (
    <Link
      href={`/w/${workspace.id}`}
      className="group flex min-w-0 items-center gap-3.5 px-4 py-3.5 transition-colors duration-150 ease-out outline-none hover:bg-muted/40 focus-visible:relative focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-muted/60 motion-reduce:transition-none sm:gap-4 sm:px-5"
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-sm font-medium text-foreground transition-colors duration-150 group-hover:border-foreground/15 group-hover:bg-foreground group-hover:text-background motion-reduce:transition-none"
      >
        {getWorkspaceInitial(workspace.name)}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-sm font-medium text-foreground">
            {workspace.name}
          </h2>
          <RolePill role={workspace.role} />
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span>{pageLabel}</span>
          <span>{timestamp}</span>
          <span className="sm:hidden">
            {formatMemberCount(workspace.memberCount)}
          </span>
        </div>
      </div>

      <div className="hidden shrink-0 sm:flex sm:items-center">
        <MemberAvatars
          members={workspace.membersPreview}
          totalCount={workspace.memberCount}
        />
      </div>

      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[transform,color,background-color] duration-200 group-hover:translate-x-0.5 group-hover:bg-secondary group-hover:text-foreground motion-reduce:transform-none motion-reduce:transition-none"
      >
        <ArrowRight className="size-3.5" />
      </span>
    </Link>
  );
}

export function WorkspaceCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="size-10 rounded-xl" />
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
      <div className="mt-4 flex-1 space-y-2">
        <Skeleton className="h-4.5 w-3/4 rounded-lg" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-3.5 w-16 rounded-lg" />
          <Skeleton className="h-3.5 w-24 rounded-lg" />
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/60 pt-3.5">
        <div className="flex items-center gap-2">
          <div className="flex -space-x-1.5">
            <Skeleton className="size-6 rounded-full ring-2 ring-card" />
            <Skeleton className="size-6 rounded-full ring-2 ring-card" />
          </div>
          <Skeleton className="h-3.5 w-16 rounded-lg" />
        </div>
        <Skeleton className="size-7 rounded-full" />
      </div>
    </div>
  );
}

export function WorkspaceRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center gap-3.5 px-4 py-3.5 sm:gap-4 sm:px-5"
    >
      <Skeleton className="size-9 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-40 rounded-lg" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <Skeleton className="h-3 w-48 rounded-lg" />
      </div>
      <div className="hidden items-center gap-2 sm:flex">
        <Skeleton className="size-6 rounded-full" />
        <Skeleton className="h-3.5 w-16 rounded-lg" />
      </div>
      <Skeleton className="size-7 shrink-0 rounded-full" />
    </div>
  );
}
