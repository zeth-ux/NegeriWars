import { NextResponse, type NextRequest } from "next/server";
import { connection } from "next/server";
import { CfgPatch, checkPatch, mergeCfg } from "@/lib/adminCfg";
import { toBoard } from "@/lib/board";
import { mytWeek } from "@/lib/mytDay";
import { NotConfiguredError, keys, redis } from "@/lib/redis";
import { SESSION_COOKIE, readSession, sessionSecret } from "@/lib/session";

// Admin control panel API. Only a session the admin key flagged (a: 1 in the signed nw_s cookie).
// GET  -> live config + this week's board + key count (3 commands, one pipeline round trip)
// POST { set: {...} } -> change nw:cfg (1 command). Never on the player hot path.

const NO_STORE = { "Cache-Control": "no-store" };

function isAdmin(req: NextRequest): boolean {
  try {
    return readSession(req.cookies.get(SESSION_COOKIE)?.value, sessionSecret())?.a === 1;
  } catch {
    return false;
  }
}

function fail(err: unknown) {
  if (err instanceof NotConfiguredError) return NextResponse.json({ error: "not_configured" }, { status: 503, headers: NO_STORE });
  console.error("admin cfg failed", err);
  return NextResponse.json({ error: "server_error" }, { status: 500, headers: NO_STORE });
}

async function snapshot() {
  const week = mytWeek();
  const p = redis().pipeline();
  p.hgetall(keys.cfg());
  p.hgetall(keys.week(week));
  p.dbsize();
  const [cfg, board, dbsize] = (await p.exec()) as [Record<string, unknown> | null, Record<string, unknown> | null, number];
  const flat = board ? Object.entries(board).flatMap(([k, v]) => [k, String(v)]) : [];
  return { week, cfg: mergeCfg(cfg), board: toBoard(flat), keys: Number(dbsize) || 0, serverTime: Date.now() };
}

export async function GET(req: NextRequest) {
  await connection();
  if (!isAdmin(req)) return NextResponse.json({ error: "not_admin" }, { status: 403, headers: NO_STORE });
  try {
    return NextResponse.json(await snapshot(), { headers: NO_STORE });
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "not_admin" }, { status: 403, headers: NO_STORE });
  // The cookie is SameSite=Lax already; refuse other sites outright too.
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) return NextResponse.json({ error: "bad_origin" }, { status: 403, headers: NO_STORE });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400, headers: NO_STORE });
  }
  const parsed = CfgPatch.safeParse((body as { set?: unknown })?.set);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "bad_request" }, { status: 400, headers: NO_STORE });
  }
  try {
    const current = mergeCfg((await redis().hgetall(keys.cfg())) as Record<string, unknown> | null);
    const problem = checkPatch(current, parsed.data);
    if (problem) return NextResponse.json({ error: "invalid", message: problem }, { status: 400, headers: NO_STORE });
    await redis().hset(keys.cfg(), parsed.data);
    console.info("admin cfg change", parsed.data);
    return NextResponse.json(await snapshot(), { headers: NO_STORE });
  } catch (err) {
    return fail(err);
  }
}
