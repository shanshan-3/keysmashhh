import { useMemo } from "react";

const FEW = 3;
const SHOWN = 8;
const times = (count) => `${count} ${count === 1 ? "miss" : "misses"}`;

export function rankKeys(missed) {
  return Object.entries(missed || {})
    .map(([key, count]) => [key === " " ? "space" : key, count])
    .filter(([, count]) => Number.isInteger(count) && count > 0)
    .sort(([a, first], [b, second]) => second - first || a.localeCompare(b));
}

export function KeyChips({ entries }) {
  return (
    <ul className="key-chips">
      {entries.map(([key, count]) => (
        <li key={key}>
          <kbd>{key}</kbd>
          <span aria-hidden="true">×{count}</span>
          <span className="sr-only">{times(count)}</span>
        </li>
      ))}
    </ul>
  );
}

function KeyBars({ entries, highest }) {
  return (
    <ol className="key-bars">
      {entries.map(([key, count]) => (
        <li key={key}>
          <kbd>{key}</kbd>
          <span className="key-bar" aria-hidden="true">
            <i style={{ width: `${(count / highest) * 100}%` }} />
          </span>
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">{times(count)}</span>
        </li>
      ))}
    </ol>
  );
}

export default function MissedKeysChart({ missed }) {
  const available =
    missed != null && typeof missed === "object" && !Array.isArray(missed);
  const entries = useMemo(
    () => (available ? rankKeys(missed) : []),
    [missed, available],
  );
  return (
    <div className="missed-keys">
      <h3>Keys you missed</h3>
      {!available ? (
        <p className="empty-copy">Missed keys were not saved for this test.</p>
      ) : !entries.length ? (
        <p className="muted">None. Every key was right the first time.</p>
      ) : entries.length <= FEW ? (
        // A bar chart of one or two keys compares nothing.
        <KeyChips entries={entries} />
      ) : (
        <>
          <p className="muted">How many times you missed each one.</p>
          <KeyBars entries={entries.slice(0, SHOWN)} highest={entries[0][1]} />
          {entries.length > SHOWN && (
            <details className="sample-details">
              <summary>View {entries.length - SHOWN} more</summary>
              <KeyBars entries={entries.slice(SHOWN)} highest={entries[0][1]} />
            </details>
          )}
        </>
      )}
    </div>
  );
}
