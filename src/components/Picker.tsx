"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { STATES, STATE_LIST, type StateCode } from "@/config/states";
import { paint } from "@/pixel/canvas";
import { mix, rgb } from "@/pixel/grid";
import { kerbau, KERBAU_SIZE, type KerbauGear } from "@/pixel/kerbau";
import { setMusicLevel } from "@/lib/music";
import Flag from "./Flag";
import { ArrowIcon, ClockIcon, InfoIcon } from "./Icons";

type Props = {
  current: StateCode | null;
  /** Pre-selected from an invite link. */
  suggested?: StateCode;
  /** Already switched this week: can look, can't change. */
  locked: boolean;
  onChoose: (code: StateCode) => void;
  onCancel?: () => void;
};

export function shade(hex: string) {
  const c = mix(rgb(hex), rgb("#000000"), 0.32);
  return `#${[c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** Static kerbau wearing a state's bandana. */
export function KerbauPortrait({ colour, scale, gear = [] }: { colour: string; scale: number; gear?: readonly KerbauGear[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) paint(ref.current, kerbau("happy", colour, shade(colour), gear));
  }, [colour, gear]);
  return <canvas ref={ref} className="pixelated anim-bob" style={{ width: KERBAU_SIZE.w * scale, height: KERBAU_SIZE.h * scale }} />;
}

export default function Picker({ current, suggested, locked, onChoose, onCancel }: Props) {
  // From an invite link: that state is ready to confirm (still the player's call).
  const [selected, setSelected] = useState<StateCode | null>(() => (suggested && suggested !== current && !locked ? suggested : null));
  const [bump, setBump] = useState(0);

  useEffect(() => {
    setMusicLevel(0.45);
  }, []);
  const sel = selected ? STATES[selected] : null;

  const pick = (code: StateCode) => {
    setSelected(code);
    setBump((b) => b + 1);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-3 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <p className="title-pixel text-[15px] font-bold tracking-[3px]">NEGERI WARS</p>
          <h1 className="title-pixel text-[38px] leading-[0.95] font-bold">Kau wakil negeri mana?</h1>
        </div>
        {onCancel ? (
          <button onClick={onCancel} className="pixel-btn shrink-0 px-3 py-2 text-[15px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
            Batal
          </button>
        ) : (
          <Link href="/about" aria-label="Pasal game ni" className="pixel-btn flex size-10 shrink-0 items-center justify-center [--btn:#f7e6c0] [--btn-d:#d9b97a]">
            <InfoIcon size={16} />
          </Link>
        )}
      </header>
      <p className="pixel-chip self-start text-[14px]">
        {locked ? "Dah tukar minggu ni. Isnin boleh tukar lagi." : "Tarik tali untuk negeri kau. Perang reset tiap Isnin."}
      </p>

      <ul className="grid grid-cols-4 gap-2">
        {STATE_LIST.map((s) => {
          const isCurrent = s.code === current;
          const isSel = s.code === selected;
          const disabled = locked && !isCurrent;
          return (
            <li key={s.code} className="flex">
              <button
                disabled={disabled}
                onClick={() => (isCurrent ? onCancel?.() : pick(s.code))}
                aria-label={isCurrent ? `${s.name} (negeri kau sekarang)` : s.name}
                className={`pixel-btn flex w-full flex-col items-center gap-1.5 px-1 pt-2.5 pb-2 disabled:opacity-40 ${
                  isSel || isCurrent ? "[--btn:#e4f84a] [--btn-d:#a9bd1f]" : "[--btn:#f7e6c0] [--btn-d:#d9b97a]"
                }`}
              >
                <span key={isSel ? bump : 0} className={isSel ? "anim-jellyA" : ""}>
                  <Flag code={s.code} width={52} className="pixel-ring" />
                </span>
                {/* Two lines reserved for every name, so "N. Sembilan" doesn't make its row taller. */}
                <span className="flex min-h-[2.1em] items-center text-center text-[12.5px] leading-[1.05] font-bold">{s.short}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {sel && (
        <div className="fixed inset-0 z-20 flex items-end bg-[#2b2233]/50" onClick={() => setSelected(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="pixel-panel anim-sheet mx-auto !mb-0 flex max-h-dvh w-full max-w-md flex-col items-center gap-3 overflow-y-auto px-5 pt-5 pb-[max(1.75rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-end gap-3 [@media(max-height:480px)]:hidden">
              <KerbauPortrait colour={sel.colour} scale={4} />
              <Flag code={sel.code} width={96} wave className="pixel-ring mb-6" />
            </div>
            <h2 id="confirm-title" className="text-center text-[30px] leading-tight font-bold">
              Wakil {sel.name}?
            </h2>
            <p className="flex items-center gap-1.5 text-[15px] text-ink-soft">
              <ClockIcon size={14} /> Boleh tukar sekali je seminggu.
            </p>
            <div className="flex w-full gap-2">
              <button onClick={() => setSelected(null)} className="pixel-btn h-14 flex-1 text-[17px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
                Tak jadi
              </button>
              <button autoFocus onClick={() => onChoose(sel.code)} className="pixel-btn flex h-14 flex-[2] items-center justify-center gap-2 text-[24px] font-bold">
                Jom! <ArrowIcon size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
