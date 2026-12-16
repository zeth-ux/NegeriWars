"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { STATES, type StateCode } from "@/config/states";
import { gapAbove, rankBoard, type Board } from "@/lib/board";
import { loadSoundOn, saveSoundOn } from "@/lib/feedback";
import { shareCard } from "@/lib/shareCard";
import { useGame, type Banner } from "@/hooks/useGame";
import Countdown from "./Countdown";
import Flag from "./Flag";
import { FlameIcon, InfoIcon, ListIcon, ShareIcon, SoundOffIcon, SoundOnIcon, SwapIcon, WifiOffIcon } from "./Icons";
import Kerbau from "./Kerbau";
import { FullBoardSheet } from "./Leaderboard";
import TugRing from "./TugRing";

const nf = new Intl.NumberFormat("en-MY");

const BANNER_COPY: Record<Exclude<Banner, null>, string> = {
  capped: "Kerbau penat! Had tap hari ni dah habis. Sambung esok!",
  paused: "Jap, server tengah rehat. Kejap lagi sambung.",
  offline: "Line lemah… tap kau disimpan, nanti hantar.",
  not_configured: "Server belum siap. Tap kau disimpan dulu.",
  human: "Check manusia tak lepas. Tap kau disimpan, cuba lagi jap.",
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

function ringSize() {
  return Math.round(Math.min(window.innerWidth - 36, 340, Math.max(250, window.innerHeight * 0.42)));
}

export default function Arena({ state, notice, onDismissNotice, onSwitch, onSwitchDenied }: Props) {
  const me = STATES[state];
  const game = useGame({ state, onSwitchDenied });
  const [sheet, setSheet] = useState(false);
  const [sound, setSound] = useState(loadSoundOn);
  const [size] = useState(ringSize);
  const [sharing, setSharing] = useState<string | null>(null);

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
  const share = async () => {
    setSharing("Tengah lukis kad…");
    try {
      const res = await shareCard({ state, myWeek: game.myWeek, rank: myRow.total > 0 ? myRow.rank : 0 });
      setSharing(res === "downloaded" ? "Kad dah download. Post kat story!" : null);
    } catch {
      setSharing("Alamak, tak jadi. Cuba lagi.");
    }
    setTimeout(() => setSharing(null), 2500);
  };

  let status: React.ReactNode;
  if (!game.hasBoard) status = <>Tengah sambung ke server…</>;
  else if (myRow.total === 0) status = <>Belum ada tap untuk {me.short}. Jadi yang pertama!</>;
  else if (!gap) status = <><b>{me.short} #1</b> minggu ni! Pertahankan!</>;
  else
    status = (
      <>
        <b>
          {me.short} #{myRow.rank}
        </b>{" "}
        · <span className="tabular">{nf.format(gap.gap)}</span> lagi potong {STATES[gap.above].short}
      </>
    );

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-stretch gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <header className="flex items-start justify-between gap-2">
        <h1 className="title-pixel text-[26px] leading-[0.85] font-bold tracking-wide">
          NEGERI
          <br />
          WARS
        </h1>
        <div className="flex items-center gap-1.5">
          <Countdown onReset={game.refresh} />
          <button onClick={toggleSound} aria-label={sound ? "Tutup bunyi" : "Buka bunyi"} aria-pressed={sound} className="pixel-btn flex size-10 items-center justify-center [--btn:#f7e6c0] [--btn-d:#d9b97a]">
            {sound ? <SoundOnIcon size={20} /> : <SoundOffIcon size={20} />}
          </button>
          <Link href="/about" aria-label="Pasal game ni" className="pixel-btn flex size-10 items-center justify-center [--btn:#f7e6c0] [--btn-d:#d9b97a]">
            <InfoIcon size={16} />
          </Link>
        </div>
      </header>

      {notice && (
        <button onClick={onDismissNotice} className="pixel-chip text-left text-sm">
          {notice} <span className="opacity-60">✕</span>
        </button>
      )}
      {game.banner && (
        <p role="status" className="pixel-chip flex items-center gap-2 text-sm">
          {(game.banner === "offline" || game.banner === "not_configured") && <WifiOffIcon size={16} />}
          {BANNER_COPY[game.banner]}
        </p>
      )}
      {passedBy && !game.banner && (
        <p role="status" className="pixel-chip anim-jellyA self-center !bg-brand-red text-center text-sm font-bold !text-white">
          Alamak, {STATES[passedBy].short} potong!
        </p>
      )}

      <p className="pixel-chip flex items-center gap-2 self-center text-[15px]">
        <FlameIcon size={14} color="#ff7a1a" />
        <span>{status}</span>
      </p>

      <div className="pt-3">
        <TugRing board={game.board} mine={state} size={size} crown={game.crown} />
      </div>

      <div className="mt-1 flex justify-center">
        <Kerbau me={me} disabled={disabled} sound={sound} onTap={game.tap} />
      </div>

      <section className="pixel-panel mt-auto flex items-center gap-2 px-4 py-3">
        <Flag code={state} width={34} className="pixel-ring" />
        <div className="flex min-w-0 flex-1 flex-col leading-none">
          <span className="text-[12px] text-ink-soft">Tap kau minggu ni</span>
          <span className="tabular text-[26px] font-bold">{nf.format(game.myWeek)}</span>
          <span className="sr-only" aria-live="polite">
            {nf.format(game.myConfirmed)} tap untuk {me.name}
          </span>
        </div>
        <button onClick={share} aria-label="Share kad" className="pixel-btn flex size-11 items-center justify-center [--btn:#ffd23f] [--btn-d:#c98f17]">
          <ShareIcon size={18} />
        </button>
        <button onClick={() => setSheet(true)} aria-label="Papan markah" className="pixel-btn flex size-11 items-center justify-center [--btn:#8fd3ff] [--btn-d:#4f9fcf]">
          <ListIcon size={18} />
        </button>
        <button onClick={switchState} aria-label="Tukar negeri" className="pixel-btn flex size-11 items-center justify-center [--btn:#f7e6c0] [--btn-d:#d9b97a]">
          <SwapIcon size={18} />
        </button>
      </section>

      {sharing && (
        <p role="status" className="pixel-chip fixed bottom-24 left-1/2 z-30 -translate-x-1/2 text-sm">
          {sharing}
        </p>
      )}
      {sheet && <FullBoardSheet rows={rows} mine={state} prevRanks={prevRanks} onClose={() => setSheet(false)} />}
    </main>
  );
}
