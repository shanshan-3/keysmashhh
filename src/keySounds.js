const KEY_SOUNDS_KEY = "keysmash-key-sounds-v1";
const DEFAULTS = { on: false, pack: "novelkeys-cream", volume: 50 };

// Quirky Quack is left out because its recording is not MIT licensed.
export const SOUND_PACKS = [
  ["alps-skcm-blue", "Alps SKCM Blue"],
  ["cherry-mx-black-abs", "Cherry MX Black ABS"],
  ["cherry-mx-black-pbt", "Cherry MX Black PBT"],
  ["cherry-mx-blue-abs", "Cherry MX Blue ABS"],
  ["cherry-mx-blue-pbt", "Cherry MX Blue PBT"],
  ["cherry-mx-brown-abs", "Cherry MX Brown ABS"],
  ["cherry-mx-brown-pbt", "Cherry MX Brown PBT"],
  ["cherry-mx-red-abs", "Cherry MX Red ABS"],
  ["cherry-mx-red-pbt", "Cherry MX Red PBT"],
  ["drop-holy-panda", "Drop Holy Panda"],
  ["durock-alpaca", "Durock Alpaca"],
  ["everglide-crystal-purple", "Everglide Crystal Purple"],
  ["everglide-oreo", "Everglide Oreo"],
  ["gateron-ink-black", "Gateron Ink Black"],
  ["gateron-ink-red", "Gateron Ink Red"],
  ["gateron-turquoise-tealios", "Gateron Turquoise Tealios"],
  ["ibm-buckling-spring", "IBM Buckling Spring"],
  ["kailh-box-navy", "Kailh Box Navy"],
  ["novelkeys-cream", "NovelKeys Cream"],
  ["topre", "Topre"],
  ["topre-purple-hybrid-pbt", "Topre Purple Hybrid PBT"],
  ["type-joy", "Type Joy"],
];

export function loadKeySounds() {
  try {
    const value = JSON.parse(globalThis.localStorage.getItem(KEY_SOUNDS_KEY));
    return {
      on: value?.on === true,
      pack: SOUND_PACKS.some(([id]) => id === value?.pack)
        ? value.pack
        : DEFAULTS.pack,
      volume:
        Number.isFinite(value?.volume) &&
        value.volume >= 0 &&
        value.volume <= 100
          ? value.volume
          : DEFAULTS.volume,
    };
  } catch {
    return DEFAULTS;
  }
}

export function saveKeySounds(settings) {
  try {
    globalThis.localStorage.setItem(KEY_SOUNDS_KEY, JSON.stringify(settings));
  } catch {
    // The settings still apply for this visit.
  }
}

// Only typing-test keys click, so shortcuts and other fields stay silent.
export function isTypingKey(event) {
  if (
    !event.code ||
    event.repeat ||
    event.isComposing ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey
  )
    return false;
  return event.target === document.body
    ? event.key.length === 1
    : event.target.classList?.contains("typing-input");
}
