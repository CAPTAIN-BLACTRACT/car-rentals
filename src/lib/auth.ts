import crypto from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { PublicUser, UserRole } from "./types";

const scryptAsync = promisify(crypto.scrypt);
const SCRYPT_KEYLEN = 64;

export const SESSION_COOKIE_NAME = "rcr_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  iat: number;
  exp: number;
}

const globalAuth = globalThis as unknown as {
  __ranaSessionSecret?: string;
  __ranaSessionWarned?: boolean;
};

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) return configured;

  if (!globalAuth.__ranaSessionSecret) {
    globalAuth.__ranaSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  if (!globalAuth.__ranaSessionWarned) {
    globalAuth.__ranaSessionWarned = true;
    console.warn(
      "[auth] SESSION_SECRET is not set. Using an ephemeral secret; set SESSION_SECRET in production so sessions persist across serverless instances.",
    );
  }
  return globalAuth.__ranaSessionSecret;
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function signTokenData(data: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, SCRYPT_KEYLEN)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export function hashPasswordSync(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;

  const expected = Buffer.from(hashHex, "hex");
  const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;

  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createSessionToken(user: PublicUser): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS,
  };

  const encoded = toBase64Url(JSON.stringify(payload));
  const signature = signTokenData(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(
  token: string | undefined,
): SessionPayload | null {
  if (!token) return null;
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0) return null;

  const encoded = token.slice(0, dotIndex);
  const signature = token.slice(dotIndex + 1);
  if (!encoded || !signature) return null;

  const expectedSig = signTokenData(encoded);
  const a = Buffer.from(signature);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionPayload;

    if (!payload.sub || !payload.email || !payload.role || !payload.exp) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp <= now) return null;

    return payload;
  } catch {
    return null;
  }
}

function parseCookieHeader(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  const cookiesList = header.split(";");
  for (const entry of cookiesList) {
    const eqIdx = entry.indexOf("=");
    if (eqIdx === -1) continue;
    const key = entry.slice(0, eqIdx).trim();
    if (key === name) {
      return decodeURIComponent(entry.slice(eqIdx + 1).trim());
    }
  }
  return undefined;
}

export function getSessionFromRequest(request: Request): SessionPayload | null {
  const token = parseCookieHeader(
    request.headers.get("cookie"),
    SESSION_COOKIE_NAME,
  );
  return verifySessionToken(token);
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  if (forwardedProto) return forwardedProto === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export function attachSessionCookie(
  response: NextResponse,
  request: Request,
  user: PublicUser,
): void {
  const token = createSessionToken(user);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(
  response: NextResponse,
  request: Request,
): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
}

export function isAdminAuthEnabled(): boolean {
  return Boolean(
    process.env.ADMIN_API_KEY && process.env.ADMIN_API_KEY.trim().length > 0,
  );
}

/**
 * Checks admin authorization for admin API routes:
 * 1. Allows a valid signed session cookie with role "admin".
 * 2. Otherwise checks ADMIN_API_KEY (open for local demo if unset).
 */
export function requireAdminAuth(request: Request): NextResponse | null {
  const session = getSessionFromRequest(request);
  if (session?.role === "admin") return null;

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
      { error: "Admin authentication required." },
      { status: 401 },
    );
  }

  const a = Buffer.from(providedKey);
  const b = Buffer.from(configuredKey);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json(
      { error: "Invalid admin credentials." },
      { status: 401 },
    );
  }

  return null;
}
