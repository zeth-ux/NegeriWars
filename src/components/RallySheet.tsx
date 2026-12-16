"use client";

import { useState } from "react";
import { STATES, type StateCode } from "@/config/states";
import type { Row } from "@/lib/board";
import { rallyPath, rallyText } from "@/lib/rally";
import Flag from "./Flag";
import { ShareIcon } from "./Icons";

type Props = {
  state: StateCode;
  rows: Row[];
  onCard: () => void;
  onShared: () => void;
  onClose: () => void;
};

/** "Panggil geng": send your state's invite link (/n/KDH) with a message that fits the board. */
export default function RallySheet({ state, rows, onCard, onShared, onClose }: Props) {
  const st = STATES[state];
  const url = `${location.origin}${rallyPath(state)}`;
  const msg = rallyText(state, rows);
  const [copied, setCopied] = useState(false);

  const whatsapp = () => {
    onShared();
    window.open(`https://wa.me/?text=${encodeURIComponent(`${msg}\n${url}`)}`, "_blank", "noopener");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${msg}\n${url}`);
      setCopied(true);
      onShared();
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  const other = async () => {
    try {
      await navigator.share({ text: msg, url });
      onShared();
    } catch {}
  };
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <div className="fixed inset-0 z-20 flex items-end bg-[#2b2233]/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rally-title"
        className="pixel-panel anim-sheet mx-auto !mb-0 flex w-full max-w-md flex-col gap-3 px-4 pt-4 pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="rally-title" className="flex items-center gap-2 text-[22px] leading-tight font-bold">
            <Flag code={state} width={34} className="pixel-ring" />
            Panggil geng {st.short}
          </h2>
          <button onClick={onClose} className="pixel-btn shrink-0 px-3 py-1.5 text-[14px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
            Tutup
          </button>
        </div>

        <div className="paper flex flex-col gap-1 border-2 border-ink/20 px-3 py-2 text-[14px] leading-snug">
          <p>{msg}</p>
          <p className="truncate text-[13px] font-bold text-[#1f5fa8]">{url.replace(/^https?:\/\//, "")}</p>
        </div>
        <p className="text-[12px] leading-snug opacity-80">
          Link ni ada gambar {st.short} sendiri. Kawan yang buka terus dapat {st.short} siap pilih.
        </p>

        <button onClick={whatsapp} className="pixel-btn py-3 text-[18px] font-bold text-white [--btn:#25a35a] [--btn-d:#17733e]">
          Hantar kat WhatsApp
        </button>
        <div className={`grid gap-2 ${canShare ? "grid-cols-2" : "grid-cols-1"}`}>
          <button onClick={copy} className="pixel-btn py-2.5 text-[15px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
            {copied ? "Dah salin!" : "Salin link"}
          </button>
          {canShare ? (
            <button onClick={other} className="pixel-btn flex items-center justify-center gap-1.5 py-2.5 text-[15px] font-bold [--btn:#8fd3ff] [--btn-d:#4f9fcf]">
              <ShareIcon size={15} /> App lain
            </button>
          ) : null}
        </div>
        <button onClick={onCard} className="pixel-btn py-2.5 text-[15px] font-bold [--btn:#ffd23f] [--btn-d:#c98f17]">
          Share kad gambar (untuk story)
        </button>
      </div>
    </div>
  );
}
