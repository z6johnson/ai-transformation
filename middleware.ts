/**
 * One gate for every page and API route except health, login, and static assets.
 *
 * Production uses AUTH_MODE=proxy: the DSMLP ingress auth proxy authenticates the
 * user and injects an email header. The app enforces the ucsd.edu domain and fails
 * closed when the header is absent. Password mode is an interim local/pre-proxy
 * bridge using a signed, HttpOnly session cookie.
 */
import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE = "dsmlp_session";
const PUBLIC_PATHS = new Set(["/login", "/api/auth/login", "/api/auth/logout", "/api/health"]);

function allowedDomain(): string {
  return (process.env.AUTH_ALLOWED_DOMAIN || "ucsd.edu").trim().toLowerCase().replace(/^@/, "");
}

function isAllowedEmail(email: string): boolean {
  const value = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(value)) return false;
  return value.endsWith(`@${allowedDomain()}`);
}

function fromB64url(value: string): ArrayBuffer {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer as ArrayBuffer;
}

async function verifySession(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      fromB64url(signature),
      new TextEncoder().encode(payload),
    );
    if (!valid) return null;
    const parsed = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as {
      email?: string;
      exp?: number;
    };
    if (!parsed.email || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return isAllowedEmail(parsed.email) ? parsed.email.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

async function resolveIdentity(req: NextRequest): Promise<string | null> {
  if (process.env.AUTH_MODE === "proxy") {
    const headerName = (process.env.AUTH_HEADER || "x-auth-request-email").toLowerCase();
    const email = req.headers.get(headerName);
    const sharedSecret = process.env.AUTH_PROXY_SECRET;
    if (sharedSecret && req.headers.get("x-auth-proxy-secret") !== sharedSecret) return null;
    if (!email || !isAllowedEmail(email)) return null;
    return email.trim().toLowerCase();
  }
  return verifySession(req.cookies.get(SESSION_COOKIE)?.value);
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const identity = await resolveIdentity(req);
  if (identity) {
    const headers = new Headers(req.headers);
    headers.set("x-practice-actor", identity);
    return NextResponse.next({ request: { headers } });
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const login = req.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
