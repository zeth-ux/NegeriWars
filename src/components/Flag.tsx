import Image from "next/image";
import type { StateCode } from "@/config/states";

type Props = {
  code: StateCode;
  /** Width in px; height is half (all state flags are 2:1). */
  width: number;
  wave?: boolean;
  delay?: string;
  className?: string;
};

/** Real state flag from public/flags (Wikimedia Commons, see public/flags/CREDITS.md). Decorative: names are always shown next to it. */
export default function Flag({ code, width, wave = false, delay, className = "" }: Props) {
  return (
    <Image
      src={`/flags/${code}.svg`}
      alt=""
      width={width}
      height={width / 2}
      unoptimized
      draggable={false}
      className={`shrink-0 ${wave ? "anim-flutter" : ""} ${className}`}
      style={delay ? { animationDelay: delay } : undefined}
    />
  );
}
