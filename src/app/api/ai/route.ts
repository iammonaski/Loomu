import { NextResponse } from "next/server";
import { buildAiMessages, isSummarizeOnlyAction } from "@/domain/ai";
import { can } from "@/domain/permissions";
import { getEnv, isAiConfigured } from "@/env";
import { streamChatCompletion } from "@/server/ai/client";
import { checkAiRateLimit } from "@/server/ai/rate-limit";
import { auth } from "@/server/auth";
import { getDb } from "@/server/db";
import { getPage } from "@/server/db/pages-repository";
import { getMembership } from "@/server/db/workspaces-repository";
import { aiRequestSchema } from "@/shared/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const env = getEnv();
  if (!isAiConfigured(env) || !env.AI_API_KEY) {
    return NextResponse.json(
      { error: "AI is not configured on this server." },
      { status: 503 }
    );
  }

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = aiRequestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid AI request", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const db = getDb();
  const membership = await getMembership(
    db,
    input.workspaceId,
    session.user.id
  );
  if (!membership) {
    return NextResponse.json(
      { error: "You are not a member of this workspace" },
      { status: 403 }
    );
  }

  const page = await getPage(db, input.pageId);
  if (!page || page.deletedAt || page.workspaceId !== input.workspaceId) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  const isSummarize = isSummarizeOnlyAction(input.action);
  const requiredPermission = isSummarize ? "ai:summarize" : "ai:use";
  if (!can(membership.role, requiredPermission)) {
    return NextResponse.json(
      { error: "You do not have permission to run this AI action" },
      { status: 403 }
    );
  }

  if (page.lockedAt && !isSummarize && !can(membership.role, "pages:lock")) {
    return NextResponse.json(
      { error: "This page is locked. Only summarize is available." },
      { status: 403 }
    );
  }

  const rateLimit = checkAiRateLimit({
    userId: session.user.id,
    workspaceId: input.workspaceId,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          rateLimit.message ??
          "Too many AI requests. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: rateLimit.retryAfterSeconds
          ? { "Retry-After": String(rateLimit.retryAfterSeconds) }
          : undefined,
      }
    );
  }

  const messages = buildAiMessages({
    action: input.action,
    pageTitle: input.pageTitle || page.title,
    pageContext: input.pageContext,
    selection: input.selection,
    messages: input.messages,
  });

  try {
    const stream = await streamChatCompletion({
      config: {
        baseUrl: env.AI_BASE_URL,
        apiKey: env.AI_API_KEY,
        model: env.AI_MODEL,
      },
      messages,
      signal: request.signal,
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    console.error("[ai] Request failed:", error);
    return NextResponse.json(
      { error: "Couldn't reach the AI provider. Please try again." },
      { status: 502 }
    );
  }
}
