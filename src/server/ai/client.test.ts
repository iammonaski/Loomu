import { describe, expect, it, vi } from "vitest";
import { parseSseContentDelta, streamChatCompletion } from "./client";

describe("parseSseContentDelta", () => {
  it("extracts delta text from an OpenAI-compatible SSE line", () => {
    const line = 'data: {"choices":[{"delta":{"content":"Hello"}}]}';
    expect(parseSseContentDelta(line)).toBe("Hello");
  });

  it("returns [DONE] on the stream terminator", () => {
    expect(parseSseContentDelta("data: [DONE]")).toBe("[DONE]");
  });

  it("ignores non-data lines and empty deltas", () => {
    expect(parseSseContentDelta(": keep-alive")).toBeNull();
    expect(parseSseContentDelta('data: {"choices":[{"delta":{}}]}')).toBeNull();
  });
});

describe("streamChatCompletion", () => {
  it("streams plain text chunks from the configured OpenAI-compatible endpoint", async () => {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            'data: {"choices":[{"delta":{"content":"Hello "}}]}\n\n'
          )
        );
        controller.enqueue(
          encoder.encode(
            'data: {"choices":[{"delta":{"content":"world"}}]}\n\n'
          )
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(body, { status: 200 }));

    const stream = await streamChatCompletion({
      config: {
        baseUrl: "https://api.groq.com/openai/v1/",
        apiKey: "gsk-test",
        model: "llama-3.3-70b-versatile",
      },
      messages: [{ role: "user", content: "Hi" }],
      fetchImpl: fetchMock,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.groq.com/openai/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer gsk-test",
        },
        body: expect.stringContaining('"max_tokens":1500'),
      })
    );

    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let result = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      result += decoder.decode(value, { stream: true });
    }
    expect(result).toBe("Hello world");
  });

  it("throws a descriptive error when the provider fails", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("Rate limit", { status: 429 }));

    await expect(
      streamChatCompletion({
        config: {
          baseUrl: "https://api.groq.com/openai/v1",
          apiKey: "gsk-test",
          model: "llama-3.3-70b-versatile",
        },
        messages: [{ role: "user", content: "Hi" }],
        fetchImpl: fetchMock,
      })
    ).rejects.toThrow("AI provider returned 429");
  });
});
