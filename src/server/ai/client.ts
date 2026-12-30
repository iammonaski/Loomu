import type { OpenAiMessage } from "@/domain/ai";

export interface AiClientConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  maxTokens?: number;
}

export const DEFAULT_MAX_OUTPUT_TOKENS = 1500;

/**
 * Parse a single SSE data payload line from an OpenAI-compatible stream.
 * Returns the text delta, `"[DONE]"`, or `null` if the line has no content.
 */
export function parseSseContentDelta(rawLine: string): string | null {
  const line = rawLine.trim();
  if (!line.startsWith("data:")) return null;

  const payload = line.slice(5).trim();
  if (!payload) return null;
  if (payload === "[DONE]") return "[DONE]";

  const parsed = JSON.parse(payload) as {
    choices?: { delta?: { content?: string | null } }[];
  };
  const content = parsed.choices?.[0]?.delta?.content;
  return typeof content === "string" && content.length > 0 ? content : null;
}

/**
 * Stream a chat completion from any OpenAI-compatible endpoint (Groq, OpenAI,
 * OpenRouter, Together, Ollama, etc.) and yield plain UTF-8 text chunks.
 */
export async function streamChatCompletion({
  config,
  messages,
  signal,
  fetchImpl = fetch,
}: {
  config: AiClientConfig;
  messages: OpenAiMessage[];
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}): Promise<ReadableStream<Uint8Array>> {
  const endpoint = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;

  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      stream: true,
      temperature: 0.4,
      max_tokens: config.maxTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
    }),
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `AI provider returned ${response.status}${errorText ? `: ${errorText.slice(0, 300)}` : ""}`
    );
  }

  if (!response.body) {
    throw new Error("AI provider returned an empty response body");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            try {
              const delta = parseSseContentDelta(line);
              if (delta === "[DONE]") {
                controller.close();
                return;
              }
              if (delta) {
                controller.enqueue(encoder.encode(delta));
              }
            } catch (parseError) {
              console.error("[ai] Failed to parse SSE chunk:", parseError);
            }
          }
        }

        if (buffer.trim()) {
          try {
            const delta = parseSseContentDelta(buffer);
            if (delta && delta !== "[DONE]") {
              controller.enqueue(encoder.encode(delta));
            }
          } catch (parseError) {
            console.error(
              "[ai] Failed to parse trailing SSE chunk:",
              parseError
            );
          }
        }

        controller.close();
      } catch (error) {
        if (signal?.aborted) {
          controller.close();
          return;
        }
        controller.error(error);
      } finally {
        reader.releaseLock();
      }
    },
    cancel() {
      void reader.cancel();
    },
  });
}
