"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { STATES } from "@/config/states";
import { PRESETS, type CfgPatch } from "@/lib/adminCfg";
import { rankBoard, type Board } from "@/lib/board";
import type { GameConfig } from "@/lib/gameConfig";
import Flag from "./Flag";
import Num from "./Num";

type Snap = { week: string; cfg: GameConfig; board: Board; keys: number; serverTime: number };

const nf = new Intl.NumberFormat("en-MY");
const POLL_MS = 10_000;

const FIELDS: { k: keyof GameConfig; label: string; hint: string }[] = [
  { k: "flushMs", label: "Hantar tap tiap (ms)", hint: "Lagi besar = lagi jimat, papan lambat sikit" },
  { k: "pollMs", label: "Refresh papan tiap (ms)", hint: "Untuk orang yang tengok je" },
  { k: "minIntervalMs", label: "Jarak min antara batch (ms)", hint: "Mesti ≤ hantar tap" },
  { k: "maxPerBatch", label: "Max tap satu batch", hint: "" },
  { k: "deviceCap", label: "Had tap sehari / phone", hint: "" },
  { k: "ipCap", label: "Had tap sehari / IP", hint: "Tinggi sebab ramai kongsi IP (CGNAT)" },
];

/** Launch-day controls: pause, load presets, live numbers, and every knob in nw:cfg. */
export default function AdminPanel({ onLoggedOut }: { onLoggedOut: () => void }) {
  const [snap, setSnap] = useState<Snap | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Partial<Record<keyof GameConfig, string>>>({});
  const [rate, setRate] = useState<number | null>(null);
  const prev = useRef<{ total: number; t: number } | null>(null);

  const take = useCallback((s: Snap) => {
    const total = Object.values(s.board).reduce((a, b) => a + (b ?? 0), 0);
    const p = prev.current;
    if (p && s.serverTime > p.t && total >= p.total) setRate(((total - p.total) * 60_000) / (s.serverTime - p.t));
    prev.current = { total, t: s.serverTime };
    setSnap(s);
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/cfg", { cache: "no-store" });
      if (r.status === 403) return onLoggedOut();
      if (!r.ok) throw new Error(String(r.status));
      take(await r.json());
      setErr(null);
    } catch {
      setErr("Tak dapat baca server. Cuba lagi kejap.");
    }
  }, [onLoggedOut, take]);

  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    const id = setInterval(() => document.visibilityState === "visible" && void load(), POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [load]);

  const save = async (set: CfgPatch, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const r = await fetch("/api/admin/cfg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ set }),
      });
      const d = await r.json();
      if (r.status === 403) return onLoggedOut();
      if (!r.ok) return setErr(d.message ?? "Nilai tak sah.");
      take(d);
      setDraft({});
      setErr(null);
    } catch {
      setErr("Line lemah. Tak tersimpan.");
    } finally {
      setBusy(false);
    }
  };

  if (!snap) return <p className="pixel-panel p-5 text-[15px]">{err ?? "Tengah baca server…"}</p>;

  const { cfg } = snap;
  const rows = rankBoard(snap.board);
  const total = rows.reduce((a, r) => a + r.total, 0);
  const paused = cfg.paused === 1;
  const preset = PRESETS.find((p) => Object.entries(p.patch).every(([k, v]) => cfg[k as keyof GameConfig] === v));
  const dirty = Object.entries(draft).filter(([k, v]) => v !== "" && Number(v) !== cfg[k as keyof GameConfig]);

  return (
    <>
      <section className={`pixel-panel flex flex-col gap-3 p-4 ${paused ? "outline-4 outline-[#e0453a]" : ""}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="leading-tight">
            <p className="text-[12px] opacity-70">Status game</p>
            <p className={`text-[22px] font-bold ${paused ? "text-[#c2362f]" : "text-[#2f7d32]"}`}>{paused ? "BERHENTI" : "JALAN"}</p>
          </div>
          <button
            disabled={busy}
            onClick={() =>
              void save(
                { paused: paused ? 0 : 1 },
                paused ? "Sambung game? Semua orang boleh tap balik." : "Berhentikan game? Tap semua orang ditolak sampai kau sambung.",
              )
            }
            className={`pixel-btn px-4 py-2.5 text-[16px] font-bold ${paused ? "[--btn:#6fd36f] [--btn-d:#3f9a3f]" : "text-white [--btn:#e0453a] [--btn-d:#9c2a22]"}`}
          >
            {paused ? "Sambung" : "Pause"}
          </button>
        </div>
      </section>

      <section className="pixel-panel flex flex-col gap-2 p-4">
        <h2 className="text-[18px] font-bold">Beban server</h2>
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              disabled={busy || preset?.id === p.id}
              onClick={() => void save(p.patch)}
              className={`pixel-btn flex flex-col items-center gap-0.5 px-1 py-2 leading-tight ${preset?.id === p.id ? "[--btn:#ffd23f] [--btn-d:#c98f17]" : "[--btn:#f7e6c0] [--btn-d:#d9b97a]"}`}
            >
              <span className="text-[15px] font-bold">{p.label}</span>
              <span className="text-[10px] opacity-80">{p.note}</span>
            </button>
          ))}
        </div>
        <p className="text-[12px] leading-snug opacity-80">
          Phone pemain ikut setting baru dalam beberapa saat, tak payah deploy.
        </p>
      </section>

      <section className="pixel-panel flex flex-col gap-2 p-4">
        <h2 className="text-[18px] font-bold">Live minggu ni</h2>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat label="Jumlah tap" value={nf.format(total)} />
          <Stat label="Tap / minit" value={rate === null ? "…" : nf.format(Math.round(rate))} />
          <Stat label="Kunci Redis" value={nf.format(snap.keys)} />
        </div>
        <ol className="mt-1 flex flex-col gap-1">
          {rows.slice(0, 5).map((r) => (
            <li key={r.code} className="flex items-center gap-2 text-[14px]">
              <span className="w-5 text-right">
                <Num text={String(r.rank)} px={2} />
              </span>
              <Flag code={r.code} width={24} />
              <span className="flex-1 truncate">{STATES[r.code].short}</span>
              <Num text={nf.format(r.total)} px={2} />
            </li>
          ))}
        </ol>
        <p className="text-[12px] leading-snug opacity-80">
          Kunci Redis ≈ 2-3 untuk setiap phone aktif hari ni. Bil sebenar: Upstash console → Usage.
        </p>
      </section>

      <section className="pixel-panel flex flex-col gap-2 p-4">
        <h2 className="text-[18px] font-bold">Setting penuh</h2>
        {FIELDS.map((f) => (
          <label key={f.k} className="flex flex-col gap-0.5 text-[14px]">
            <span className="flex justify-between gap-2">
              <b>{f.label}</b>
              <span className="opacity-60">sekarang {nf.format(cfg[f.k])}</span>
            </span>
            <input
              inputMode="numeric"
              value={draft[f.k] ?? ""}
              placeholder={String(cfg[f.k])}
              onChange={(e) => setDraft((d) => ({ ...d, [f.k]: e.target.value.replace(/[^\d]/g, "") }))}
              className="border-4 border-[#2b2233] bg-white px-2 py-1.5 text-[16px]"
            />
            {f.hint && <span className="text-[11px] opacity-70">{f.hint}</span>}
          </label>
        ))}
        <button
          disabled={busy || dirty.length === 0}
          onClick={() => void save(Object.fromEntries(dirty.map(([k, v]) => [k, Number(v)])) as CfgPatch)}
          className="pixel-btn mt-1 py-2 text-[16px] font-bold [--btn:#ffd23f] [--btn-d:#c98f17]"
        >
          Simpan{dirty.length ? ` (${dirty.length})` : ""}
        </button>
      </section>
      {err && <p className="pixel-chip self-start font-bold text-[#c2362f]">{err}</p>}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="paper flex flex-col items-center gap-1 border-2 border-ink/20 px-1 py-2">
      <Num text={value} px={2} bold />
      <span className="text-[11px] leading-tight opacity-75">{label}</span>
    </div>
  );
}
