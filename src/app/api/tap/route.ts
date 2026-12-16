import { NextResponse, type NextRequest } from "next/server";
import { TapRequest, parseTapReply } from "@/lib/api";
import { mytDay, mytWeek } from "@/lib/mytDay";
import { NotConfiguredError, TTL, keys, lua, redis } from "@/lib/redis";
import { SESSION_COOKIE, SESSION_COOKIE_OPTS, SESSION_TTL_MS, makeSession, readSession, sessionSecret } from "@/lib/session";
import { turnstileEnabled } from "@/lib/turnstile";
import { clientIp, hashIp } from "@/lib/ip";
import { tooSoon } from "@/lib/throttle";

// POST /api/tap { state, n, seq } -> one Lua call (CLAUDE.md rule 6). Response carries the board.
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }
  const parsed = TapRequest.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { state, n } = parsed.data;

  try {
    const secret = sessionSecret();
    const now = Date.now();
    // Device identity comes from the signed cookie only. Re-issue when missing/invalid or past half-life.
    let session = readSession(req.cookies.get(SESSION_COOKIE)?.value, secret, now);
    let newToken: string | null = null;
    // Bot check: with Turnstile on, only human-checked sessions may tap (no Redis call spent on the rest).
    if (turnstileEnabled() && !session?.h) {
      return NextResponse.json({ error: "need_check" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }
    if (!session) {
      const made = makeSession(secret, undefined, now);
      session = made.payload;
      newToken = made.token;
    } else if (session.exp - now < SESSION_TTL_MS / 2) {
      newToken = makeSession(secret, session.d, now, { h: session.h, a: session.a }).token;
    }

    // Real clients send a batch every few seconds; anything faster is a script. Turn it away
    // here for free instead of paying for a Redis call that would answer "slow" anyway.
    if (tooSoon(session.d, 800, now)) {
      return NextResponse.json({ error: "slow" }, { status: 429, headers: { "Cache-Control": "no-store" } });
    }

    const day = mytDay(new Date(now));
    const week = mytWeek(new Date(now));
    const ipHash = hashIp(clientIp(req.headers), process.env.IP_HASH_SALT ?? "");
    const script = redis().createScript(lua("tap"));
    const raw = await script.exec(
      [keys.cfg(), keys.dev(day, session.d), keys.ip(day, ipHash), keys.week(week), keys.player(week, session.d)],
      [state, String(n), String(now), String(TTL.device), String(TTL.week), session.a === 1 ? "1" : "0"],
    );
    const res = NextResponse.json(parseTapReply(raw, week), {
      headers: { "Cache-Control": "no-store" },
    });
    if (newToken) {
      res.cookies.set(SESSION_COOKIE, newToken, SESSION_COOKIE_OPTS);
    }
    return res;
  } catch (err) {
    if (err instanceof NotConfiguredError) {
      return NextResponse.json({ error: "not_configured" }, { status: 503 });
    }
    console.error("tap failed", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
