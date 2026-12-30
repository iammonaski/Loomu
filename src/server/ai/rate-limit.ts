const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export interface AiRateLimitConfig {
  userPerMinute: number;
  userPerDay: number;
  workspacePerMinute: number;
}

export const DEFAULT_AI_RATE_LIMITS: AiRateLimitConfig = {
  userPerMinute: 20,
  userPerDay: 100,
  workspacePerMinute: 60,
};

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
  message?: string;
}

function pruneTimestamps(
  map: Map<string, number[]>,
  cutoff: number,
  key?: string
): void {
  if (key !== undefined) {
    const existing = map.get(key);
    if (!existing) return;
    const kept = existing.filter((t) => t > cutoff);
    if (kept.length === 0) {
      map.delete(key);
    } else {
      map.set(key, kept);
    }
    return;
  }

  for (const [entryKey, timestamps] of map) {
    const kept = timestamps.filter((t) => t > cutoff);
    if (kept.length === 0) {
      map.delete(entryKey);
    } else {
      map.set(entryKey, kept);
    }
  }
}

function retryAfter(
  oldestRelevant: number | undefined,
  windowMs: number,
  now: number
): number {
  if (oldestRelevant === undefined) return Math.ceil(windowMs / 1000);
  return Math.max(1, Math.ceil((oldestRelevant + windowMs - now) / 1000));
}

export function createAiRateLimiter(
  config: AiRateLimitConfig = DEFAULT_AI_RATE_LIMITS
) {
  const userTimestamps = new Map<string, number[]>();
  const workspaceTimestamps = new Map<string, number[]>();
  let lastSweepAt = 0;

  return function checkLimit({
    userId,
    workspaceId,
    now = Date.now(),
  }: {
    userId: string;
    workspaceId: string;
    now?: number;
  }): RateLimitResult {
    // Periodically evict stale keys so memory stays bounded on long uptimes.
    if (now - lastSweepAt >= MINUTE_MS) {
      pruneTimestamps(userTimestamps, now - DAY_MS);
      pruneTimestamps(workspaceTimestamps, now - MINUTE_MS);
      lastSweepAt = now;
    } else {
      pruneTimestamps(userTimestamps, now - DAY_MS, userId);
      pruneTimestamps(workspaceTimestamps, now - MINUTE_MS, workspaceId);
    }

    const userDay = userTimestamps.get(userId) ?? [];
    const userMinute = userDay.filter((t) => t > now - MINUTE_MS);
    const workspaceMinute = workspaceTimestamps.get(workspaceId) ?? [];

    if (userMinute.length >= config.userPerMinute) {
      return {
        allowed: false,
        retryAfterSeconds: retryAfter(userMinute[0], MINUTE_MS, now),
        message: "Too many AI requests. Please wait a moment and try again.",
      };
    }

    if (userDay.length >= config.userPerDay) {
      return {
        allowed: false,
        retryAfterSeconds: retryAfter(userDay[0], DAY_MS, now),
        message: "You've reached your daily AI limit. Try again tomorrow.",
      };
    }

    if (workspaceMinute.length >= config.workspacePerMinute) {
      return {
        allowed: false,
        retryAfterSeconds: retryAfter(workspaceMinute[0], MINUTE_MS, now),
        message:
          "This workspace has hit its AI burst limit. Try again shortly.",
      };
    }

    userDay.push(now);
    userTimestamps.set(userId, userDay);

    workspaceMinute.push(now);
    workspaceTimestamps.set(workspaceId, workspaceMinute);

    return { allowed: true };
  };
}

export const checkAiRateLimit = createAiRateLimiter();
