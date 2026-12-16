import { STATE_CODES, type StateCode } from "@/config/states";

export type Board = Record<StateCode, number>;

export type Row = { code: StateCode; total: number; rank: number };

export function emptyBoard(): Board {
  return Object.fromEntries(STATE_CODES.map((c) => [c, 0])) as Board;
}

/** Turn a Redis hash (object or flat [k, v, k, v] array) into a full board. Unknown keys are dropped. */
export function toBoard(raw: unknown): Board {
  const board = emptyBoard();
  let entries: [string, unknown][] = [];
  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) entries.push([String(raw[i]), raw[i + 1]]);
  } else if (raw && typeof raw === "object") {
    entries = Object.entries(raw);
  }
  for (const [k, v] of entries) {
    if (k in board) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) board[k as StateCode] = Math.floor(n);
    }
  }
  return board;
}

/** Sorted rows, highest first. Ties share a rank; order within a tie is by code. */
export function rankBoard(board: Board): Row[] {
  const rows = STATE_CODES.map((code) => ({ code, total: board[code] ?? 0 }));
  rows.sort((a, b) => b.total - a.total || a.code.localeCompare(b.code));
  let rank = 0;
  let prev = Number.NaN;
  return rows.map((r, i) => {
    if (r.total !== prev) rank = i + 1;
    prev = r.total;
    return { ...r, rank };
  });
}

/** Who is directly above `code` with a higher score, and by how much (gap to pass them = diff + 1). */
export function gapAbove(rows: Row[], code: StateCode): { above: StateCode; gap: number } | null {
  const idx = rows.findIndex((r) => r.code === code);
  if (idx <= 0) return null;
  const me = rows[idx];
  for (let i = idx - 1; i >= 0; i--) {
    if (rows[i].total > me.total) return { above: rows[i].code, gap: rows[i].total - me.total + 1 };
  }
  return null;
}
