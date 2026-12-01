import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Container and Kubernetes probe. Deliberately unauthenticated and content-free:
 * it reports liveness only, never model names, storage paths, or configuration.
 */
export async function GET() {
  return NextResponse.json({ status: "ok" });
}
