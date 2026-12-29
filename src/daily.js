export const DAILY_STORAGE_KEY = "keysmash-daily-v1";
export const DAILY_WORD_COUNT = 50;
export const DAILY_WORD_SET_VERSION = 2;
export const DAILY_MODE = "daily-50w";
export const MAX_DAILY_DAYS = 60;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

let memoryScores = {};

function toDate(now) {
  if (now instanceof Date) return now;
  if (now === undefined || now === null) return new Date();
  return new Date(now);
}

export function utcDateKey(now = new Date()) {
  const date = toDate(now);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isDateKey(value) {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

// Stable FNV-1a 32-bit hash so every browser produces the same seed for a UTC day.
export function dailySeed(dateKey) {
  const input = `keysmash-daily-v2:${String(dateKey)}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function formatDailyDate(dateKey) {
  if (!isDateKey(dateKey)) return String(dateKey || "");
  const [, month, day] = dateKey.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}

export function dailyTitle(dateKey) {
  return `Daily test, ${formatDailyDate(dateKey)}`;
}

function sanitizeScore(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
  if (
    typeof entry.wpm !== "number" ||
    !Number.isFinite(entry.wpm) ||
    entry.wpm < 0
  ) {
    return null;
  }
  if (
    typeof entry.acc !== "number" ||
    !Number.isFinite(entry.acc) ||
    entry.acc < 0 ||
    entry.acc > 100
  ) {
    return null;
  }
  return {
    wpm: Math.round(entry.wpm),
    acc: Math.round(entry.acc * 10) / 10,
  };
}

export function sanitizeDailyScores(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const valid = [];
  for (const [key, value] of Object.entries(raw)) {
    if (!isDateKey(key)) continue;
    const score = sanitizeScore(value);
    if (score) valid.push([key, score]);
  }
  valid.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));
  return Object.fromEntries(valid.slice(0, MAX_DAILY_DAYS));
}

function resolveStorage(storage) {
  return storage === undefined ? globalThis.localStorage : storage;
}

export function loadDailyScores(storage) {
  const store = resolveStorage(storage);
  try {
    const raw = store?.getItem?.(DAILY_STORAGE_KEY);
    if (!raw) return storage === undefined ? { ...memoryScores } : {};
    const parsed = sanitizeDailyScores(JSON.parse(raw));
    if (storage === undefined) memoryScores = parsed;
    return parsed;
  } catch {
    return storage === undefined ? { ...memoryScores } : {};
  }
}

// Re-reads storage before writing so only the first finished run counts,
// even when two tabs finish the same daily test.
export function saveDailyScore(dateKey, score, storage) {
  const cleanScore = sanitizeScore(score);
  if (!isDateKey(dateKey) || !cleanScore) {
    const existing = loadDailyScores(storage);
    return {
      scores: existing,
      recorded: false,
      entry: existing[dateKey] || null,
      persisted: true,
    };
  }
  const store = resolveStorage(storage);
  let current = {};
  let canRead = false;
  try {
    const raw = store?.getItem?.(DAILY_STORAGE_KEY);
    current = raw ? sanitizeDailyScores(JSON.parse(raw)) : {};
    canRead = Boolean(store?.getItem);
  } catch {
    current = storage === undefined ? { ...memoryScores } : {};
  }

  if (current[dateKey]) {
    if (storage === undefined) memoryScores = current;
    return {
      scores: current,
      recorded: false,
      entry: current[dateKey],
      persisted: canRead,
    };
  }

  const next = sanitizeDailyScores({ ...current, [dateKey]: cleanScore });
  if (storage === undefined) memoryScores = next;
  let persisted = false;
  try {
    if (store?.setItem) {
      store.setItem(DAILY_STORAGE_KEY, JSON.stringify(next));
      persisted = true;
    }
  } catch {
    persisted = false;
  }
  return {
    scores: next,
    recorded: true,
    entry: next[dateKey],
    persisted,
  };
}

export function dailyWeekRow(scores, now = new Date()) {
  const date = toDate(now);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const safeScores = scores && typeof scores === "object" ? scores : {};

  const items = [];
  let doneCount = 0;
  for (let offset = 6; offset >= 0; offset--) {
    const current = new Date(Date.UTC(year, month, day - offset));
    const key = utcDateKey(current);
    const weekdayIndex = current.getUTCDay();
    const entry = safeScores[key] || null;
    const done = Boolean(entry);
    if (done) doneCount++;
    const isToday = offset === 0;
    const statusText = done ? `done, ${entry.wpm} WPM` : "not done";
    items.push({
      key,
      text: WEEKDAY_LETTERS[weekdayIndex],
      tone: done ? "green" : "cream",
      current: isToday,
      done,
      label: `${WEEKDAYS[weekdayIndex]} ${formatDailyDate(key)}${isToday ? ", today" : ""}, ${statusText}.`,
    });
  }

  return {
    items,
    doneCount,
    summary: `${doneCount} of the last 7 days`,
  };
}

export function msUntilNextDaily(now = new Date()) {
  const date = toDate(now);
  const nextMidnight = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + 1,
  );
  return Math.max(0, nextMidnight - date.getTime());
}

export function formatTimeUntilNextDaily(now = new Date()) {
  const remaining = msUntilNextDaily(now);
  if (remaining < 60000) return "less than a minute";
  if (remaining < 3600000) {
    const minutes = Math.ceil(remaining / 60000);
    if (minutes >= 60) return "1 hour";
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  }
  const hours = Math.round(remaining / 3600000);
  return `${hours} ${hours === 1 ? "hour" : "hours"}`;
}
