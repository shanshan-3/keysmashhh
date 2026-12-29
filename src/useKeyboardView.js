import { useState, useSyncExternalStore } from "react";

const KEYBOARD_KEY = "keysmash-3d-keyboard-v1";
const HINT_KEY = "keysmash-key-hint-v1";
// Small and touch-first screens skip the download entirely.
const query = window.matchMedia(
  "(min-width: 768px) and (not (pointer: coarse))",
);

function subscribe(notify) {
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

// Off until asked for when the browser saves data or the device is very weak.
const light =
  navigator.connection?.saveData === true || navigator.deviceMemory <= 2;

function load() {
  try {
    const choice = globalThis.localStorage.getItem(KEYBOARD_KEY);
    return choice ? choice !== "off" : !light;
  } catch {
    return !light;
  }
}

function loadHint() {
  try {
    return globalThis.localStorage.getItem(HINT_KEY) === "on";
  } catch {
    return false;
  }
}

export default function useKeyboardView() {
  const [on, setOn] = useState(load);
  const [hintOn, setHintOn] = useState(loadHint);
  const supported = useSyncExternalStore(subscribe, () => query.matches);

  function toggle() {
    setOn(!on);
    try {
      globalThis.localStorage.setItem(KEYBOARD_KEY, on ? "off" : "on");
    } catch {
      // The choice still applies for this visit.
    }
  }

  function toggleHint() {
    const next = !hintOn;
    setHintOn(next);
    try {
      globalThis.localStorage.setItem(HINT_KEY, next ? "on" : "off");
    } catch {
      // The choice still applies for this visit.
    }
  }

  const shown = supported && on;
  return { supported, shown, toggle, hint: shown && hintOn, toggleHint };
}
