import { DURATIONS, OLD_WORD_COUNTS, WORD_COUNTS } from "./practiceSettings.js";
import { WORDS_V2 } from "./words.js";

const WORDS_V1 =
  "the be to of and a in that have I it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are had has were been was will would can should may might must shall do does did have has had will would there here where when what which who whom whose that this these those then than that with from into over after before between through during under again once here there when where why how all any both each few more most other some such no nor not only own same so than too very can will just don should now".split(
    " ",
  );
const HYPHEN_WORDS = [
  "well-known",
  "long-term",
  "short-term",
  "real-time",
  "full-time",
  "part-time",
  "day-to-day",
  "up-to-date",
  "high-level",
  "built-in",
  "self-made",
  "open-ended",
  "hands-on",
  "face-to-face",
  "far-reaching",
  "in-depth",
];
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

// Prefix-stable ASCII punctuation and numbers decoration. Every word consumes
// the exact same number of random draws and ignores words.length so timed
// tests (and their ghosts) can grow without changing earlier words.
export function decorateWords(
  words,
  seed,
  { punctuation = false, numbers = false } = {},
) {
  if (!punctuation && !numbers) return words;
  const rand = randomFromSeed((seed ^ 0x9e3779b9) >>> 0);
  const decorated = [];
  let sinceSentenceEnd = 0;
  let capitalizeNext = true;
  for (const word of words) {
    const rNum = rand();
    const rNumDigits = rand();
    const rNumVal = rand();
    const rSentence = rand();
    const rMark = rand();
    const rHyphen = rand();
    const rDetail = rand();

    let token = word;
    let isNumber = false;
    if (numbers && rNum < 0.125) {
      isNumber = true;
      const digits = 1 + Math.floor(rNumDigits * 4);
      const min = digits === 1 ? 0 : 10 ** (digits - 1);
      const max = 10 ** digits;
      token = String(min + Math.floor(rNumVal * (max - min)));
    }

    if (punctuation) {
      sinceSentenceEnd += 1;
      let isHyphen = false;
      if (!isNumber && rHyphen < 0.02) {
        token = HYPHEN_WORDS[Math.floor(rDetail * HYPHEN_WORDS.length)];
        isHyphen = true;
      }
      if (capitalizeNext) {
        if (!isNumber && token) token = token[0].toUpperCase() + token.slice(1);
        capitalizeNext = false;
      }
      const endSentence =
        sinceSentenceEnd >= 6 && rSentence < 1 / (13 - sinceSentenceEnd);
      if (endSentence) {
        token += rMark < 0.78 ? "." : rMark < 0.92 ? "?" : "!";
        sinceSentenceEnd = 0;
        capitalizeNext = true;
      } else if (sinceSentenceEnd >= 2 && rMark < 0.14) {
        token += ",";
      } else if (!isNumber && !isHyphen && rMark >= 0.14 && rMark < 0.185) {
        token = `"${token}"`;
      } else if (sinceSentenceEnd >= 3 && rMark >= 0.185 && rMark < 0.21) {
        token += ";";
      }
    }

    decorated.push(token);
  }
  return decorated;
}

// Keystrokes are the characters typed, never Backspace. A fixed mistake still
// counts as one, but fixing it costs no more accuracy than leaving it.
export function scoreRun({ correctChars, keystrokes, mistakes, seconds }) {
  const minutes = seconds / 60;
  const wpm = minutes > 0 ? Math.round(correctChars / 5 / minutes) : 0;
  const acc =
    keystrokes === 0
      ? 100
      : // Rounded down, so only a test without mistakes shows 100%.
        Math.floor(((keystrokes - mistakes) * 1000) / keystrokes) / 10;
  return { wpm, acc };
}

export function correctCount(target, typed) {
  let n = 0;
  for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) n++;
  return n;
}

// A word is finished once its space is typed right. A wrong key in place of the
// space leaves the word open, so an extra letter can still be taken back.
export function currentWordStart(target, typed) {
  let at = typed.length - 1;
  while (at >= 0 && !(typed[at] === " " && target[at] === " ")) at -= 1;
  return at + 1;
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

// How even the speed was from second to second.
export function consistencyFromSamples(samples) {
  // A test rarely ends on a full second, and the speed of a tiny last slice
  // means nothing.
  const speeds = samples
    .filter(
      ({ second }, index) => second - (samples[index - 1]?.second ?? 0) >= 0.5,
    )
    .map(({ net }) => net);
  if (speeds.length < 2) return 100;
  const mean = speeds.reduce((a, b) => a + b, 0) / speeds.length;
  if (mean <= 0) return 0;
  const variance =
    speeds.reduce((a, b) => a + (b - mean) * (b - mean), 0) / speeds.length;
  return Math.max(
    0,
    Math.min(100, Math.round(100 * (1 - Math.sqrt(variance) / mean))),
  );
}

// What ends a test: seconds, words, or both for tests from before the split.
export function testMode({
  seconds,
  words,
  punctuation = false,
  numbers = false,
}) {
  if (seconds && words) return `time-${words}w-${seconds}s`;
  const base = seconds ? `time-${seconds}s` : `words-${words}w`;
  const suffix = `${punctuation ? "p" : ""}${numbers ? "n" : ""}`;
  return suffix ? `${base}-${suffix}` : base;
}

export function parseMode(mode) {
  const old = /^time-(\d+)w-(\d+)s$/.exec(mode || "");
  if (old) {
    const words = Number(old[1]);
    const seconds = Number(old[2]);
    return OLD_WORD_COUNTS.includes(words) && DURATIONS.includes(seconds)
      ? { seconds, words, punctuation: false, numbers: false }
      : null;
  }
  const match = /^(?:time-(\d+)s|words-(\d+)w)(?:-(p|n|pn))?$/.exec(mode || "");
  if (!match) return null;
  const seconds = Number(match[1]) || null;
  const words = Number(match[2]) || null;
  const suffix = match[3] || "";
  const known = words
    ? WORD_COUNTS.includes(words)
    : DURATIONS.includes(seconds);
  return known
    ? {
        seconds,
        words,
        punctuation: suffix.includes("p"),
        numbers: suffix.includes("n"),
      }
    : null;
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

// Allowlist the columns on public.results so local-only fields such as
// key_attempts and missed_words never reach the Supabase insert.
export function cloudRunPayload(entry, userId) {
  return {
    user_id: userId,
    wpm: entry.wpm,
    acc: entry.acc,
    mode: entry.mode,
    duration_s: entry.duration_s,
    word_count: entry.word_count,
    missed_keys: entry.missed_keys,
    seed: entry.seed,
    word_set_version: entry.word_set_version,
    samples: entry.samples,
    elapsed_s: entry.elapsed_s,
  };
}
