import { loadHistory } from "./history.js";

const ACTIVITY_KEY = "keysmash-activity-v1";
const KEPT_DAYS = 400;
let memoryDays = null;

// Days follow the clock on this device, so an evening test counts for today.
export function dayKey(date = new Date()) {
  const two = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// Tests finished on each day: { "2026-12-29": 4 }. Run history keeps only the
// latest runs, so the counts are kept apart from it.
export function loadActivity() {
  if (memoryDays) return memoryDays;
  try {
    const value = JSON.parse(globalThis.localStorage.getItem(ACTIVITY_KEY));
    if (value && typeof value === "object" && !Array.isArray(value))
      return Object.fromEntries(
        Object.entries(value).filter(
          ([day, count]) =>
            /^\d{4}-\d\d-\d\d$/.test(day) &&
            Number.isInteger(count) &&
            count > 0,
        ),
      );
  } catch {
    // Fall back to what the run history shows.
  }
  const days = {};
  for (const run of loadHistory()) {
    if (!(run.wpm > 0)) continue;
    const date = new Date(run.created_at);
    if (Number.isNaN(date.getTime())) continue;
    days[dayKey(date)] = (days[dayKey(date)] || 0) + 1;
  }
  return days;
}

// Call before the run joins the history, or its first day counts it twice.
export function recordActivity(run) {
  if (!(run.wpm > 0)) return;
  const days = { ...loadActivity() };
  const today = dayKey(new Date(run.created_at));
  days[today] = (days[today] || 0) + 1;
  const kept = Object.fromEntries(
    Object.entries(days)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, KEPT_DAYS),
  );
  try {
    globalThis.localStorage.setItem(ACTIVITY_KEY, JSON.stringify(kept));
  } catch {
    memoryDays = kept;
  }
}

// Days in a row up to today. Today still being empty does not break it.
export function dayStreak(days, now = new Date()) {
  let date = days[dayKey(now)] ? now : addDays(now, -1);
  let streak = 0;
  while (days[dayKey(date)]) {
    streak += 1;
    date = addDays(date, -1);
  }
  return streak;
}

// Whole weeks from Monday, ending with this one. Days to come have no count.
export function recentWeeks(days, weeks, now = new Date()) {
  const sinceMonday = (now.getDay() + 6) % 7;
  const start = addDays(now, -sinceMonday - (weeks - 1) * 7);
  return Array.from({ length: weeks * 7 }, (_, index) => {
    const date = addDays(start, index);
    const key = dayKey(date);
    return {
      date,
      key,
      today: key === dayKey(now),
      count: key > dayKey(now) ? null : days[key] || 0,
    };
  });
}
