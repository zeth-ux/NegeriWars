"use client";

import { STATES, type StateCode } from "@/config/states";
import type { Row } from "@/lib/board";

const nf = new Intl.NumberFormat("en-MY");

type Props = {
  rows: Row[];
  mine: StateCode;
  /** Rank per state at the previous server update, for ▲▼. */
  prevRanks: Partial<Record<StateCode, number>> | null;
};

export function BoardRow({ row, mine, prevRank }: { row: Row; mine: boolean; prevRank?: number }) {
  const s = STATES[row.code];
  const move = prevRank === undefined ? 0 : prevRank - row.rank;
  return (
    <li
      className={`flex items-center gap-2 rounded-xl bg-white px-2 py-1.5 ${
        mine ? "border-[3px] border-ink shadow-[3px_3px_0_var(--color-ink)]" : "border border-ink/15"
      }`}
      aria-current={mine ? "true" : undefined}
    >
      <span className="font-display tabular w-6 text-center text-lg">{row.rank}</span>
      <span
        className="flex h-7 min-w-12 items-center justify-center rounded-lg px-1.5 text-xs font-bold"
        style={{ background: s.colour, color: s.text }}
      >
        {s.code}
      </span>
      <span className={`flex-1 truncate text-sm ${mine ? "font-bold" : "font-medium"}`}>
        {s.name}
        {mine && <span className="ml-1 text-xs font-bold text-brand-red">KAU</span>}
      </span>
      <span className="w-4 text-center text-xs" aria-hidden>
        {move > 0 ? <span className="text-green-700">▲</span> : move < 0 ? <span className="text-brand-red">▼</span> : null}
      </span>
      <span className="font-display tabular min-w-16 text-right text-lg">{nf.format(row.total)}</span>
    </li>
  );
}

/** Compact: top 5 plus your row pinned if you're not in it. */
export function MiniBoard({ rows, mine, prevRanks, onOpen }: Props & { onOpen: () => void }) {
  const top = rows.slice(0, 5);
  const myRow = rows.find((r) => r.code === mine);
  const pinned = myRow && !top.some((r) => r.code === mine) ? myRow : null;
  return (
    <section aria-label="Leaderboard">
      <ol className="flex flex-col gap-1.5">
        {top.map((r) => (
          <BoardRow key={r.code} row={r} mine={r.code === mine} prevRank={prevRanks?.[r.code]} />
        ))}
      </ol>
      {pinned && (
        <>
          <p className="py-0.5 text-center text-xs text-ink/50" aria-hidden>
            ⋯
          </p>
          <ol>
            <BoardRow row={pinned} mine prevRank={prevRanks?.[pinned.code]} />
          </ol>
        </>
      )}
      <button onClick={onOpen} className="mt-2 w-full py-1 text-center text-sm font-semibold underline underline-offset-4">
        Tengok semua 16 negeri
      </button>
    </section>
  );
}

export function FullBoardSheet({ rows, mine, prevRanks, onClose }: Props & { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-20 flex items-end bg-ink/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="board-title"
        className="sheet-up sticker mx-auto flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-3xl bg-cream"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <h2 id="board-title" className="font-display text-2xl">
            Leaderboard hari ni
          </h2>
          <button autoFocus onClick={onClose} className="sticker rounded-xl bg-white px-3 py-1 text-sm font-semibold">
            Tutup
          </button>
        </div>
        <ol className="flex flex-col gap-1.5 overflow-y-auto px-4 pb-6">
          {rows.map((r) => (
            <BoardRow key={r.code} row={r} mine={r.code === mine} prevRank={prevRanks?.[r.code]} />
          ))}
        </ol>
      </div>
    </div>
  );
}
