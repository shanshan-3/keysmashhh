function positiveFinite(value) {
  return Number.isFinite(value) && value > 0 ? value : null;
}

function clampProgress(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function formatWpm(wpm) {
  return Number.isFinite(wpm) ? `${Math.max(0, Math.round(wpm))} WPM` : "";
}

function ghostFinish(ghost, targetLength) {
  // Word tests (and older dual-limit tests) have a fixed text length.
  if (ghost.limits?.words || positiveFinite(ghost.targetLength)) {
    return (
      positiveFinite(targetLength) ?? positiveFinite(ghost.targetLength) ?? 0
    );
  }

  // Timed tests finish where the ghost ended: last trace point, or average pace.
  if (Array.isArray(ghost.trace) && ghost.trace.length > 0) {
    const last = positiveFinite(ghost.trace.at(-1)?.position);
    if (last !== null) return last;
  }

  const seconds =
    positiveFinite(ghost.limits?.seconds) ??
    positiveFinite(ghost.duration_s) ??
    positiveFinite(ghost.elapsed_s) ??
    0;
  const ghostWpm = positiveFinite(ghost.wpm) ?? 0;
  return (ghostWpm * 5 * seconds) / 60;
}

export function ghostRacers({
  ghost,
  ghostCursor,
  correctChars,
  wpm,
  targetLength,
  handle,
} = {}) {
  if (!ghost || typeof ghost !== "object") return [];

  const finish = ghostFinish(ghost, targetLength);
  const yourChars = Number.isFinite(correctChars)
    ? Math.max(0, correctChars)
    : 0;
  const ghostChars = Number.isFinite(ghostCursor)
    ? Math.max(0, ghostCursor)
    : 0;

  const yourProgress = finish > 0 ? clampProgress(yourChars / finish) : 0;
  const ghostProgress = finish > 0 ? clampProgress(ghostChars / finish) : 0;
  const ghostName =
    typeof handle === "string" && handle.trim() ? handle.trim() : "Ghost";

  return [
    {
      id: "you",
      name: "You",
      progress: yourProgress,
      you: true,
      note: formatWpm(wpm),
    },
    {
      id: "ghost",
      name: ghostName,
      progress: ghostProgress,
      you: false,
      note: formatWpm(ghost.wpm),
    },
  ];
}
