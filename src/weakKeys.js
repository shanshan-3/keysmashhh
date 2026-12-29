import { WORDS_V2 } from "./words.js";
import { randomFromSeed } from "./engine.js";
import { CUSTOM_MISSED_WORD_MAX } from "./practiceSettings.js";

const FOCUS_KEYS = 3;
// Steadies the miss rate of keys that have only been typed a few times.
const STEADYING_ATTEMPTS = 10;

// The letters missed most often per attempt, worst first.
export function weakestKeys(runs, limit = FOCUS_KEYS) {
  const totals = {};
  for (const run of runs) {
    // Runs saved before attempts were recorded have no miss rate.
    if (!run.key_attempts) continue;
    for (const [key, attempts] of Object.entries(run.key_attempts)) {
      if (!/^[a-z]$/.test(key)) continue;
      const total = (totals[key] ??= { attempts: 0, misses: 0 });
      total.attempts += attempts;
      total.misses += run.missed_keys?.[key] || 0;
    }
  }
  return Object.entries(totals)
    .filter(([, { misses }]) => misses > 0)
    .map(([key, { attempts, misses }]) => ({
      key,
      rate: misses / (attempts + STEADYING_ATTEMPTS),
    }))
    .sort((a, b) => b.rate - a.rate || a.key.localeCompare(b.key))
    .slice(0, limit)
    .map(({ key }) => key);
}

// Three in four words contain a focus key; the rest keep the text varied.
export function weakKeyWords(seed, count, keys) {
  const random = randomFromSeed(seed);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const pools = keys.map((key) =>
    WORDS_V2.filter((word) => word.includes(key)),
  );
  const words = [];
  while (words.length < count) {
    const word = pick(pools.length && random() < 0.75 ? pick(pools) : WORDS_V2);
    if (word !== words.at(-1)) words.push(word);
  }
  return words;
}

// Normalise a word where a wrong character was typed before saving locally.
export function normalizeMissedWord(word, { custom = false } = {}) {
  if (typeof word !== "string" || !word) return "";
  if (custom) return word.length <= CUSTOM_MISSED_WORD_MAX ? word : "";
  const cleaned = word.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
  if (
    !cleaned ||
    /^\d+$/.test(cleaned) ||
    cleaned.length > CUSTOM_MISSED_WORD_MAX
  )
    return "";
  return cleaned;
}

// Most frequently missed words across recent local runs, highest first.
export function topMissedWords(runs, limit = 12) {
  const totals = new Map();
  for (const run of runs || []) {
    if (!Array.isArray(run?.missed_words)) continue;
    for (const word of new Set(run.missed_words)) {
      if (typeof word !== "string" || !word) continue;
      totals.set(word, (totals.get(word) || 0) + 1);
    }
  }
  return [...totals.entries()]
    .sort(([a, first], [b, second]) => second - first || a.localeCompare(b))
    .slice(0, limit);
}

// About three in four words come from the missed list; avoid repeats unless
// the chosen pool only has the previous word.
export function missedPracticeWords(seed, count, missedList) {
  const pool = [
    ...new Set((missedList || []).filter((w) => typeof w === "string" && w)),
  ];
  const random = randomFromSeed(seed);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const words = [];
  while (words.length < count) {
    const prev = words.at(-1);
    const source = pool.length && random() < 0.75 ? pool : WORDS_V2;
    const choices = source.filter((word) => word !== prev);
    words.push(pick(choices.length ? choices : source));
  }
  return words;
}
