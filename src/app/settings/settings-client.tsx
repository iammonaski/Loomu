"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import {
  CircleNotch,
  Desktop,
  DeviceMobile,
  Moon,
  SignOut,
  Sun,
} from "@phosphor-icons/react/dist/ssr";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useTRPC } from "@/client/trpc";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmPopover } from "@/components/ui/confirm-popover";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { describeSession, orderSessions } from "@/domain/sessions";
import { updateProfileSchema } from "@/shared/schemas";

interface SettingsUser {
  name: string;
  email: string;
  image: string | null;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Desktop },
] as const;

function ProfileSection({ user }: { user: SettingsUser }) {
  const router = useRouter();
  const trpc = useTRPC();
  const [name, setName] = useState(user.name);

  const updateProfile = useMutation(
    trpc.account.updateProfile.mutationOptions({
      onSuccess: () => {
        toast.success("Profile updated");
        router.refresh();
      },
      onError: () => toast.error("Couldn't update your profile. Try again"),
    })
  );

  const parsedName = updateProfileSchema.safeParse({ name });
  const trimmedName = parsedName.success ? parsedName.data.name : "";
  const canSave =
    parsedName.success &&
    trimmedName !== user.name.trim() &&
    !updateProfile.isPending;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    updateProfile.mutate({ name: trimmedName });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>How you appear across your workspaces</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3">
          <Avatar className="size-11">
            {user.image && <AvatarImage src={user.image} alt="" />}
            <AvatarFallback className="text-sm">
              {getInitials(user.name) || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.email}</p>
            <p className="text-xs text-muted-foreground">
              Signed in with Google
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2">
          <label htmlFor="profile-name" className="text-sm font-medium">
            Name
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              disabled={updateProfile.isPending}
              aria-invalid={!parsedName.success}
              className="h-9 rounded-xl"
            />
            <Button
              type="submit"
              disabled={!canSave}
              className="h-9 shrink-0 rounded-full"
            >
              {updateProfile.isPending && (
                <CircleNotch className="size-4 animate-spin" />
              )}
              Save changes
            </Button>
          </div>
          {!parsedName.success && (
            <p className="text-xs text-destructive" role="alert">
              Enter a name of 80 characters or fewer
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>
          Choose how Syncora looks on this device
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          role="group"
          aria-label="Theme"
          className="inline-flex rounded-full border border-border bg-muted/40 p-1"
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = theme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(option.value)}
                className={
                  active
                    ? "inline-flex h-8 items-center gap-1.5 rounded-full bg-background px-3 text-sm font-medium text-foreground shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    : "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                }
              >
                <Icon className="size-4" aria-hidden="true" />
                {option.label}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function SessionsLoading() {
  return (
    <div className="space-y-3" aria-hidden="true">
      <Skeleton className="h-14 rounded-2xl" />
      <Skeleton className="h-14 rounded-2xl" />
      <Skeleton className="h-14 rounded-2xl" />
    </div>
  );
}

function SessionsSection() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const sessionsQuery = useQuery(trpc.account.listSessions.queryOptions());

  const invalidateSessions = () =>
    queryClient.invalidateQueries({
      queryKey: trpc.account.listSessions.queryKey(),
    });

  const revokeSession = useMutation(
    trpc.account.revokeSession.mutationOptions({
      onSuccess: async (result) => {
        if (!result.revoked) {
          toast.error("That session is no longer active");
        } else {
          toast.success("Session revoked");
        }
        await invalidateSessions();
      },
      onError: () => toast.error("Couldn't revoke that session. Try again"),
    })
  );

  const revokeOtherSessions = useMutation(
    trpc.account.revokeOtherSessions.mutationOptions({
      onSuccess: async () => {
        toast.success("Signed out other sessions");
        await invalidateSessions();
      },
      onError: () => toast.error("Couldn't sign out other sessions. Try again"),
    })
  );

  const sessions = orderSessions(sessionsQuery.data ?? []);
  const otherCount = sessions.filter((session) => !session.isCurrent).length;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>Devices signed in to your account</CardDescription>
        </div>
        {otherCount > 0 && (
          <ConfirmPopover
            title="Sign out other sessions?"
            description="Every other device will be signed out and need to sign in again."
            confirmLabel="Sign out others"
            cancelLabel="Keep sessions"
            onConfirm={async () => {
              await revokeOtherSessions.mutateAsync();
            }}
            trigger={
              <Button
                variant="outline"
                size="sm"
                className="h-8 shrink-0 rounded-full"
              >
                <SignOut className="size-3.5" />
                Sign out other sessions
              </Button>
            }
          />
        )}
      </CardHeader>
      <CardContent>
        {sessionsQuery.isLoading ? (
          <SessionsLoading />
        ) : sessionsQuery.isError ? (
          <div
            className="flex items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3"
            role="alert"
          >
            <p className="text-sm text-muted-foreground">
              Couldn&apos;t load your sessions
            </p>
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-full"
              onClick={() => void sessionsQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active sessions</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {sessions.map((session) => {
              const label = describeSession(session.userAgent);
              const isMobile = /iOS|Android/.test(label);
              const DeviceIcon = isMobile ? DeviceMobile : Desktop;
              return (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/40 text-muted-foreground">
                      <DeviceIcon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium">
                          {label}
                        </span>
                        {session.isCurrent && (
                          <Badge variant="secondary">This device</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {session.ipAddress ? `${session.ipAddress} · ` : ""}
                        Last active{" "}
                        {formatDistanceToNow(new Date(session.updatedAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                  </div>

                  {!session.isCurrent && (
                    <ConfirmPopover
                      title="Revoke session?"
                      description="That device will be signed out and need to sign in again."
                      confirmLabel="Revoke"
                      cancelLabel="Keep session"
                      onConfirm={async () => {
                        await revokeSession.mutateAsync({
                          sessionId: session.id,
                        });
                      }}
                      trigger={
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Revoke session for ${label}`}
                          className="h-8 shrink-0 rounded-full text-muted-foreground hover:text-destructive"
                        >
                          Revoke
                        </Button>
                      }
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function SettingsClient({ user }: { user: SettingsUser }) {
  return (
    <div className="space-y-6">
      <ProfileSection user={user} />
      <AppearanceSection />
      <SessionsSection />
    </div>
  );
}
