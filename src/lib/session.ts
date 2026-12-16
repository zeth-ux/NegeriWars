import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

// Signed session cookie `nw_s`: base64url(JSON {d: deviceId, exp}) + "." + base64url(HMAC-SHA256).
// The deviceId used for caps always comes from here, never from the request body (CLAUDE.md rule 5).
// `h: 1` marks a session that passed Turnstile (/api/session). When Turnstile is on, /api/tap
// only accepts human-checked sessions; when it's off (local dev), /api/tap mints a plain one.

export const SESSION_COOKIE = "nw_s";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

type Payload = { d: string; exp: number; h?: 1; a?: 1 };
/** h: passed Turnstile; a: the game admin (unlimited state switches). */
export type SessionFlags = { h?: 1; a?: 1 };

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf).toString("base64url");
}

function sign(data: string, secret: string): string {
  return b64url(createHmac("sha256", secret).update(data).digest());
}

export function makeSession(
  secret: string,
  deviceId: string = randomUUID(),
  now = Date.now(),
  flags: SessionFlags = {},
): { token: string; payload: Payload } {
  const payload: Payload = { d: deviceId, exp: now + SESSION_TTL_MS, ...(flags.h ? { h: 1 } : {}), ...(flags.a ? { a: 1 } : {}) };
  const body = b64url(JSON.stringify(payload));
  return { token: `${body}.${sign(body, secret)}`, payload };
}

export function readSession(token: string | undefined, secret: string, now = Date.now()): Payload | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const mac = token.slice(dot + 1);
  const expected = sign(body, secret);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Payload;
    if (typeof p.d !== "string" || typeof p.exp !== "number" || p.exp <= now) return null;
    if ((p.h !== undefined && p.h !== 1) || (p.a !== undefined && p.a !== 1)) return null;
    return p;
  } catch {
    return null;
  }
}

/** Cookie options shared by every route that sets nw_s. */
export const SESSION_COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_TTL_MS / 1000,
};

export function sessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET missing or shorter than 32 chars");
  return s;
}
