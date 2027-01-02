import { AVERAGE_RUNS } from "./chartMath.js";
import { recordActivity } from "./activity.js";
import { parseMode } from "./engine.js";

const HISTORY_KEY = "keysmash-history-v1";
const PB_KEY = "keysmash-pb-v1";
let memoryRuns = [];
let memoryPbs = {};
let sessionOnly = false;

// Practice runs stay on this device and never count as bests.
export const isPracticeMode = (mode) =>
  /^(custom-\d+s|weak-(\d+w|(\d+w-)?\d+s)|pairs-\d+[ws]|quote-(short|medium|long)|missed-\d+w|daily-\d+w|room-\d+w)$/.test(
    mode || "",
  );

// Bests from different word lists are not comparable, so they are kept apart.
// The first list keeps its original keys.
export const bestKey = (mode, wordSetVersion = 1) =>
  wordSetVersion > 1 ? `${mode}@${wordSetVersion}` : mode;

function storage() {
  return globalThis.localStorage;
}

export function loadHistory() {
  if (sessionOnly) return memoryRuns;
  try {
    const value = JSON.parse(storage().getItem(HISTORY_KEY) || "[]");
    if (Array.isArray(value)) {
      memoryRuns = value
        .filter(
          (run) =>
            run &&
            typeof run.id === "string" &&
            Number.isFinite(run.wpm) &&
            typeof run.created_at === "string",
        )
        .slice(0, 50);
    }
  } catch {
    // Keep this session's results available when storage is blocked or full.
  }
  return memoryRuns;
}

export function loadPbs() {
  if (sessionOnly) return memoryPbs;
  try {
    const value = JSON.parse(storage().getItem(PB_KEY) || "{}");
    if (value && typeof value === "object" && !Array.isArray(value)) {
      memoryPbs = Object.fromEntries(
        Object.entries(value).filter(
          ([, pb]) => pb && Number.isFinite(pb.wpm) && pb.wpm > 0,
        ),
      );
    }
  } catch {
    // PBs remain usable in memory for this session.
  }
  return memoryPbs;
}

// The fastest best with the same time limit or word count from before tests
// ended on only one of them.
export function oldBest(
  pbs,
  { seconds, words, punctuation = false, numbers = false },
) {
  if (punctuation || numbers) return null;
  return Object.entries(pbs)
    .map(([key, pb]) => {
      const mode = key.split("@")[0];
      const limits = parseMode(mode);
      return limits?.seconds &&
        limits.words &&
        (seconds ? limits.seconds === seconds : limits.words === words)
        ? { ...pb, mode, duration_s: limits.seconds, word_count: limits.words }
        : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.wpm - a.wpm || b.acc - a.acc)[0];
}

// The average of the latest tests of this type, once there are enough to tell.
function usualSpeed(runs, key) {
  const latest = runs
    .filter((entry) => bestKey(entry.mode, entry.word_set_version) === key)
    .slice(0, AVERAGE_RUNS);
  if (latest.length < 3) return null;
  return Math.round(
    latest.reduce((sum, entry) => sum + entry.wpm, 0) / latest.length,
  );
}

export function saveRun(run) {
  recordActivity(run);
  const earlier = loadHistory().filter((entry) => entry.id !== run.id);
  const runs = [run, ...earlier].slice(0, 50);
  const pbs = loadPbs();
  const practice = isPracticeMode(run.mode);
  const key = bestKey(run.mode, run.word_set_version);
  const previous = practice ? null : pbs[key] || null;
  const isBest =
    !practice &&
    run.wpm > 0 &&
    (!previous ||
      run.wpm > previous.wpm ||
      (run.wpm === previous.wpm && run.acc > previous.acc));
  const nextPbs = isBest ? { ...pbs, [key]: run } : pbs;
  memoryRuns = runs;
  memoryPbs = nextPbs;
  let persisted = true;
  try {
    storage().setItem(HISTORY_KEY, JSON.stringify(runs));
    if (!practice) storage().setItem(PB_KEY, JSON.stringify(nextPbs));
  } catch {
    persisted = false;
    sessionOnly = true;
  }
  return { previous, isBest, persisted, usual: usualSpeed(earlier, key) };
}

export function formatMode(mode) {
  if (mode?.startsWith("custom-"))
    return `Custom text, ${mode.slice(7, -1)} seconds`;
  if (/^daily-\d+w$/.test(mode || "")) return "Daily test";
  const room = mode?.match(/^room-(\d+)w$/);
  if (room) return `Friend race, ${room[1]} words`;
  const missed = mode?.match(/^missed-(\d+)w$/);
  if (missed) return `Missed words, ${missed[1]} words`;
  const quote = mode?.match(/^quote-(short|medium|long)$/);
  if (quote) return `Quote, ${quote[1]}`;
  const match = mode?.match(
    /^(time|words|weak|pairs)-(?:(\d+)w)?-?(?:(\d+)s)?(?:-(p|n|pn))?$/,
  );
  if (!match || (match[2] && match[3] && match[4])) return mode;
  const extras =
    match[4] === "pn"
      ? "punctuation and numbers"
      : match[4] === "p"
        ? "punctuation"
        : match[4] === "n"
          ? "numbers"
          : "";
  const label = [
    match[2] && `${match[2]} words`,
    match[3] && `${match[3]} seconds`,
    extras,
  ]
    .filter(Boolean)
    .join(", ");
  if (!label) return mode;
  if (match[1] === "weak") return `Missed keys, ${label}`;
  return match[1] === "pairs" ? `Slow letters, ${label}` : label;
}

export const fmtDate = (iso) =>
  new Date(iso).toLocaleString(undefined, {
    ...(new Date(iso).getFullYear() === new Date().getFullYear()
      ? {}
      : { year: "numeric" }),
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
