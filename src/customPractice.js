import { CUSTOM_TEXT_LIMIT, DURATIONS } from "./practiceSettings.js";

const CUSTOM_SETUP_KEY = "keysmash-custom-setup-v1";
const STORAGE_WARNING =
  "This browser cannot save your text. It will be gone when you close the page.";

export function loadCustomSetup() {
  const fallback = { text: "", duration: 60, warning: "" };
  let stored;
  try {
    stored = globalThis.localStorage.getItem(CUSTOM_SETUP_KEY);
  } catch {
    return { ...fallback, warning: STORAGE_WARNING };
  }
  try {
    const value = JSON.parse(stored);
    if (!value || typeof value !== "object" || Array.isArray(value))
      return fallback;
    const prepared =
      typeof value.text === "string" ? prepareCustomText(value.text) : {};
    return {
      text: prepared.text || "",
      duration: DURATIONS.includes(value.duration) ? value.duration : 60,
      warning: "",
    };
  } catch {
    return fallback;
  }
}

export function saveCustomSetup(text, duration) {
  try {
    const stored = JSON.stringify({ text, duration });
    globalThis.localStorage.setItem(CUSTOM_SETUP_KEY, stored);
    if (globalThis.localStorage.getItem(CUSTOM_SETUP_KEY) !== stored)
      return STORAGE_WARNING;
    return "Your text is saved on this device.";
  } catch {
    return STORAGE_WARNING;
  }
}

// Copied text often has curly quotes and long dashes that no key types.
function typeable(text) {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u200b-\u200d\ufeff]/g, "");
}

export function prepareCustomText(draft) {
  if (draft.length > CUSTOM_TEXT_LIMIT)
    return {
      error: "Use 2,000 characters or fewer.",
    };
  const text = typeable(draft).trim().replace(/\s+/g, " ");
  if (!text) return { error: "Type or paste some text first." };
  return { text };
}

export function customTarget(text, minimumLength) {
  if (!text) return "";
  const period = `${text} `;
  return period
    .repeat(Math.ceil((minimumLength + 1) / period.length))
    .trimEnd();
}
