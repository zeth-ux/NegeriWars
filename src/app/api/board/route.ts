import { connection } from "next/server";
import { parseCrown, type BoardResponse } from "@/lib/api";
import { toBoard } from "@/lib/board";
import { DEFAULT_CONFIG } from "@/lib/gameConfig";
import { mytLastWeek, mytWeek } from "@/lib/mytDay";
import { NotConfiguredError, keys, lua, redis } from "@/lib/redis";

// GET /api/board: this week's totals. CDN-cached for 2 s so most polls never reach Redis.
export async function GET(req: Request) {
  await connection();
  // Any query string would dodge the CDN cache and hit Redis every time: refuse it.
  if (new URL(req.url).search) {
    return Response.json({ error: "bad_request" }, { status: 400, headers: { "Cache-Control": "public, max-age=60" } });
  }
  try {
    const now = Date.now();
    const week = mytWeek(new Date(now));
    const lastWeek = mytLastWeek(new Date(now));
    // Not read-only: the first read of a week freezes last week's crown into history.
    const script = redis().createScript(lua("board"));
    const raw = (await script.exec([keys.week(week), keys.cfg(), keys.week(lastWeek), keys.hist()], [lastWeek])) as unknown[];
    const pollMs = Number(raw?.[1]) || DEFAULT_CONFIG.pollMs;
    const body: BoardResponse = {
      week,
      crown: parseCrown(raw?.[3], lastWeek),
      board: toBoard(raw?.[0]),
      serverTime: now,
      pollMs,
      paused: Number(raw?.[2]) === 1,
    };
    return Response.json(body, {
      headers: { "Cache-Control": "public, s-maxage=2, stale-while-revalidate=5" },
    });
  } catch (err) {
    if (err instanceof NotConfiguredError) {
      return Response.json({ error: "not_configured" }, { status: 503 });
    }
    console.error("board failed", err);
    return Response.json({ error: "server_error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
