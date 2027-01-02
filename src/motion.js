import { useSyncExternalStore } from "react";

const ANIMATIONS_KEY = "keysmash-animations-v1";
const EFFECTS_KEY = "keysmash-typing-effects-v1";
const system = window.matchMedia("(prefers-reduced-motion: reduce)");
const listeners = new Set();
let on = load(ANIMATIONS_KEY);
let effectsOn = load(EFFECTS_KEY);

function load(key) {
  try {
    return globalThis.localStorage.getItem(key) !== "off";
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

function save(key, value) {
  try {
    globalThis.localStorage.setItem(key, value ? "on" : "off");
  } catch {
    // The choice still applies for this visit.
  }
  apply();
}

function toggleAnimations() {
  on = !on;
  save(ANIMATIONS_KEY, on);
}

function toggleEffects() {
  effectsOn = !effectsOn;
  save(EFFECTS_KEY, effectsOn);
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

export function useTypingEffects() {
  const on = useSyncExternalStore(
    subscribe,
    () => effectsOn && !reducedMotion.matches,
  );
  return { on, toggle: toggleEffects };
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
