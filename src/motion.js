import { useSyncExternalStore } from "react";

const ANIMATIONS_KEY = "keysmash-animations-v1";
const system = window.matchMedia("(prefers-reduced-motion: reduce)");
const listeners = new Set();
let on = load();

function load() {
  try {
    return globalThis.localStorage.getItem(ANIMATIONS_KEY) !== "off";
  } catch {
    return true;
  }
}

function apply() {
  document.documentElement.dataset.motion = reducedMotion.matches
    ? "off"
    : "on";
  for (const notify of listeners) notify();
}

// Reads like a media query, and also covers the app's own Animations switch.
export const reducedMotion = {
  get matches() {
    return system.matches || !on;
  },
  addEventListener: (_type, notify) => listeners.add(notify),
  removeEventListener: (_type, notify) => listeners.delete(notify),
};

function toggleAnimations() {
  on = !on;
  try {
    globalThis.localStorage.setItem(ANIMATIONS_KEY, on ? "on" : "off");
  } catch {
    // The choice still applies for this visit.
  }
  apply();
}

function subscribe(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function useAnimations() {
  useSyncExternalStore(subscribe, () => reducedMotion.matches);
  // The device setting always wins, so there is nothing to choose then.
  return { supported: !system.matches, on, toggle: toggleAnimations };
}

export function playMotion(element, frames, options) {
  if (!element || reducedMotion.matches) return;
  element.animate(frames, options);
}

// Presses the shortcut hints on screen together with the real keys.
window.addEventListener(
  "keydown",
  (event) => {
    if (event.repeat || (event.key !== "Tab" && event.key !== "Escape")) return;
    const text = event.key === "Tab" ? "Tab" : "Esc";
    for (const hint of document.querySelectorAll("kbd"))
      if (hint.textContent === text)
        playMotion(
          hint,
          [{}, { transform: "translateY(2px)", boxShadow: "none" }, {}],
          { duration: 160, easing: "ease-out" },
        );
  },
  true,
);

system.addEventListener("change", apply);
apply();
