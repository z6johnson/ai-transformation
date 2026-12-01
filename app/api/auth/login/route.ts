import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  authMode,
  createSessionToken,
  isAllowedEmail,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; resetAt: number }>();

function rateLimit(key: string): boolean {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  current.count += 1;
  return current.count <= MAX_ATTEMPTS;
}

function safeNext(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export async function POST(req: NextRequest) {
  if (authMode() === "proxy") {
    return NextResponse.json({ error: "Password login is disabled. Use campus SSO." }, { status: 400 });
  }

  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  let body: { email?: string; password?: string; next?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";
  const forwarded = req.headers.get("x-forwarded-for") || "local";
  const key = `${forwarded.split(",")[0].trim()}|${email}`;
  if (!rateLimit(key)) {
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }

  if (!isAllowedEmail(email)) {
    return NextResponse.json({ error: "Use your @ucsd.edu address." }, { status: 403 });
  }

  const encoded = process.env.AUTH_PASSWORD_HASH;
  if (!encoded) {
    return NextResponse.json({ error: "Password login is not configured." }, { status: 503 });
  }
  if (!verifyPassword(password, encoded)) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }

  attempts.delete(key);
  const res = NextResponse.json({ ok: true, next: safeNext(body.next) });
  res.cookies.set(SESSION_COOKIE, createSessionToken(email), sessionCookieOptions());
  return res;
}
