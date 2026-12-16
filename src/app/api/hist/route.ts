import { connection } from "next/server";
import { parseHist } from "@/lib/hist";
import { NotConfiguredError, keys, redis } from "@/lib/redis";

// GET /api/hist: every past weekly champion (Dewan Juara). History changes once a week,
// so the CDN keeps it 10 minutes: about one Redis command per 10 minutes, whatever the crowd.
export async function GET(req: Request) {
  await connection();
  if (new URL(req.url).search) {
    return Response.json({ error: "bad_request" }, { status: 400, headers: { "Cache-Control": "public, max-age=60" } });
  }
  try {
    const champions = parseHist(await redis().hgetall(keys.hist()).then(flat));
    return Response.json(
      { champions },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } },
    );
  } catch (err) {
    if (err instanceof NotConfiguredError) return Response.json({ error: "not_configured" }, { status: 503 });
    console.error("hist failed", err);
    return Response.json({ error: "server_error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}

/** @upstash/redis returns HGETALL as an object; parseHist takes the flat Redis form. */
function flat(obj: Record<string, unknown> | null): unknown[] {
  return obj ? Object.entries(obj).flatMap(([k, v]) => [k, String(v)]) : [];
}
