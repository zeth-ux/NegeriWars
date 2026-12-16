import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { adminKeyOk } from "@/lib/admin";
import { SESSION_COOKIE, SESSION_COOKIE_OPTS, makeSession, readSession, sessionSecret } from "@/lib/session";

// POST /api/admin { key } -> marks this device's session as admin (unlimited state switches).
// POST /api/admin { logout: true } -> back to a normal player. No Redis call.
const Body = z.union([z.object({ key: z.string().min(1).max(256) }), z.object({ logout: z.literal(true) })]);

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
  const now = Date.now();
  const old = readSession(req.cookies.get(SESSION_COOKIE)?.value, secret, now);
  const data = parsed.data;
  const logout = "logout" in data;
  if (!("logout" in data) && !adminKeyOk(data.key)) {
    // slow down guessing a little; the key itself is long and random
    await new Promise((r) => setTimeout(r, 1000));
    return NextResponse.json({ error: "wrong_key" }, { status: 403 });
  }
  // The admin key also counts as the human check.
  const { token } = makeSession(secret, old?.d, now, logout ? { h: old?.h } : { h: 1, a: 1 });
  const res = NextResponse.json({ ok: true, admin: !logout }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(SESSION_COOKIE, token, SESSION_COOKIE_OPTS);
  return res;
}
