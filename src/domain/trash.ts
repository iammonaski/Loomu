/** Days a soft-deleted page stays restorable in the trash before purging. */
export const TRASH_RETENTION_DAYS = 14;

export const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * DAY_MS;

/** Moment at which a page deleted at `deletedAt` becomes permanently deleted. */
export function getPurgeAt(deletedAt: Date): Date {
  return new Date(deletedAt.getTime() + TRASH_RETENTION_MS);
}

/** True once the 14-day retention window has elapsed. */
export function isTrashExpired(deletedAt: Date, now: Date): boolean {
  return now.getTime() >= getPurgeAt(deletedAt).getTime();
}

/** Deletion timestamp cutoff: pages deleted before this are expired. */
export function trashCutoff(now: Date): Date {
  return new Date(now.getTime() - TRASH_RETENTION_MS);
}

export type TrashCountdown =
  | { kind: "days"; days: number }
  | { kind: "hours"; hours: number }
  | { kind: "minutes"; minutes: number }
  | { kind: "soon" }
  | { kind: "due" };

/**
 * Human-scale time remaining before permanent deletion. Whole days round up
 * so a page deleted moments ago reads "14 days", dropping to 13 only once a
 * full day has passed. In the last day it switches to hours, then minutes,
 * then "within a minute".
 */
export function trashCountdown(deletedAt: Date, now: Date): TrashCountdown {
  const remaining = getPurgeAt(deletedAt).getTime() - now.getTime();
  if (remaining <= 0) return { kind: "due" };

  if (remaining >= DAY_MS) {
    return { kind: "days", days: Math.ceil(remaining / DAY_MS) };
  }

  const hours = Math.floor(remaining / HOUR_MS);
  if (hours >= 1) return { kind: "hours", hours };

  const minutes = Math.floor(remaining / MINUTE_MS);
  if (minutes >= 1) return { kind: "minutes", minutes };

  return { kind: "soon" };
}

export function trashCountdownLabel(countdown: TrashCountdown): string {
  switch (countdown.kind) {
    case "days":
      return `Deletes in ${countdown.days} ${countdown.days === 1 ? "day" : "days"}`;
    case "hours":
      return `Deletes in ${countdown.hours} ${countdown.hours === 1 ? "hour" : "hours"}`;
    case "minutes":
      return `Deletes in ${countdown.minutes} ${countdown.minutes === 1 ? "minute" : "minutes"}`;
    case "soon":
      return "Deletes within a minute";
    case "due":
      return "Permanently deleted";
  }
}

export type TrashUrgency = "calm" | "warning" | "urgent" | "due";

/** Escalating visual urgency as the deletion window closes. */
export function trashCountdownUrgency(
  deletedAt: Date,
  now: Date
): TrashUrgency {
  const remaining = getPurgeAt(deletedAt).getTime() - now.getTime();
  if (remaining <= 0) return "due";
  if (remaining <= DAY_MS) return "urgent";
  if (remaining <= 3 * DAY_MS) return "warning";
  return "calm";
}
