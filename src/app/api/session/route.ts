import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/ip";
import { SESSION_COOKIE, SESSION_COOKIE_OPTS, makeSession, readSession, sessionSecret } from "@/lib/session";
import { turnstileEnabled, verifyTurnstile } from "@/lib/turnstile";

// POST /api/session { token } -> checks Turnstile once, sets the human-checked nw_s cookie.
// No Redis call. The device id is kept from a valid existing cookie, else a fresh random one.
const Body = z.object({ token: z.string().min(1).max(4096) });

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  let secret: string;
  try {
    secret = sessionSecret();
  } catch {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }
  if (turnstileEnabled() && !(await verifyTurnstile(parsed.data.token, clientIp(req.headers)))) {
    return NextResponse.json({ error: "check_failed" }, { status: 403 });
  }
  const now = Date.now();
  const old = readSession(req.cookies.get(SESSION_COOKIE)?.value, secret, now);
  // keep the admin flag if this device already had it
  const { token, payload } = makeSession(secret, old?.d, now, { h: 1, a: old?.a });
  const res = NextResponse.json({ ok: true, exp: payload.exp }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(SESSION_COOKIE, token, SESSION_COOKIE_OPTS);
  return res;
}
