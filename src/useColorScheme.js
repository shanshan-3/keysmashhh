import { useSyncExternalStore } from "react";
import { useKeyColors } from "./keyColors.js";

const query = window.matchMedia("(prefers-color-scheme: dark)");

function subscribe(notify) {
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

// Charts copy colors out of the stylesheet, so they redraw when this changes.
export default function useColorScheme() {
  const keys = useKeyColors();
  const scheme = useSyncExternalStore(subscribe, () =>
    query.matches ? "dark" : "light",
  );
  return `${scheme}-${keys}`;
}
