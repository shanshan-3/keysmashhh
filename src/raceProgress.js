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

function finishedPlace(note) {
  const match = typeof note === "string" && note.match(/^Finished,\s*(\d+)/);
  return match ? Number(match[1]) : Infinity;
}

// Keyboard-open phone races keep at most two rows: you and the leading other
// racer (or the closest racer behind you when you are in front).
export function compactRacers(racers) {
  const list = (Array.isArray(racers) ? racers : []).filter(Boolean);
  if (list.length <= 2) return list;
  const you = list.find((racer) => racer.you);
  if (!you) return list.slice(0, 2);
  const others = list.filter((racer) => racer !== you);
  const active = others.filter((racer) => racer.note !== "Left");
  const pool = active.length ? active : others;

  const sorted = [...pool].sort((a, b) => {
    const diff = clampProgress(b.progress) - clampProgress(a.progress);
    if (diff !== 0) return diff;
    return finishedPlace(a.note) - finishedPlace(b.note);
  });

  return sorted[0] ? [you, sorted[0]] : [you];
}
