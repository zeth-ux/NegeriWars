import { connection } from "next/server";
import type { BoardResponse } from "@/lib/api";
import { toBoard } from "@/lib/board";
import { DEFAULT_CONFIG } from "@/lib/gameConfig";
import { mytWeek } from "@/lib/mytDay";
import { NotConfiguredError, keys, lua, redis } from "@/lib/redis";

// GET /api/board: this week's totals. CDN-cached for 2 s so most polls never reach Redis.
export async function GET() {
  await connection();
  try {
    const now = Date.now();
    const week = mytWeek(new Date(now));
    const script = redis().createScript(lua("board"), { readonly: true });
    const raw = (await script.exec([keys.week(week), keys.cfg()], [])) as unknown[];
    const pollMs = Number(raw?.[1]) || DEFAULT_CONFIG.pollMs;
    const body: BoardResponse = {
      week,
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
