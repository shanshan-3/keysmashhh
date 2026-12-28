const HISTORY_KEY = "keysmash-history-v1";
const PB_KEY = "keysmash-pb-v1";
let memoryRuns = [];
let memoryPbs = {};
let sessionOnly = false;

// Practice runs stay on this device and never count as bests.
export const isPracticeMode = (mode) =>
  /^(custom-\d+s|weak-\d+w-\d+s)$/.test(mode || "");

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

export function saveRun(run) {
  const runs = [
    run,
    ...loadHistory().filter((entry) => entry.id !== run.id),
  ].slice(0, 50);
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
  return { previous, isBest, persisted };
}

export function formatMode(mode) {
  if (mode?.startsWith("custom-"))
    return `Custom text, ${mode.slice(7, -1)} seconds`;
  const match = mode?.match(/^(time|weak)-(\d+)w-(\d+)s$/);
  if (!match) return mode;
  const label = `${match[2]} words, ${match[3]} seconds`;
  return match[1] === "weak" ? `Weak keys, ${label}` : label;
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
