import "./race-share.css";
import { compactRacers } from "./raceProgress.js";

const MAX_LANES = 6;

function clampProgress(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function trackSummary(lanes) {
  const names = lanes.map((racer) => racer.name || "Racer");
  const list =
    names.length <= 1
      ? names[0] || ""
      : names.length === 2
        ? `${names[0]} and ${names[1]}`
        : `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
  return `Race track with ${lanes.length} ${lanes.length === 1 ? "racer" : "racers"}: ${list}.`;
}

export default function RaceTrack({ racers, compact = false }) {
  const list = compact ? compactRacers(racers) : racers;
  const lanes = (Array.isArray(list) ? list : [])
    .filter(Boolean)
    .slice(0, compact ? 2 : MAX_LANES);
  if (!lanes.length) return null;
  const [first, second] = lanes
    .map((racer) => clampProgress(racer.progress))
    .sort((a, b) => b - a);
  const lead = first > second ? first : null;

  return (
    <div
      className={compact ? "race-track is-compact" : "race-track"}
      role="region"
      aria-label="Race track"
    >
      <p className="sr-only">{trackSummary(lanes)}</p>
      <ol className="race-lanes">
        {lanes.map((racer, index) => {
          const name = racer.name || "Racer";
          const progress = clampProgress(racer.progress);
          const note = racer.note ?? "";
          return (
            <li
              key={racer.id ?? `${name}-${index}`}
              className={racer.you ? "race-lane is-you" : "race-lane"}
            >
              <span className="race-name" title={name}>
                {name}
              </span>
              <span className="race-rail" aria-hidden="true">
                <span className="race-rail-bar" />
                <span className="race-finish" />
                <span className="race-rail-travel">
                  <span
                    className="race-mover"
                    style={{ "--progress": progress }}
                  >
                    <span
                      className={
                        progress === lead
                          ? "race-marker is-leading"
                          : "race-marker"
                      }
                    />
                  </span>
                </span>
              </span>
              <span className="race-note" title={note || undefined}>
                {note}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
