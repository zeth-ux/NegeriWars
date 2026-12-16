"use client";

import { useCallback, useState } from "react";
import { STATES, type StateCode } from "@/config/states";
import { isAdminDevice, loadChangedOn, loadState, saveChangedOn, saveState } from "@/lib/clientStore";
import { mytWeek } from "@/lib/mytDay";
import Arena from "./Arena";
import Landing from "./Landing";
import Picker from "./Picker";

/** `rally`: the state of the invite link this visit came from (/n/KDH), if any. */
export default function Game({ rally }: { rally?: StateCode }) {
  const [state, setState] = useState<StateCode | null>(() => loadState());
  const [picking, setPicking] = useState(false);
  // Landing shows once per browser session, so a refresh mid-game goes straight back in.
  const [started, setStarted] = useState(() => {
    try {
      return sessionStorage.getItem("nw.started") === "1";
    } catch {
      return false;
    }
  });
  const start = useCallback(() => {
    try {
      sessionStorage.setItem("nw.started", "1");
    } catch {}
    setStarted(true);
  }, []);
  const [notice, setNotice] = useState<string | null>(null);

  // The admin can switch any time (server-enforced via the session flag).
  const switchedThisWeek = !isAdminDevice() && loadChangedOn() === mytWeek();

  const choose = useCallback(
    (code: StateCode) => {
      if (state && code !== state) saveChangedOn(mytWeek());
      saveState(code);
      setState(code);
      setPicking(false);
    },
    [state],
  );

  const onSwitchDenied = useCallback((serverState: StateCode | null) => {
    saveChangedOn(mytWeek());
    if (serverState) {
      saveState(serverState);
      setState(serverState);
    }
    setNotice(`Dah tukar minggu ni. Kau wakil ${serverState ? STATES[serverState].name : "negeri lama"} sampai Isnin.`);
  }, []);

  if (!started) return <Landing mine={state} rally={rally} onStart={start} />;

  if (!state || picking) {
    return (
      <Picker
        current={state}
        suggested={rally}
        locked={Boolean(state) && switchedThisWeek}
        onChoose={choose}
        onCancel={state ? () => setPicking(false) : undefined}
      />
    );
  }

  return (
    <Arena
      key={state}
      state={state}
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      onSwitch={() => setPicking(true)}
      onSwitchDenied={onSwitchDenied}
    />
  );
}
