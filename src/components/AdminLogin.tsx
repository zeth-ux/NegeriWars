"use client";

import Link from "next/link";
import { useState } from "react";
import { isAdminDevice, setAdminDevice } from "@/lib/clientStore";
import AdminPanel from "./AdminPanel";

/** Hidden admin login. The server checks the key and flags the session; this only mirrors it for the UI. */
export default function AdminLogin() {
  const [key, setKey] = useState("");
  const [admin, setAdmin] = useState(() => isAdminDevice());
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async (body: object) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 403) return setMsg("Key salah.");
      if (!res.ok) return setMsg("Server tak sedia. Cuba lagi.");
      const { admin: on } = (await res.json()) as { admin: boolean };
      setAdminDevice(on);
      setAdmin(on);
      setKey("");
      setMsg(on ? "Mode admin ON. Tukar negeri sebanyak mana pun." : "Mode admin OFF.");
    } catch {
      setMsg("Line lemah. Cuba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pt-8 pb-10">
      <h1 className="title-pixel text-[36px] leading-none font-bold">Admin</h1>
      <section className="pixel-panel flex flex-col gap-3 p-5 text-[15px]">
        <p>
          Status: <b>{admin ? "ADMIN (tukar negeri tanpa had)" : "pemain biasa"}</b>
        </p>
        {!admin && (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (key) void send({ key });
            }}
          >
            <input
              type="password"
              autoComplete="current-password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="Admin key"
              aria-label="Admin key"
              className="border-4 border-[#2b2233] bg-white px-3 py-2 text-[16px]"
            />
            <button disabled={busy || !key} className="pixel-btn py-2 text-[18px] font-bold [--btn:#ffd23f] [--btn-d:#c98f17]">
              Masuk
            </button>
          </form>
        )}
        {admin && (
          <button disabled={busy} onClick={() => void send({ logout: true })} className="pixel-btn py-2 text-[16px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
            Keluar mode admin
          </button>
        )}
        {msg && <p className="font-bold">{msg}</p>}
        <p className="text-[13px] opacity-80">Admin boleh tukar negeri tanpa had dan kawal game kat bawah. Had tap harian kau tetap sama.</p>
      </section>
      {admin && (
        <AdminPanel
          onLoggedOut={() => {
            setAdminDevice(false);
            setAdmin(false);
            setMsg("Sesi admin dah tamat. Masuk balik dengan key.");
          }}
        />
      )}
      <Link href="/" className="pixel-btn self-start px-4 py-2 text-[15px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
        ← Balik main
      </Link>
    </main>
  );
}
