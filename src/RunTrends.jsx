import { fmtDate } from "./history.js";

const SHOWN = 10;
const shortDay = (run) =>
  new Date(run.created_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

// Runs arrive newest first; the bars read oldest to newest.
export default function RunTrends({ runs }) {
  const shown = runs
    .filter((run) => Number.isFinite(run.wpm))
    .slice(0, SHOWN)
    .reverse();
  if (shown.length < 2) return null;
  const highest = Math.max(1, ...shown.map((run) => run.wpm));
  return (
    <figure className="speed-bars">
      <figcaption>
        <h3>Your last {shown.length} tests</h3>
        <p className="muted">
          Taller bars are faster. The green one is your latest.
        </p>
      </figcaption>
      <div style={{ maxWidth: shown.length * 104 }}>
        <ol>
          {shown.map((run, index) => (
            <li key={run.id ?? run.created_at} title={fmtDate(run.created_at)}>
              <span className="sr-only">{fmtDate(run.created_at)}: </span>
              <strong>{Math.round(run.wpm)}</strong>
              <span className="sr-only"> words a minute</span>
              <i
                className={index === shown.length - 1 ? "latest" : undefined}
                style={{
                  height: `${(run.wpm / highest) * 100}%`,
                  animationDelay: `${index * 30}ms`,
                }}
              />
            </li>
          ))}
        </ol>
        <p className="speed-bars-dates" aria-hidden="true">
          <span>{shortDay(shown[0])}</span>
          <span>Latest</span>
        </p>
      </div>
    </figure>
  );
}
