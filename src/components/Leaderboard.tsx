"use client";

import Link from "next/link";
import { STATES, type StateCode } from "@/config/states";
import type { Row } from "@/lib/board";
import Flag from "./Flag";
import { CrownIcon } from "./Icons";
import Num from "./Num";

const nf = new Intl.NumberFormat("en-MY");

type Props = {
  rows: Row[];
  mine: StateCode;
  /** Rank per state at the previous server update, for ▲▼. */
  prevRanks: Partial<Record<StateCode, number>> | null;
};

export function BoardRow({ row, mine, prevRank, max }: { row: Row; mine: boolean; prevRank?: number; max: number }) {
  const s = STATES[row.code];
  const move = prevRank === undefined ? 0 : prevRank - row.rank;
  const pct = max > 0 ? Math.max(2, Math.round((row.total / max) * 100)) : 0;
  return (
    <li aria-current={mine ? "true" : undefined}>
      <div key={row.total} className={`anim-jellyA relative flex items-center gap-2.5 px-2.5 py-1.5 ${mine ? "bg-lime" : "bg-parch-d/50"}`}>
        {/* progress bar in the state's colour */}
        <span aria-hidden className="absolute inset-y-0 left-0 opacity-25" style={{ width: `${pct}%`, background: s.colour }} />
        <span className="relative flex w-6 justify-center">{row.rank === 1 && row.total > 0 ? <CrownIcon size={18} color="#c98f17" /> : <Num text={String(row.rank)} px={2} bold />}</span>
        <Flag code={row.code} width={34} className="pixel-ring relative" />
        <span className={`relative min-w-0 flex-1 truncate text-[15px] ${mine ? "font-bold" : "font-normal"}`}>{s.name}</span>
        <span className="relative w-3 text-center text-[11px]" aria-hidden>
          {move > 0 ? <span className="text-green-700">▲</span> : move < 0 ? <span className="text-brand-red">▼</span> : null}
        </span>
        <span className="relative flex min-w-14 justify-end"><Num text={nf.format(row.total)} px={2} bold /></span>
      </div>
    </li>
  );
}

export function FullBoardSheet({ rows, mine, prevRanks, onClose }: Props & { onClose: () => void }) {
  const max = rows[0]?.total ?? 0;
  return (
    <div className="fixed inset-0 z-20 flex items-end bg-[#2b2233]/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="board-title"
        className="pixel-panel anim-sheet mx-auto !mb-0 flex max-h-[86dvh] w-full max-w-md flex-col px-3 pt-4 pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-2 pb-3">
          <h2 id="board-title" className="text-[24px] font-bold">
            Papan minggu ni
          </h2>
          <button autoFocus onClick={onClose} className="pixel-btn min-h-10 px-4 text-[15px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
            Tutup
          </button>
        </div>
        <ol className="flex flex-col gap-1 overflow-y-auto px-1">
          {rows.map((r) => (
            <BoardRow key={r.code} row={r} max={max} mine={r.code === mine} prevRank={prevRanks?.[r.code]} />
          ))}
        </ol>
        <Link href="/juara" className="pixel-btn mx-2 mt-3 flex items-center justify-center gap-2 py-2.5 text-[15px] font-bold [--btn:#ffd23f] [--btn-d:#c98f17]">
          <CrownIcon size={16} color="#2b2233" /> Dewan Juara: semua juara lepas
        </Link>
      </div>
    </div>
  );
}
