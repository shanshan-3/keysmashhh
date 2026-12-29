import {
  decorateWords,
  parseMode,
  streamWords,
  WORD_SET_VERSIONS,
} from "./engine.js";

export function prepareGhost(record) {
  if (!record) return null;
  // Records from before versions were saved used the first word list.
  const version = record.word_set_version ?? 1;
  const limits = parseMode(record.mode);
  if (
    !limits ||
    !WORD_SET_VERSIONS.includes(version) ||
    !(record.duration_s > 0) ||
    !Number.isInteger(record.seed) ||
    !Number.isFinite(record.wpm) ||
    record.wpm < 0 ||
    !Number.isFinite(record.accuracy ?? record.acc)
  )
    return null;
  // A timed test has no last word, so its ghost has no finish line.
  const length = limits.words
    ? decorateWords(
        streamWords(record.seed, limits.words, version),
        record.seed,
        limits,
      ).join(" ").length
    : Infinity;
  const source = Array.isArray(record.trace)
    ? record.trace
    : Array.isArray(record.samples)
      ? record.samples.filter(Boolean).map((sample) => ({
          second: sample.second,
          position: sample.correctChars,
        }))
      : [];
  const trace = [{ second: 0, position: 0 }];
  for (const point of source
    .filter(Boolean)
    .sort((a, b) => a.second - b.second)) {
    if (
      !Number.isFinite(point.second) ||
      point.second <= trace.at(-1).second ||
      point.second > record.duration_s ||
      !Number.isFinite(point.position) ||
      point.position < 0
    )
      continue;
    trace.push({
      second: point.second,
      position: Math.min(length, point.position),
    });
  }
  return {
    ...record,
    accuracy: record.accuracy ?? record.acc,
    word_set_version: version,
    limits,
    trace: trace.length > 1 ? trace : [],
    targetLength: length,
  };
}

export function ghostPosition(ghost, seconds) {
  if (seconds <= 0) return 0;
  if (!ghost.trace.length)
    return Math.min(ghost.targetLength, (ghost.wpm * 5 * seconds) / 60);
  const next = ghost.trace.findIndex((point) => point.second >= seconds);
  if (next < 0) return ghost.trace.at(-1).position;
  if (next === 0) return ghost.trace[0].position;
  const before = ghost.trace[next - 1];
  const after = ghost.trace[next];
  return (
    before.position +
    ((after.position - before.position) * (seconds - before.second)) /
      (after.second - before.second)
  );
}

export function ghostOutcome(result, ghost) {
  const difference = result.wpm - ghost.wpm || result.acc - ghost.accuracy;
  return difference > 0
    ? "You beat the ghost."
    : difference < 0
      ? "The ghost finished ahead."
      : "You tied the ghost.";
}

export function ghostPace(ghost) {
  if (!ghost.trace.length)
    return [
      { second: 0, net: ghost.wpm },
      { second: ghost.elapsed_s || ghost.duration_s, net: ghost.wpm },
    ];
  return ghost.trace.slice(1).map((point, index) => ({
    second: point.second,
    net: Math.round(
      (Math.max(0, point.position - ghost.trace[index].position) * 12) /
        (point.second - ghost.trace[index].second),
    ),
  }));
}
