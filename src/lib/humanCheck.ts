"use client";

// Turnstile on the phone. One check per 12 h session: get a token, POST /api/session, and the
// server sets the human-checked nw_s cookie. The widget stays hidden unless Cloudflare wants an
// interaction ("interaction-only"); then it shows in a small panel above the bottom bar.

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const LS_KEY = "nw.human"; // ms timestamp until our human-checked cookie is good
const MARGIN_MS = 5 * 60 * 1000;

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

export const humanCheckOn = SITE_KEY !== "";

let loading: Promise<Turnstile> | null = null;
let running: Promise<void> | null = null;

function loadScript(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => (window.turnstile ? ok(window.turnstile) : fail(new Error("turnstile missing")));
    s.onerror = () => {
      loading = null;
      fail(new Error("turnstile script failed"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

function getToken(ts: Turnstile): Promise<string> {
  return new Promise((ok, fail) => {
    const box = document.createElement("div");
    box.className = "human-check";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Check manusia");
    document.body.appendChild(box);
    let id = "";
    const done = (fn: () => void) => {
      if (id) ts.remove(id);
      box.remove();
      fn();
    };
    id = ts.render(box, {
      sitekey: SITE_KEY,
      action: "session",
      appearance: "interaction-only",
      theme: "light",
      language: "ms",
      callback: (token: string) => done(() => ok(token)),
      "error-callback": () => done(() => fail(new Error("turnstile error"))),
      "expired-callback": () => done(() => fail(new Error("turnstile expired"))),
      "before-interactive-callback": () => box.classList.add("show"),
    });
  });
}

function freshUntil(): number {
  try {
    return Number(localStorage.getItem(LS_KEY)) || 0;
  } catch {
    return 0;
  }
}

/**
 * Make sure this device has a human-checked session. Resolves at once when Turnstile is off or
 * we know the cookie is still good; `force` re-checks (the server said need_check).
 */
export function ensureHuman(force = false): Promise<void> {
  if (!humanCheckOn) return Promise.resolve();
  if (!force && freshUntil() - MARGIN_MS > Date.now()) return Promise.resolve();
  running ??= (async () => {
    try {
      const token = await getToken(await loadScript());
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) throw new Error(`session ${res.status}`);
      const { exp } = (await res.json()) as { exp: number };
      try {
        localStorage.setItem(LS_KEY, String(exp));
      } catch {}
    } finally {
      running = null;
    }
  })();
  return running;
}
