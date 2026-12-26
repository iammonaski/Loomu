import { describe, expect, it } from "vitest";
import { describeSession, orderSessions } from "./sessions";

describe("describeSession", () => {
  it("labels common desktop browsers and platforms", () => {
    expect(
      describeSession(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      )
    ).toBe("Chrome on macOS");
    expect(
      describeSession(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0"
      )
    ).toBe("Firefox on Windows");
    expect(
      describeSession(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15"
      )
    ).toBe("Safari on macOS");
    expect(
      describeSession(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"
      )
    ).toBe("Edge on Windows");
    expect(
      describeSession(
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      )
    ).toBe("Chrome on Linux");
  });

  it("labels mobile browsers and platforms", () => {
    expect(
      describeSession(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
      )
    ).toBe("Safari on iOS");
    expect(
      describeSession(
        "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
      )
    ).toBe("Chrome on Android");
  });

  it("falls back when the user agent is missing or unrecognised", () => {
    expect(describeSession(null)).toBe("Unknown device");
    expect(describeSession(undefined)).toBe("Unknown device");
    expect(describeSession("")).toBe("Unknown device");
    expect(describeSession("curl/8.5.0")).toBe(
      "Unknown browser on unknown device"
    );
  });
});

describe("orderSessions", () => {
  it("puts the current session first, then the most recently active", () => {
    const sessions = [
      { id: "a", isCurrent: false, updatedAt: "2026-01-01T00:00:00.000Z" },
      { id: "b", isCurrent: true, updatedAt: "2025-01-01T00:00:00.000Z" },
      { id: "c", isCurrent: false, updatedAt: "2026-03-01T00:00:00.000Z" },
      { id: "d", isCurrent: false, updatedAt: "2026-02-01T00:00:00.000Z" },
    ];
    expect(orderSessions(sessions).map((s) => s.id)).toEqual([
      "b",
      "c",
      "d",
      "a",
    ]);
  });

  it("does not mutate the input", () => {
    const sessions = [
      { id: "a", isCurrent: false, updatedAt: "2026-01-01T00:00:00.000Z" },
      { id: "b", isCurrent: true, updatedAt: "2025-01-01T00:00:00.000Z" },
    ];
    const copy = [...sessions];
    orderSessions(sessions);
    expect(sessions).toEqual(copy);
  });
});
