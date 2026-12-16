"use client";

import { useCallback, useState } from "react";
import { STATES, type StateCode } from "@/config/states";
import { loadChangedOn, loadState, saveChangedOn, saveState } from "@/lib/clientStore";
import { mytWeek } from "@/lib/mytDay";
import Arena from "./Arena";
import Picker from "./Picker";

export default function Game() {
  const [state, setState] = useState<StateCode | null>(() => loadState());
  const [picking, setPicking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const switchedThisWeek = loadChangedOn() === mytWeek();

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

  if (!state || picking) {
    return (
      <Picker
        current={state}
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
