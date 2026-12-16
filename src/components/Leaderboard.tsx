"use client";

import { STATES, type StateCode } from "@/config/states";
import type { Row } from "@/lib/board";
import Flag from "./Flag";
import { ListIcon } from "./Icons";

const nf = new Intl.NumberFormat("en-MY");

type Props = {
  rows: Row[];
  mine: StateCode;
  /** Rank per state at the previous server update, for ▲▼. */
  prevRanks: Partial<Record<StateCode, number>> | null;
};

export function BoardRow({ row, mine, prevRank, index }: { row: Row; mine: boolean; prevRank?: number; index: number }) {
  const s = STATES[row.code];
  const move = prevRank === undefined ? 0 : prevRank - row.rank;
  return (
    <li aria-current={mine ? "true" : undefined}>
      {/* Keyed by total: the row remounts when its score changes, so the wobble replays. */}
      <div
        key={row.total}
        className={`anim-jellyA flex items-center gap-2.5 rounded-[14px] px-2.5 py-[5px] ${
          mine ? "bg-lime shadow-[0_0_0_2px_#0E2233,0_3px_0_2px_#0E2233]" : "bg-white/70 shadow-[0_1px_0_rgba(14,34,51,.08)]"
        }`}
      >
        <span className="font-display w-5 text-center text-[17px] font-extrabold">{row.rank}</span>
        <Flag code={row.code} width={38} wave delay={`${(index % 4) * 0.3}s`} />
        <span className={`min-w-0 flex-1 truncate text-sm ${mine ? "font-bold" : "font-semibold"}`}>{s.name}</span>
        <span className="w-3 text-center text-[10px]" aria-hidden>
          {move > 0 ? <span className="text-green-700">▲</span> : move < 0 ? <span className="text-brand-red">▼</span> : null}
        </span>
        <span className="font-display tabular min-w-14 text-right text-[17px] font-extrabold">{nf.format(row.total)}</span>
      </div>
    </li>
  );
}

/** Compact: top 5 plus your row pinned if you're not in it. */
export function MiniBoard({ rows, mine, prevRanks, onOpen }: Props & { onOpen: () => void }) {
  const top = rows.slice(0, 5);
  const myRow = rows.find((r) => r.code === mine);
  const pinned = myRow && !top.some((r) => r.code === mine) ? myRow : null;
  const shown = pinned ? [...top, pinned] : top;
  return (
    <section aria-label="Leaderboard" className="glass flex flex-col gap-1.5 rounded-[22px] px-3 py-2.5">
      <h2 className="font-display px-1 text-base font-extrabold">Leaderboard hari ni</h2>
      <ol className="flex flex-col gap-1.5">
        {shown.map((r, i) => (
          <BoardRow key={r.code} row={r} index={i} mine={r.code === mine} prevRank={prevRanks?.[r.code]} />
        ))}
      </ol>
      <button
        onClick={onOpen}
        className="flex min-h-11 items-center justify-center gap-1.5 self-center px-3 text-[13px] font-bold underline underline-offset-4"
      >
        <ListIcon size={14} /> Tengok semua 16 negeri
      </button>
    </section>
  );
}

export function FullBoardSheet({ rows, mine, prevRanks, onClose }: Props & { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-20 flex items-end bg-sky-deep/45" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="board-title"
        className="anim-sheet mx-auto flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-[28px] bg-cream shadow-[0_-10px_30px_rgba(14,34,51,.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <h2 id="board-title" className="font-display text-2xl font-black">
            Leaderboard hari ni
          </h2>
          <button
            autoFocus
            onClick={onClose}
            className="min-h-11 rounded-full border-2 border-ink bg-white px-4 text-sm font-bold"
          >
            Tutup
          </button>
        </div>
        <ol className="flex flex-col gap-1.5 overflow-y-auto px-4 pb-6">
          {rows.map((r, i) => (
            <BoardRow key={r.code} row={r} index={i} mine={r.code === mine} prevRank={prevRanks?.[r.code]} />
          ))}
        </ol>
      </div>
    </div>
  );
}
