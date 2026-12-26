import { describe, expect, it } from "vitest";
import {
  getPurgeAt,
  isTrashExpired,
  TRASH_RETENTION_DAYS,
  TRASH_RETENTION_MS,
  trashCountdown,
  trashCountdownLabel,
  trashCountdownUrgency,
  trashCutoff,
} from "./trash";

const NOW = new Date("2026-12-26T12:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

function deletedAgo(ms: number): Date {
  return new Date(NOW.getTime() - ms);
}

describe("trash retention", () => {
  it("retains deleted pages for 14 days", () => {
    expect(TRASH_RETENTION_DAYS).toBe(14);
    expect(TRASH_RETENTION_MS).toBe(14 * DAY_MS);
  });

  it("computes the purge time as 14 days after deletion", () => {
    const deletedAt = new Date("2026-12-01T08:30:00.000Z");
    expect(getPurgeAt(deletedAt).toISOString()).toBe(
      "2026-12-15T08:30:00.000Z"
    );
  });

  it("is not expired before the 14-day mark", () => {
    expect(isTrashExpired(deletedAgo(14 * DAY_MS - 1), NOW)).toBe(false);
    expect(isTrashExpired(deletedAgo(DAY_MS), NOW)).toBe(false);
  });

  it("is expired exactly at and after the 14-day mark", () => {
    expect(isTrashExpired(deletedAgo(14 * DAY_MS), NOW)).toBe(true);
    expect(isTrashExpired(deletedAgo(15 * DAY_MS), NOW)).toBe(true);
  });

  it("computes the cutoff from now", () => {
    expect(trashCutoff(NOW).getTime()).toBe(NOW.getTime() - 14 * DAY_MS);
  });
});

describe("trash countdown", () => {
  it("shows full days remaining, counting down once a day passes", () => {
    expect(trashCountdown(deletedAgo(0), NOW)).toEqual({
      kind: "days",
      days: 14,
    });
    expect(trashCountdown(deletedAgo(60 * 60 * 1000), NOW)).toEqual({
      kind: "days",
      days: 14,
    });
    expect(trashCountdown(deletedAgo(DAY_MS), NOW)).toEqual({
      kind: "days",
      days: 13,
    });
    expect(trashCountdown(deletedAgo(13 * DAY_MS), NOW)).toEqual({
      kind: "days",
      days: 1,
    });
    expect(
      trashCountdown(deletedAgo(13 * DAY_MS + 60 * 60 * 1000), NOW)
    ).toEqual({
      kind: "hours",
      hours: 23,
    });
  });

  it("shows hours when less than a day remains", () => {
    expect(
      trashCountdown(deletedAgo(13 * DAY_MS + 23 * 60 * 60 * 1000), NOW)
    ).toEqual({
      kind: "hours",
      hours: 1,
    });
    expect(
      trashCountdown(deletedAgo(14 * DAY_MS - 5 * 60 * 60 * 1000), NOW)
    ).toEqual({
      kind: "hours",
      hours: 5,
    });
  });

  it("shows minutes when less than an hour remains", () => {
    expect(
      trashCountdown(deletedAgo(14 * DAY_MS - 30 * 60 * 1000), NOW)
    ).toEqual({ kind: "minutes", minutes: 30 });
  });

  it("shows soon within the last minute", () => {
    expect(trashCountdown(deletedAgo(14 * DAY_MS - 30 * 1000), NOW)).toEqual({
      kind: "soon",
    });
  });

  it("shows due at and after the 14-day mark", () => {
    expect(trashCountdown(deletedAgo(14 * DAY_MS), NOW)).toEqual({
      kind: "due",
    });
    expect(trashCountdown(deletedAgo(20 * DAY_MS), NOW)).toEqual({
      kind: "due",
    });
  });

  it("formats labels with correct singular and plural copy", () => {
    expect(trashCountdownLabel({ kind: "days", days: 14 })).toBe(
      "Deletes in 14 days"
    );
    expect(trashCountdownLabel({ kind: "days", days: 1 })).toBe(
      "Deletes in 1 day"
    );
    expect(trashCountdownLabel({ kind: "hours", hours: 1 })).toBe(
      "Deletes in 1 hour"
    );
    expect(trashCountdownLabel({ kind: "hours", hours: 5 })).toBe(
      "Deletes in 5 hours"
    );
    expect(trashCountdownLabel({ kind: "minutes", minutes: 1 })).toBe(
      "Deletes in 1 minute"
    );
    expect(trashCountdownLabel({ kind: "minutes", minutes: 30 })).toBe(
      "Deletes in 30 minutes"
    );
    expect(trashCountdownLabel({ kind: "soon" })).toBe(
      "Deletes within a minute"
    );
    expect(trashCountdownLabel({ kind: "due" })).toBe("Permanently deleted");
  });
});

describe("trash urgency", () => {
  it("is calm while more than three days remain", () => {
    expect(trashCountdownUrgency(deletedAgo(0), NOW)).toBe("calm");
    expect(
      trashCountdownUrgency(deletedAgo(14 * DAY_MS - 3 * DAY_MS - 1), NOW)
    ).toBe("calm");
  });

  it("warns within the last three days", () => {
    expect(
      trashCountdownUrgency(deletedAgo(14 * DAY_MS - 3 * DAY_MS), NOW)
    ).toBe("warning");
    expect(
      trashCountdownUrgency(deletedAgo(14 * DAY_MS - DAY_MS - 1), NOW)
    ).toBe("warning");
  });

  it("is urgent within the last day", () => {
    expect(trashCountdownUrgency(deletedAgo(14 * DAY_MS - DAY_MS), NOW)).toBe(
      "urgent"
    );
    expect(trashCountdownUrgency(deletedAgo(14 * DAY_MS - 1000), NOW)).toBe(
      "urgent"
    );
  });

  it("is due once the retention window has passed", () => {
    expect(trashCountdownUrgency(deletedAgo(14 * DAY_MS), NOW)).toBe("due");
  });
});
