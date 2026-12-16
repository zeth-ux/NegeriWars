import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

// Signed session cookie `nw_s`: base64url(JSON {d: deviceId, exp}) + "." + base64url(HMAC-SHA256).
// The deviceId used for caps always comes from here, never from the request body (CLAUDE.md rule 5).
// v1 will only mint this after a Turnstile check; in the MVP it's minted on first tap.

export const SESSION_COOKIE = "nw_s";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

type Payload = { d: string; exp: number };

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf).toString("base64url");
}

function sign(data: string, secret: string): string {
  return b64url(createHmac("sha256", secret).update(data).digest());
}

export function makeSession(secret: string, deviceId: string = randomUUID(), now = Date.now()): { token: string; payload: Payload } {
  const payload: Payload = { d: deviceId, exp: now + SESSION_TTL_MS };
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
    return p;
  } catch {
    return null;
  }
}

export function sessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET missing or shorter than 32 chars");
  return s;
}
