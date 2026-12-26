import type { IncomingMessage } from "node:http";

export const COLLAB_PATH = "/collab";

const REQUEST_ORIGIN = "http://localhost";

function toHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else if (value !== undefined) {
      headers.set(key, value);
    }
  }
  return headers;
}

/**
 * Build the Request Hocuspocus hooks receive. The URL always uses a fixed
 * origin: the client-supplied Host header and raw request target must never
 * reach `new Request()`, where a malformed value would throw and crash the
 * connection handler.
 */
export function toRequest(req: IncomingMessage): Request {
  const parsed = new URL(req.url ?? COLLAB_PATH, REQUEST_ORIGIN);
  return new Request(`${REQUEST_ORIGIN}${parsed.pathname}${parsed.search}`, {
    method: req.method ?? "GET",
    headers: toHeaders(req),
  });
}

/**
 * Return the pathname for origin-form request targets (`/collab`,
 * `/collab?...`). Absolute-form targets (`http://host/collab`) and malformed
 * URLs are rejected so only `/collab` upgrades are handled.
 */
export function getPathname(req: IncomingMessage): string | null {
  if (!req.url?.startsWith("/") || req.url.startsWith("//")) return null;
  try {
    return new URL(req.url, REQUEST_ORIGIN).pathname;
  } catch {
    return null;
  }
}
