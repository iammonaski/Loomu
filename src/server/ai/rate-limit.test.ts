import { describe, expect, it } from "vitest";
import { createAiRateLimiter } from "./rate-limit";

describe("createAiRateLimiter", () => {
  it("enforces per-user per-minute burst limits with retryAfterSeconds", () => {
    const check = createAiRateLimiter({
      userPerMinute: 2,
      userPerDay: 10,
      workspacePerMinute: 10,
    });
    const t0 = 1_000_000;

    expect(check({ userId: "u1", workspaceId: "w1", now: t0 }).allowed).toBe(
      true
    );
    expect(
      check({ userId: "u1", workspaceId: "w1", now: t0 + 1000 }).allowed
    ).toBe(true);

    const blocked = check({ userId: "u1", workspaceId: "w1", now: t0 + 2000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(58);

    // Allowed again after the minute window passes.
    expect(
      check({ userId: "u1", workspaceId: "w1", now: t0 + 61_000 }).allowed
    ).toBe(true);
  });

  it("enforces per-user daily limits", () => {
    const check = createAiRateLimiter({
      userPerMinute: 10,
      userPerDay: 2,
      workspacePerMinute: 10,
    });
    const t0 = 1_000_000;

    expect(check({ userId: "u1", workspaceId: "w1", now: t0 }).allowed).toBe(
      true
    );
    expect(
      check({ userId: "u1", workspaceId: "w1", now: t0 + 120_000 }).allowed
    ).toBe(true);

    const blocked = check({
      userId: "u1",
      workspaceId: "w1",
      now: t0 + 240_000,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.message).toContain("daily AI limit");
  });

  it("enforces per-workspace burst limits across different users", () => {
    const check = createAiRateLimiter({
      userPerMinute: 10,
      userPerDay: 100,
      workspacePerMinute: 2,
    });
    const t0 = 1_000_000;

    expect(check({ userId: "u1", workspaceId: "w1", now: t0 }).allowed).toBe(
      true
    );
    expect(
      check({ userId: "u2", workspaceId: "w1", now: t0 + 100 }).allowed
    ).toBe(true);

    const blocked = check({ userId: "u3", workspaceId: "w1", now: t0 + 200 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.message).toContain("workspace");

    // Different workspace is unaffected.
    expect(
      check({ userId: "u3", workspaceId: "w2", now: t0 + 200 }).allowed
    ).toBe(true);
  });
});
