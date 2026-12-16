"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { STATES, type StateCode } from "@/config/states";
import { gapAbove, rankBoard, type Board } from "@/lib/board";
import { loadSoundOn, saveSoundOn } from "@/lib/feedback";
import { useGame, type Banner } from "@/hooks/useGame";
import Countdown from "./Countdown";
import { FullBoardSheet, MiniBoard } from "./Leaderboard";
import { FlameIcon, InfoIcon, SoundIcon, SwapIcon, WifiOffIcon } from "./Icons";
import TapButton from "./TapButton";

const nf = new Intl.NumberFormat("en-MY");

const BANNER_COPY: Record<Exclude<Banner, null>, string> = {
  capped: "Rehat dulu, jari kau dah panas. Sambung esok!",
  paused: "Jap, server tengah cool down. Kejap lagi sambung.",
  offline: "Line lemah… tap kau disimpan, nanti hantar.",
  not_configured: "Server belum siap. Tap kau disimpan dulu.",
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
  let best: StateCode | null = null;
  for (const code of Object.keys(now) as StateCode[]) {
    if (code === me) continue;
    if (prev[code] <= prev[me] && now[code] > now[me] && (!best || now[code] > now[best])) best = code;
  }
  return best;
}

export default function Arena({ state, notice, onDismissNotice, onSwitch, onSwitchDenied }: Props) {
  const me = STATES[state];
  const game = useGame({ state, onSwitchDenied });
  const [sheet, setSheet] = useState(false);
  const [sound, setSound] = useState(loadSoundOn);

  const rows = useMemo(() => rankBoard(game.board), [game.board]);
  const prevRanks = useMemo(() => {
    if (!game.prevBoard) return null;
    return Object.fromEntries(rankBoard(game.prevBoard).map((r) => [r.code, r.rank])) as Record<StateCode, number>;
  }, [game.prevBoard]);
  const myRow = rows.find((r) => r.code === state)!;
  const gap = gapAbove(rows, state);
  const passedBy = overtaker(game.prevBoard, game.serverBoard, state);
  const disabled = game.banner === "capped" || game.banner === "paused";

  const toggleSound = () => {
    setSound((on) => {
      saveSoundOn(!on);
      return !on;
    });
  };
  const switchState = async () => {
    await game.flushNow();
    onSwitch();
  };

  let status: React.ReactNode;
  if (!game.hasBoard) status = <>Tengah sambung ke server…</>;
  else if (myRow.total === 0) status = <>Belum ada tap untuk {me.name}. Jadi yang pertama!</>;
  else if (!gap) status = <><b>{me.name} #1</b> · tengah lead! Pertahankan!</>;
  else
    status = (
      <>
        <b>
          {me.name} #{myRow.rank}
        </b>{" "}
        · <span className="tabular">{nf.format(gap.gap)}</span> lagi nak potong {STATES[gap.above].name}
      </>
    );

  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <header className="flex shrink-0 items-center justify-between gap-2">
        <h1 className="font-display title-lime text-[28px] leading-[0.9] font-black tracking-tight">
          Negeri
          <br />
          Wars
        </h1>
        <div className="flex items-center gap-2">
          <Countdown onMidnight={game.refresh} />
          <button
            onClick={toggleSound}
            aria-label={sound ? "Tutup bunyi" : "Buka bunyi"}
            aria-pressed={sound}
            className="flex size-11 items-center justify-center rounded-full bg-white/85"
          >
            <SoundIcon on={sound} color="#0E2233" />
          </button>
          <Link href="/about" aria-label="Pasal game ni" className="flex size-11 items-center justify-center rounded-full bg-white/85">
            <InfoIcon color="#0E2233" />
          </Link>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {notice && (
          <button onClick={onDismissNotice} className="glass rounded-2xl px-3 py-2 text-left text-sm font-semibold">
            {notice} <span className="opacity-60">✕</span>
          </button>
        )}
        {game.banner && (
          <p role="status" className="glass flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold">
            {(game.banner === "offline" || game.banner === "not_configured") && <WifiOffIcon color="#0E2233" />}
            {BANNER_COPY[game.banner]}
          </p>
        )}
        {passedBy && !game.banner && (
          <p role="status" className="anim-jellyA rounded-2xl bg-brand-red px-3 py-1.5 text-center text-sm font-bold text-white shadow-[0_3px_0_#0E2233]">
            Alamak, {STATES[passedBy].name} potong!
          </p>
        )}
        {game.hasBoard ? (
          <MiniBoard rows={rows} mine={state} prevRanks={prevRanks} onOpen={() => setSheet(true)} />
        ) : (
          <p className="glass rounded-2xl py-8 text-center text-sm font-semibold">Tengah load leaderboard…</p>
        )}
      </div>

      <p className="flex shrink-0 items-center gap-2 self-center rounded-full bg-ink/80 px-3.5 py-2 text-center text-sm text-white">
        <FlameIcon />
        <span>{status}</span>
      </p>

      <div className="flex shrink-0 justify-center">
        <TapButton me={me} disabled={disabled} sound={sound} onTap={game.tap} />
      </div>

      <div className="flex shrink-0 items-center justify-between rounded-[18px] bg-white/85 px-3.5 py-2.5">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-ink-soft">Tap kau hari ni</span>
          <span className="font-display tabular text-2xl leading-tight font-extrabold">{nf.format(game.myToday)}</span>
          {/* Screen readers hear the confirmed count only after each flush, not every tap. */}
          <span className="sr-only" aria-live="polite">
            {nf.format(game.myConfirmed)} tap untuk {me.name}
          </span>
        </div>
        <button
          onClick={switchState}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-bold text-white"
        >
          <SwapIcon color="#E4F84A" /> Tukar negeri
        </button>
      </div>

      {sheet && <FullBoardSheet rows={rows} mine={state} prevRanks={prevRanks} onClose={() => setSheet(false)} />}
    </main>
  );
}
