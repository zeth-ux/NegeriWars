"use client";

import Link from "next/link";
import { useState } from "react";
import { STATES, STATE_LIST, type StateCode } from "@/config/states";
import Flag from "./Flag";
import { ArrowIcon, ClockIcon, InfoIcon } from "./Icons";

type Props = {
  current: StateCode | null;
  /** Already switched today: can look, can't change. */
  locked: boolean;
  onChoose: (code: StateCode) => void;
  onCancel?: () => void;
};

export default function Picker({ current, locked, onChoose, onCancel }: Props) {
  const [selected, setSelected] = useState<StateCode | null>(null);
  const [bump, setBump] = useState(0);
  const sel = selected ? STATES[selected] : null;

  const pick = (code: StateCode) => {
    setSelected(code);
    setBump((b) => b + 1);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pt-7 pb-8">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <p className="font-display text-[13px] font-extrabold tracking-[2px] text-lime [text-shadow:0_1px_0_#0E2233]">
            NEGERI WARS
          </p>
          <h1 className="font-display title-lime anim-idle text-[40px] leading-[0.95] font-black">Kau wakil negeri mana?</h1>
          <p className="mt-1 text-sm font-semibold text-white [text-shadow:0_1px_2px_rgba(14,34,51,.6)]">
            {locked ? "Dah tukar hari ni. Esok boleh tukar lagi." : "Tekan untuk negeri kau. Reset tiap malam 12 MYT."}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {onCancel ? (
            <button onClick={onCancel} className="min-h-11 rounded-full border-2 border-ink bg-white px-4 text-sm font-bold">
              Batal
            </button>
          ) : (
            <Link href="/about" aria-label="Pasal game ni" className="flex size-11 items-center justify-center rounded-full bg-white/85">
              <InfoIcon color="#0E2233" />
            </Link>
          )}
        </div>
      </header>

      <ul className="grid grid-cols-4 gap-2.5">
        {STATE_LIST.map((s, i) => {
          const isCurrent = s.code === current;
          const isSel = s.code === selected;
          const disabled = locked && !isCurrent;
          return (
            <li key={s.code} className="flex">
              <button
                disabled={disabled}
                onClick={() => (isCurrent ? onCancel?.() : pick(s.code))}
                aria-label={isCurrent ? `${s.name} (negeri kau sekarang)` : s.name}
                className={`card-bounce flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 pt-2.5 pb-2 disabled:opacity-40 ${
                  isSel || isCurrent
                    ? "bg-lime shadow-[0_0_0_3px_#0E2233,0_5px_0_3px_#0E2233]"
                    : "bg-white/85 shadow-[0_4px_0_rgba(14,34,51,.25),0_8px_18px_rgba(14,34,51,.12)]"
                }`}
              >
                <span key={isSel ? bump : 0} className={isSel ? "anim-jellyA" : ""}>
                  <Flag code={s.code} width={58} wave delay={`${(i % 4) * 0.25}s`} />
                </span>
                <span className="font-display text-center text-[11.5px] leading-[1.1] font-extrabold">{s.short}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {sel && (
        <div className="fixed inset-0 z-20 flex items-end bg-sky-deep/45" onClick={() => setSelected(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="anim-sheet mx-auto flex w-full max-w-md flex-col items-center gap-3.5 rounded-t-[28px] bg-cream px-5 pt-6 pb-8 shadow-[0_-10px_30px_rgba(14,34,51,.25)]"
            onClick={(e) => e.stopPropagation()}
          >
            <Flag code={sel.code} width={150} wave className="rounded-md shadow-[0_0_0_2px_#0E2233,0_6px_0_2px_rgba(14,34,51,.25)]" />
            <h2 id="confirm-title" className="font-display text-center text-[30px] leading-tight font-black">
              Wakil {sel.name}?
            </h2>
            <p className="flex items-center gap-1.5 text-sm text-ink-soft">
              <ClockIcon size={16} /> Boleh tukar sekali je sehari.
            </p>
            <div className="flex w-full gap-2.5">
              <button
                onClick={() => setSelected(null)}
                className="h-14 flex-1 rounded-2xl border-2 border-ink bg-white text-[15px] font-bold"
              >
                Tak jadi
              </button>
              <button
                autoFocus
                onClick={() => onChoose(sel.code)}
                className="font-display flex h-14 flex-[2] items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-lime text-[22px] font-black shadow-[0_5px_0_#0E2233] active:translate-y-1 active:shadow-[0_1px_0_#0E2233]"
              >
                Jom! <ArrowIcon color="#0E2233" />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
