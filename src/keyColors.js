import { useSyncExternalStore } from "react";

const COLORS_KEY = "keysmash-key-colors-v1";
// The colors themselves live in index.css under [data-keys].
export const KEY_COLORS = [
  ["forest", "Forest"],
  ["ember", "Ember"],
  ["rose", "Rose"],
  ["ocean", "Ocean"],
  ["plum", "Plum"],
  ["mono", "Mono"],
];

const listeners = new Set();
let current = load();

function load() {
  try {
    const saved = globalThis.localStorage.getItem(COLORS_KEY);
    return KEY_COLORS.some(([id]) => id === saved) ? saved : "forest";
  } catch {
    return "forest";
  }
}

function apply() {
  document.documentElement.dataset.keys = current;
}

export function chooseKeyColors(id) {
  if (id === current) return;
  current = id;
  try {
    globalThis.localStorage.setItem(COLORS_KEY, id);
  } catch {
    // The choice still applies for this visit.
  }
  apply();
  for (const notify of listeners) notify();
}

function subscribe(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function useKeyColors() {
  return useSyncExternalStore(subscribe, () => current);
}

apply();
