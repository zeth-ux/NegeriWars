"use client";

import { useState } from "react";
import { STATES, STATE_LIST, type StateCode } from "@/config/states";

type Props = {
  current: StateCode | null;
  /** Already switched today: can look, can't change. */
  locked: boolean;
  onChoose: (code: StateCode) => void;
  onCancel?: () => void;
};

export default function Picker({ current, locked, onChoose, onCancel }: Props) {
  const [selected, setSelected] = useState<StateCode | null>(null);
  const sel = selected ? STATES[selected] : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-6 pb-8">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-sm tracking-wide text-brand-red">NEGERI WARS</p>
          <h1 className="font-display text-3xl leading-tight">Kau wakil negeri mana?</h1>
          {locked ? (
            <p className="mt-1 text-sm font-medium">Dah tukar hari ni. Esok boleh tukar lagi 🙏</p>
          ) : (
            <p className="mt-1 text-sm text-ink/70">Tap untuk negeri kau. Reset tiap malam 12 MYT.</p>
          )}
        </div>
        {onCancel && (
          <button onClick={onCancel} className="sticker rounded-xl bg-white px-3 py-1.5 text-sm font-semibold">
            Batal
          </button>
        )}
      </header>

      <ul className="grid grid-cols-4 gap-2">
        {STATE_LIST.map((s) => {
          const isCurrent = s.code === current;
          const disabled = locked && !isCurrent;
          return (
            <li key={s.code}>
              <button
                disabled={disabled}
                onClick={() => (isCurrent ? onCancel?.() : setSelected(s.code))}
                className="sticker flex h-[4.5rem] w-full flex-col items-start justify-between rounded-xl px-1.5 py-1.5 text-left disabled:opacity-35"
                style={{ background: s.colour, color: s.text }}
              >
                <span className="text-[11px] font-bold opacity-80">{s.code}</span>
                <span className="font-display text-[13px] leading-[1.1] break-words">{s.short}</span>
                {isCurrent && <span className="sr-only">(negeri kau sekarang)</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {sel && (
        <div className="fixed inset-0 z-20 flex items-end bg-ink/40" onClick={() => setSelected(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="sheet-up sticker mx-auto w-full max-w-md rounded-t-3xl bg-cream px-5 pt-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-title" className="font-display text-2xl">
              Wakil{" "}
              <span className="rounded-lg px-2" style={{ background: sel.colour, color: sel.text }}>
                {sel.name}
              </span>
              ?
            </h2>
            <p className="mt-2 text-sm">Boleh tukar sekali je sehari.</p>
            <div className="mt-5 flex gap-3">
              <button
                onClick={() => setSelected(null)}
                className="sticker flex-1 rounded-2xl bg-white py-3 font-semibold"
              >
                Tak jadi
              </button>
              <button
                autoFocus
                onClick={() => onChoose(sel.code)}
                className="sticker font-display flex-[2] rounded-2xl py-3 text-xl"
                style={{ background: sel.colour, color: sel.text }}
              >
                Jom!
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
