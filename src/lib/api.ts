import { z } from "zod";
import { STATE_CODES, isStateCode, type StateCode } from "@/config/states";
import { toBoard, type Board } from "./board";
import { DEFAULT_CONFIG } from "./gameConfig";

// Shared request/response shapes for /api/tap and /api/board (client + server).

export const TapRequest = z.object({
  state: z.enum(STATE_CODES),
  n: z.number().int().min(1).max(1000),
  seq: z.number().int().min(0).optional(),
});
export type TapRequest = z.infer<typeof TapRequest>;

export type TapStatus = "ok" | "capped" | "paused" | "slow" | "switch_denied";

export type TapResponse = {
  status: TapStatus;
  accepted: number;
  /** This device's taps this week (for its current state). */
  myWeek: number;
  myState: StateCode | null;
  /** Week id: its Monday, YYYY-MM-DD MYT. */
  week: string;
  board: Board;
  flushMs: number;
  pollMs: number;
  /** Most taps the server takes in one batch (live nw:cfg value). */
  maxPerBatch: number;
};

/** Last week's winner (null when nobody tapped). */
export type Crown = { state: StateCode; total: number; week: string } | null;

export type BoardResponse = {
  week: string;
  crown: Crown;
  board: Board;
  serverTime: number;
  pollMs: number;
  paused: boolean;
};

/** Parse board.lua's crown string "CODE:total". */
export function parseCrown(raw: unknown, week: string): Crown {
  const [code, total] = String(raw ?? "").split(":");
  const n = Number(total);
  return isStateCode(code) && n > 0 ? { state: code, total: n, week } : null;
}

const STATUSES: TapStatus[] = ["ok", "capped", "paused", "slow", "switch_denied"];

/** Parse the raw reply of src/lua/tap.lua. */
export function parseTapReply(raw: unknown, week: string): TapResponse {
  if (!Array.isArray(raw) || raw.length < 7) throw new Error("bad tap reply");
  const [status, accepted, mine, myState, flushMs, pollMs, weekHash, maxPerBatch] = raw;
  const s = String(status) as TapStatus;
  if (!STATUSES.includes(s)) throw new Error(`bad tap status ${String(status)}`);
  return {
    status: s,
    accepted: Number(accepted) || 0,
    myWeek: Number(mine) || 0,
    myState: isStateCode(myState) ? myState : null,
    week,
    board: toBoard(weekHash),
    flushMs: Number(flushMs) || 2000,
    pollMs: Number(pollMs) || 3000,
    maxPerBatch: Number(maxPerBatch) || DEFAULT_CONFIG.maxPerBatch,
  };
}
