import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { getPathname, toRequest } from "./request";

function makeRequest(
  url: string | undefined,
  headers: IncomingMessage["headers"] = {}
): IncomingMessage {
  return {
    url,
    method: "GET",
    headers,
  } as unknown as IncomingMessage;
}

describe("getPathname", () => {
  it("accepts origin-form /collab request targets", () => {
    expect(getPathname(makeRequest("/collab"))).toBe("/collab");
    expect(getPathname(makeRequest("/collab?token=abc"))).toBe("/collab");
  });

  it("rejects absolute-form, malformed and missing request targets", () => {
    expect(getPathname(makeRequest("http://evil.example/collab"))).toBeNull();
    expect(getPathname(makeRequest("//evil.example/collab"))).toBeNull();
    expect(getPathname(makeRequest("http://[::1"))).toBeNull();
    expect(getPathname(makeRequest(undefined))).toBeNull();
  });
});

describe("toRequest", () => {
  it("ignores a malformed Host header and keeps the fixed request origin", () => {
    const request = toRequest(
      makeRequest("/collab?token=abc", {
        host: "a b",
        cookie: "better-auth.session_token=session",
      })
    );

    expect(request.url).toBe("http://localhost/collab?token=abc");
    expect(request.headers.get("cookie")).toBe(
      "better-auth.session_token=session"
    );
  });

  it("does not let an absolute-form or protocol-relative target override the origin", () => {
    expect(
      toRequest(makeRequest("http://evil.example/collab", { host: "a b" })).url
    ).toBe("http://localhost/collab");
    expect(
      toRequest(makeRequest("//evil.example/collab", { host: "a b" })).url
    ).toBe("http://localhost/collab");
  });
});
