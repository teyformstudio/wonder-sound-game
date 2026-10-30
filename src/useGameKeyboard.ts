import { useEffect, useRef } from "react";
import { IDS } from "./session";
import type { InstrumentId } from "./music";
type Actions = {
  togglePlay: () => unknown;
  toggleTrack: (id: InstrumentId) => unknown;
  remix: () => unknown;
  toggleMute: () => void;
};
export function useGameKeyboard(actions: Actions) {
  const current = useRef(actions);
  current.current = actions;
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.closest("input,select,textarea,audio,dialog") ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat
      )
        return;
      if (e.code === "Space" && target.tagName !== "BUTTON") {
        e.preventDefault();
        void current.current.togglePlay();
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        void current.current.toggleTrack(IDS[Number(e.key) - 1]);
      } else if (e.key.toLowerCase() === "m") current.current.toggleMute();
      else if (e.key.toLowerCase() === "r") void current.current.remix();
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, []);
}
