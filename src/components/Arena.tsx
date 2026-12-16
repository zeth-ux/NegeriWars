"use client";

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { STATES, type StateCode } from "@/config/states";
import { gapAbove, rankBoard, type Board } from "@/lib/board";
import { useGame, type Banner } from "@/hooks/useGame";
import Countdown from "./Countdown";
import { FullBoardSheet, MiniBoard } from "./Leaderboard";

const nf = new Intl.NumberFormat("en-MY");

const BANNER_COPY: Record<Exclude<Banner, null>, string> = {
  capped: "Rehat dulu, jari kau dah panas 🔥 Sambung esok!",
  paused: "Jap, server tengah cool down. Kejap lagi sambung 🙏",
  offline: "Line lemah… tap kau disimpan, nanti hantar.",
  not_configured: "Server belum siap (Redis belum setup). Tap kau disimpan dulu.",
};

type Props = {
  state: StateCode;
  notice: string | null;
  onDismissNotice: () => void;
  onSwitch: () => void;
  onSwitchDenied: (serverState: StateCode | null) => void;
};

/** Who passed us between the last two server boards, if anyone. */
function overtaker(prev: Board | null, now: Board, me: StateCode): StateCode | null {
  if (!prev) return null;
  const prevMine = prev[me];
  const nowMine = now[me];
  let best: StateCode | null = null;
  for (const code of Object.keys(now) as StateCode[]) {
    if (code === me) continue;
    if (prev[code] <= prevMine && now[code] > nowMine && (!best || now[code] > now[best])) best = code;
  }
  return best;
}

export default function Arena({ state, notice, onDismissNotice, onSwitch, onSwitchDenied }: Props) {
  const me = STATES[state];
  const game = useGame({ state, onSwitchDenied });
  const [sheet, setSheet] = useState(false);

  const rows = useMemo(() => rankBoard(game.board), [game.board]);
  const prevRanks = useMemo(() => {
    if (!game.prevBoard) return null;
    return Object.fromEntries(rankBoard(game.prevBoard).map((r) => [r.code, r.rank])) as Record<StateCode, number>;
  }, [game.prevBoard]);
  const myRow = rows.find((r) => r.code === state)!;
  const gap = gapAbove(rows, state);
  const passedBy = overtaker(game.prevBoard, game.serverBoard, state);
  const disabled = game.banner === "capped" || game.banner === "paused";

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault(); // no focus ring flicker / text selection
    game.tap();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      game.tap();
    }
  };
  const switchState = async () => {
    await game.flushNow();
    onSwitch();
  };

  let statusLine: React.ReactNode;
  if (!game.hasBoard) {
    statusLine = <>Tengah sambung ke server…</>;
  } else if (myRow.total === 0) {
    statusLine = <>Belum ada tap untuk {me.name}. Jadi yang pertama!</>;
  } else if (!gap) {
    statusLine = <>{me.name} tengah lead! Pertahankan! 🛡️</>;
  } else {
    statusLine = (
      <>
        <b>
          {me.name} #{myRow.rank}
        </b>{" "}
        · <span className="tabular">{nf.format(gap.gap)}</span> lagi nak potong {STATES[gap.above].name}
      </>
    );
  }

  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between border-b-[3px] border-ink bg-white px-4">
        <h1 className="font-display text-xl leading-none">
          <span className="text-brand-red">Negeri</span> <span className="text-brand-blue">Wars</span>
        </h1>
        <Countdown onMidnight={game.refresh} />
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pt-3">
        {notice && (
          <button onClick={onDismissNotice} className="sticker rounded-xl bg-brand-yellow px-3 py-2 text-left text-sm font-semibold">
            {notice} <span className="opacity-60">✕</span>
          </button>
        )}
        {game.banner && (
          <p role="status" className="sticker rounded-xl bg-white px-3 py-2 text-sm font-semibold">
            {BANNER_COPY[game.banner]}
          </p>
        )}
        {passedBy && !game.banner && (
          <p role="status" className="rounded-xl bg-brand-red px-3 py-1.5 text-center text-sm font-bold text-white">
            Alamak, {STATES[passedBy].name} potong! 😤
          </p>
        )}
        {game.hasBoard ? (
          <MiniBoard rows={rows} mine={state} prevRanks={prevRanks} onOpen={() => setSheet(true)} />
        ) : (
          <p className="py-8 text-center text-sm text-ink/60">Tengah load leaderboard…</p>
        )}
      </div>

      <section className="shrink-0 border-t-[3px] border-ink bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className="mb-3 text-center text-sm" aria-live="off">
          {statusLine}
        </p>
        <div className="flex flex-col items-center">
          <button
            type="button"
            disabled={disabled}
            aria-label={`Tekan untuk ${me.name}`}
            onPointerDown={onPointerDown}
            onKeyDown={onKeyDown}
            onContextMenu={(e) => e.preventDefault()}
            className="tap-button sticker font-display flex size-[min(52vw,210px)] items-center justify-center rounded-full text-5xl disabled:opacity-40"
            style={{ background: me.colour, color: me.text, borderWidth: 4, boxShadow: "6px 6px 0 var(--color-ink)" }}
          >
            TEKAN!
          </button>
          <p className="mt-3 text-sm">
            Tap kau hari ni: <span className="font-display tabular text-xl">{nf.format(game.myToday)}</span>
          </p>
          {/* Screen readers hear the confirmed count only after each flush, not every tap. */}
          <p className="sr-only" aria-live="polite">
            {nf.format(game.myConfirmed)} tap untuk {me.name}
          </p>
          <button onClick={switchState} className="mt-1 text-xs font-semibold text-ink/60 underline underline-offset-4">
            Tukar negeri ({me.short})
          </button>
        </div>
      </section>

      {sheet && <FullBoardSheet rows={rows} mine={state} prevRanks={prevRanks} onClose={() => setSheet(false)} />}
    </main>
  );
}
