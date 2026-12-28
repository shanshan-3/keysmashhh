import { useState, useSyncExternalStore } from "react";

const KEYBOARD_KEY = "keysmash-3d-keyboard-v1";
// Small and touch-first screens skip the download entirely.
const query = window.matchMedia(
  "(min-width: 768px) and (not (pointer: coarse))",
);

function subscribe(notify) {
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

function load() {
  try {
    return globalThis.localStorage.getItem(KEYBOARD_KEY) !== "off";
  } catch {
    return true;
  }
}

export default function useKeyboardView() {
  const [on, setOn] = useState(load);
  const supported = useSyncExternalStore(subscribe, () => query.matches);

  function toggle() {
    setOn(!on);
    try {
      globalThis.localStorage.setItem(KEYBOARD_KEY, on ? "off" : "on");
    } catch {
      // The choice still applies for this visit.
    }
  }

  return { supported, shown: supported && on, toggle };
}
