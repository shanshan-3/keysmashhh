export const DURATIONS = [15, 30, 60, 120];
export const WORD_COUNTS = [25, 50, 100];
// Tests used to end at a time limit or a word count, whichever came first.
// Their bests can still be raced.
export const OLD_WORD_COUNTS = [25, 50, 60, 100];
export const CUSTOM_TEXT_LIMIT = 2000;
export const MISSED_WORD_COUNT = 25;
export const MISSED_WORDS_LIMIT = 50;
export const CUSTOM_MISSED_WORD_MAX = 40;

const TEXT_OPTIONS_KEY = "keysmash-text-options-v1";

export function loadTextOptions() {
  try {
    const value = JSON.parse(globalThis.localStorage.getItem(TEXT_OPTIONS_KEY));
    return {
      punctuation: value?.punctuation === true,
      numbers: value?.numbers === true,
    };
  } catch {
    return { punctuation: false, numbers: false };
  }
}

export function saveTextOptions(options) {
  try {
    globalThis.localStorage.setItem(
      TEXT_OPTIONS_KEY,
      JSON.stringify({
        punctuation: !!options.punctuation,
        numbers: !!options.numbers,
      }),
    );
  } catch {
    // The choices still apply for this visit.
  }
}
