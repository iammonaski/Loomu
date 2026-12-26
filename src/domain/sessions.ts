interface SessionLike {
  isCurrent: boolean;
  updatedAt: string;
}

/**
 * Order sessions for display: the current session first, then the rest by
 * most recent activity. Does not mutate the input array.
 */
export function orderSessions<T extends SessionLike>(
  sessions: readonly T[]
): T[] {
  return [...sessions].sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

type Browser = "Chrome" | "Edge" | "Firefox" | "Safari";
type Platform = "macOS" | "Windows" | "Linux" | "iOS" | "Android";

function detectBrowser(userAgent: string): Browser | null {
  // Edge and Chrome both contain "Chrome", so check Edge first. Safari
  // contains "Chrome" too on iOS, but desktop Chrome is checked after Edge.
  if (/Edg\//.test(userAgent)) return "Edge";
  if (/Firefox\//.test(userAgent) || /FxiOS\//.test(userAgent)) {
    return "Firefox";
  }
  if (/Chrome\//.test(userAgent) || /CriOS\//.test(userAgent)) return "Chrome";
  if (/Safari\//.test(userAgent)) return "Safari";
  return null;
}

function detectPlatform(userAgent: string): Platform | null {
  if (/iPhone|iPad|iPod/.test(userAgent)) return "iOS";
  if (/Android/.test(userAgent)) return "Android";
  if (/Macintosh|Mac OS X/.test(userAgent)) return "macOS";
  if (/Windows/.test(userAgent)) return "Windows";
  if (/Linux|X11/.test(userAgent)) return "Linux";
  return null;
}

/**
 * Friendly, deterministic label for a session's user agent, such as
 * "Chrome on macOS". Falls back to "Unknown browser" / "Unknown device".
 */
export function describeSession(userAgent: string | null | undefined): string {
  if (!userAgent) return "Unknown device";
  const browser = detectBrowser(userAgent) ?? "Unknown browser";
  const platform = detectPlatform(userAgent) ?? "unknown device";
  return `${browser} on ${platform}`;
}
