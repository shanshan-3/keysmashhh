import { WORDS_V2 } from "./words.js";
import { randomFromSeed } from "./engine.js";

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
