import crypto from "node:crypto";
import { NextResponse } from "next/server";

export function isAdminAuthEnabled(): boolean {
  return Boolean(process.env.ADMIN_API_KEY && process.env.ADMIN_API_KEY.trim().length > 0);
}

/**
 * Checks the optional ADMIN_API_KEY env var on admin API routes.
 * - When ADMIN_API_KEY is unset: open for frictionless local demo/boilerplate testing.
 * - When ADMIN_API_KEY is set: requires `x-admin-key` header or `Authorization: Bearer <key>`.
 */
export function requireAdminAuth(request: Request): NextResponse | null {
  const configuredKey = process.env.ADMIN_API_KEY?.trim();
  if (!configuredKey) return null;

  const headerKey = request.headers.get("x-admin-key")?.trim();
  const authHeader = request.headers.get("authorization");
  const bearerKey = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : undefined;

  const providedKey = headerKey || bearerKey;
  if (!providedKey) {
    return NextResponse.json(
      { error: "Admin API key required." },
      { status: 401 },
    );
  }

  const a = Buffer.from(providedKey);
  const b = Buffer.from(configuredKey);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json(
      { error: "Invalid admin API key." },
      { status: 401 },
    );
  }

  return null;
}
