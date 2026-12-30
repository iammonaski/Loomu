import { describe, expect, it } from "vitest";
import { isAiConfigured, parseEnv } from "@/env";

describe("environment", () => {
  it("validates required environment variables", () => {
    const parsed = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/syncora",
      NODE_ENV: "test",
      BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
      BETTER_AUTH_URL: "http://localhost:3000",
      GOOGLE_CLIENT_ID: "test-client-id",
      GOOGLE_CLIENT_SECRET: "test-client-secret",
      LIVEKIT_URL: "wss://test.livekit.cloud",
      LIVEKIT_API_KEY: "test-livekit-key",
      LIVEKIT_API_SECRET: "test-livekit-secret",
    });

    expect(parsed.DATABASE_URL).toBe(
      "postgresql://user:pass@localhost:5432/syncora"
    );
    expect(parsed.NODE_ENV).toBe("test");
    expect(parsed.PORT).toBe(3000);
    expect(parsed.AI_BASE_URL).toBe("https://api.groq.com/openai/v1");
    expect(parsed.AI_MODEL).toBe("llama-3.3-70b-versatile");
    expect(parsed.AI_API_KEY).toBeUndefined();
    expect(isAiConfigured(parsed)).toBe(false);
  });

  it("accepts optional AI provider settings", () => {
    const parsed = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/syncora",
      NODE_ENV: "test",
      BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
      BETTER_AUTH_URL: "http://localhost:3000",
      GOOGLE_CLIENT_ID: "test-client-id",
      GOOGLE_CLIENT_SECRET: "test-client-secret",
      LIVEKIT_URL: "wss://test.livekit.cloud",
      LIVEKIT_API_KEY: "test-livekit-key",
      LIVEKIT_API_SECRET: "test-livekit-secret",
      AI_BASE_URL: "https://api.openai.com/v1",
      AI_API_KEY: "sk-test",
      AI_MODEL: "gpt-4o-mini",
    });

    expect(parsed.AI_BASE_URL).toBe("https://api.openai.com/v1");
    expect(parsed.AI_MODEL).toBe("gpt-4o-mini");
    expect(isAiConfigured(parsed)).toBe(true);
  });

  it("rejects missing DATABASE_URL", () => {
    expect(() => parseEnv({ NODE_ENV: "test" })).toThrow();
  });

  it("rejects missing or malformed LiveKit settings", () => {
    const base = {
      DATABASE_URL: "postgresql://user:pass@localhost:5432/syncora",
      NODE_ENV: "test",
      BETTER_AUTH_SECRET: "0123456789abcdef0123456789abcdef",
      BETTER_AUTH_URL: "http://localhost:3000",
      GOOGLE_CLIENT_ID: "test-client-id",
      GOOGLE_CLIENT_SECRET: "test-client-secret",
      LIVEKIT_URL: "wss://test.livekit.cloud",
      LIVEKIT_API_KEY: "test-livekit-key",
      LIVEKIT_API_SECRET: "test-livekit-secret",
    };
    expect(() => parseEnv({ ...base, LIVEKIT_URL: "not a url" })).toThrow();
    expect(() => parseEnv({ ...base, LIVEKIT_API_KEY: "" })).toThrow();
    expect(() => parseEnv({ ...base, LIVEKIT_API_SECRET: "" })).toThrow();
  });
});
