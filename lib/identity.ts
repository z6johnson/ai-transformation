import { headers } from "next/headers";

/**
 * The authenticated identity injected by middleware. The environment fallback is
 * only for local tooling and for requests that never crossed the gate (for example
 * a build-time render with no session).
 */
export async function getActor(): Promise<string> {
  const requestHeaders = await headers();
  return (requestHeaders.get("x-practice-actor") || process.env.PRACTICE_ACTOR || "unknown").trim();
}
