import { DURATIONS, OLD_WORD_COUNTS, WORD_COUNTS } from "./practiceSettings.js";
import { WORDS_V2 } from "./words.js";

const WORDS_V1 =
  "the be to of and a in that have I it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are had has were been was will would can should may might must shall do does did have has had will would there here where when what which who whom whose that this these those then than that with from into over after before between through during under again once here there when where why how all any both each few more most other some such no nor not only own same so than too very can will just don should now".split(
    " ",
  );
export const WORD_SET_VERSION = 2;
export const WORD_SET_VERSIONS = [1, 2];

export function randomFromSeed(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let z = Math.imul(t ^ (t >>> 15), t | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

export function streamWords(seed, count, version = WORD_SET_VERSION) {
  if (!WORD_SET_VERSIONS.includes(version))
    throw new Error("Unsupported word set");
  const rand = randomFromSeed(seed);
  const list = version === 1 ? WORDS_V1 : WORDS_V2;
  const words = [];
  while (words.length < count) {
    const word = list[Math.floor(rand() * list.length)];
    // Version 1 allowed the same word twice in a row; its ghosts rely on that.
    if (version === 1 || word !== words.at(-1)) words.push(word);
  }
  return words;
}

export function scoreRun({ correctChars, keystrokes, seconds }) {
  const minutes = seconds / 60;
  const wpm = minutes > 0 ? Math.round(correctChars / 5 / minutes) : 0;
  const acc =
    keystrokes === 0
      ? 100
      : Math.round((correctChars / keystrokes) * 1000) / 10;
  return { wpm, acc };
}

export function correctCount(target, typed) {
  let n = 0;
  for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) n++;
  return n;
}

export function perSecondWpm({ correctDelta, keyDelta, seconds = 1 }) {
  return {
    net:
      seconds > 0
        ? Math.round(((Math.max(0, correctDelta) / 5) * 60) / seconds)
        : 0,
    raw:
      seconds > 0
        ? Math.round(((Math.max(0, keyDelta) / 5) * 60) / seconds)
        : 0,
  };
}

export function sampleProgress(
  samples,
  { seconds, correctChars, keystrokes, missed = 0 },
) {
  const previous = samples.at(-1) || {
    second: 0,
    correctChars: 0,
    keystrokes: 0,
  };
  if (seconds <= previous.second) return samples;
  return [
    ...samples,
    {
      second: seconds,
      correctChars,
      keystrokes,
      missed,
      ...perSecondWpm({
        correctDelta: correctChars - previous.correctChars,
        keyDelta: keystrokes - previous.keystrokes,
        seconds: seconds - previous.second,
      }),
    },
  ];
}

export function consistencyFromSamples(samples) {
  if (samples.length < 2) return 100;
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  if (mean <= 0) return 0;
  const variance =
    samples.reduce((a, b) => a + (b - mean) * (b - mean), 0) / samples.length;
  return Math.max(
    0,
    Math.min(100, Math.round(100 * (1 - Math.sqrt(variance) / mean))),
  );
}

// What ends a test: seconds, words, or both for tests from before the split.
export function testMode({ seconds, words }) {
  if (seconds && words) return `time-${words}w-${seconds}s`;
  return seconds ? `time-${seconds}s` : `words-${words}w`;
}

export function parseMode(mode) {
  const match = /^(?:time-(?:(\d+)w-)?(\d+)s|words-(\d+)w)$/.exec(mode || "");
  if (!match) return null;
  const words = Number(match[1] || match[3]) || null;
  const seconds = Number(match[2]) || null;
  const known =
    words && seconds
      ? OLD_WORD_COUNTS.includes(words) && DURATIONS.includes(seconds)
      : words
        ? WORD_COUNTS.includes(words)
        : DURATIONS.includes(seconds);
  return known ? { seconds, words } : null;
}

export function rankMissed(missed, limit = 12) {
  return Object.entries(missed)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

export function buildRunPayload({
  wpm,
  acc,
  mode,
  duration,
  wordCount,
  missed,
  seed,
  samples = [],
  elapsed = duration,
  wordSetVersion = WORD_SET_VERSION,
}) {
  return {
    wpm,
    acc,
    mode,
    duration_s: duration,
    word_count: wordCount,
    missed_keys: missed,
    seed,
    word_set_version: wordSetVersion,
    samples,
    elapsed_s: elapsed,
  };
}
