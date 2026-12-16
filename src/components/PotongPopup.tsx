"use client";

import { useEffect } from "react";
import { STATES, type StateCode } from "@/config/states";
import { potongLine, type PotongEvent } from "@/lib/potong";
import Flag from "./Flag";

export type Moment = PotongEvent & { id: number; rank: number };

type Props = {
  moment: Moment;
  state: StateCode;
  onShare: () => void;
  onRally: () => void;
  onDone: () => void;
};

/** Pops in at the top when your state overtakes another (brag card) or gets overtaken (call the gang). */
export default function PotongPopup({ moment, state, onShare, onRally, onDone }: Props) {
  useEffect(() => {
    const id = setTimeout(onDone, moment.kind === "gain" ? 7000 : 6000);
    return () => clearTimeout(id);
  }, [moment.id, moment.kind, onDone]);

  const me = STATES[state].short;
  const other = STATES[moment.other].short;
  const gain = moment.kind === "gain";

  return (
    <div
      key={moment.id}
      role="status"
      className={`pixel-panel anim-toast fixed top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 z-40 flex w-[min(22rem,calc(100vw-1.5rem))] -translate-x-1/2 flex-col gap-2 px-3 py-3 ${gain ? "" : "outline-4 outline-[#e0453a]"}`}
    >
      <div className="flex items-center gap-2">
        <Flag code={gain ? state : moment.other} width={40} className="pixel-ring shrink-0" />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <b className={`text-[22px] tracking-[1px] ${gain ? "text-[#e8173f]" : "text-[#c2362f]"}`}>{gain ? "POTONG!" : "ALAMAK!"}</b>
          <span className="text-[14px]">{gain ? potongLine(me, other, moment.rank) : `${other} potong ${me}. Jangan bagi!`}</span>
        </span>
        <button onClick={onDone} aria-label="Tutup" className="shrink-0 self-start px-1 text-[18px] leading-none font-bold opacity-60">
          ×
        </button>
      </div>
      {gain ? (
        <button onClick={onShare} className="pixel-btn py-2 text-[15px] font-bold [--btn:#ffd23f] [--btn-d:#c98f17]">
          Share kad &ldquo;Potong!&rdquo;
        </button>
      ) : (
        <button onClick={onRally} className="pixel-btn py-2 text-[15px] font-bold text-white [--btn:#25a35a] [--btn-d:#17733e]">
          Panggil geng {me}!
        </button>
      )}
    </div>
  );
}
