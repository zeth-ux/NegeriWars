// What the admin panel may change in nw:cfg, and the safe range for each knob.
import { z } from "zod";
import { DEFAULT_CONFIG, type GameConfig } from "./gameConfig";

const int = (min: number, max: number) => z.number().int().min(min).max(max);

export const CfgPatch = z
  .object({
    flushMs: int(1000, 30_000),
    pollMs: int(1000, 30_000),
    maxPerBatch: int(10, 500),
    minIntervalMs: int(200, 30_000),
    deviceCap: int(100, 10_000_000),
    ipCap: int(1000, 100_000_000),
    paused: z.union([z.literal(0), z.literal(1)]),
  })
  .partial()
  .strict();
export type CfgPatch = z.infer<typeof CfgPatch>;

/** Live config: Redis values over the defaults. Junk or missing fields fall back to the default. */
export function mergeCfg(raw: Record<string, unknown> | null | undefined): GameConfig {
  const out = { ...DEFAULT_CONFIG };
  for (const k of Object.keys(out) as (keyof GameConfig)[]) {
    const n = Number(raw?.[k]);
    if (raw?.[k] !== undefined && raw?.[k] !== null && Number.isFinite(n)) out[k] = n;
  }
  return out;
}

/**
 * Checks a change against the current config. A batch must be allowed at least as often as
 * clients send one, or every batch would be turned away as too fast.
 */
export function checkPatch(current: GameConfig, patch: CfgPatch): string | null {
  const next = { ...current, ...patch };
  if (next.minIntervalMs > next.flushMs) return "minIntervalMs mesti ≤ flushMs (kalau tak, semua batch kena tolak)";
  // One batch must carry a fast tapper's taps for a whole flush, or they pile up unsent.
  const need = minBatchFor(next.flushMs);
  if (next.maxPerBatch < need) return `maxPerBatch mesti ≥ ${need} untuk flushMs ${next.flushMs} (kalau tak, tap laju tersangkut)`;
  return null;
}

/** Smallest batch that keeps up with a fast tapper (12 taps/s) for one flush. */
export const FAST_TAPS_PER_SEC = 12;
export const minBatchFor = (flushMs: number) => Math.ceil((flushMs / 1000) * FAST_TAPS_PER_SEC);

/** One-tap presets for launch day. Batch size grows with the interval (20 taps/s, the client's own limit). */
export const PRESETS: { id: string; label: string; note: string; patch: CfgPatch }[] = [
  { id: "normal", label: "Normal", note: "Setting biasa (3 s)", patch: { flushMs: 3000, pollMs: 3000, minIntervalMs: 1000, maxPerBatch: 60 } },
  { id: "busy", label: "Ramai", note: "Kurang request ~60% (8 s)", patch: { flushMs: 8000, pollMs: 8000, minIntervalMs: 1000, maxPerBatch: 160 } },
  { id: "viral", label: "Viral!", note: "Paling jimat (15 s)", patch: { flushMs: 15000, pollMs: 15000, minIntervalMs: 1000, maxPerBatch: 300 } },
];
