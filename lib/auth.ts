/** Server-side session and password helpers. Node runtime only. */
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "dsmlp_session";
export const SESSION_TTL_SECONDS = 12 * 60 * 60;

export function authMode(): "proxy" | "password" {
  return process.env.AUTH_MODE === "proxy" ? "proxy" : "password";
}

export function allowedDomain(): string {
  return (process.env.AUTH_ALLOWED_DOMAIN || "ucsd.edu").trim().toLowerCase().replace(/^@/, "");
}

export function isAllowedEmail(email: string): boolean {
  const value = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(value)) return false;
  return value.endsWith(`@${allowedDomain()}`);
}

function sessionSecret(): string {
  const value = process.env.AUTH_SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SESSION_SECRET must be set to at least 32 characters.");
  }
  return value;
}

function b64url(value: Buffer): string {
  return value.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(value: string): Buffer {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  return Buffer.from(padded, "base64");
}

export type Session = { email: string; iat: number; exp: number };

export function createSessionToken(email: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = b64url(Buffer.from(JSON.stringify({ email, iat: now, exp: now + SESSION_TTL_SECONDS })));
  const signature = createHmac("sha256", sessionSecret()).update(payload).digest();
  return `${payload}.${b64url(signature)}`;
}

export function verifySessionToken(token: string | undefined): Session | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  try {
    const expected = createHmac("sha256", sessionSecret()).update(payload).digest();
    const actual = fromB64url(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const parsed = JSON.parse(fromB64url(payload).toString("utf8")) as Session;
    if (!parsed.email || !isAllowedEmail(parsed.email)) return null;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.AUTH_COOKIE_SECURE
      ? process.env.AUTH_COOKIE_SECURE === "true"
      : process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

/** Format: scrypt$<salt-base64>$<hash-base64>. Generate with scripts/hash-password.mjs. */
export function verifyPassword(password: string, encoded: string): boolean {
  const [scheme, salt, hash] = encoded.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  try {
    const saltBytes = Buffer.from(salt, "base64");
    const expected = Buffer.from(hash, "base64");
    const actual = scryptSync(password, saltBytes, expected.length || 64);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}
