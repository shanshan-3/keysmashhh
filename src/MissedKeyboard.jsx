import { useMemo } from "react";
import { KeyChips, rankKeys } from "./MissedKeysChart.jsx";

const ROWS = [[..."qwertyuiop"], [..."asdfghjkl"], [..."zxcvbnm"], ["space"]];
const LEVELS = 4;

// Misses across several runs, drawn where the keys sit under your fingers.
export default function MissedKeyboard({ runs, onPractice }) {
  const entries = useMemo(() => {
    const totals = {};
    for (const run of runs)
      for (const [key, count] of rankKeys(run.missed_keys))
        totals[key] = (totals[key] || 0) + count;
    return rankKeys(totals);
  }, [runs]);
  if (!entries.length) return null;
  const counts = Object.fromEntries(entries);
  const highest = entries[0][1];
  return (
    <section className="missed-keyboard" aria-labelledby="missed-keyboard">
      <div>
        <h3 id="missed-keyboard">Keys that trip you up</h3>
        <p className="muted">Stronger color means more mistakes.</p>
      </div>
      <div className="key-map" aria-hidden="true">
        {ROWS.map((row) => (
          <div key={row[0]}>
            {row.map((key) => (
              <span
                key={key}
                data-level={Math.ceil(((counts[key] || 0) / highest) * LEVELS)}
              >
                {key}
              </span>
            ))}
          </div>
        ))}
      </div>
      <KeyChips entries={entries.slice(0, 5)} />
      {onPractice && (
        <button className="button" onClick={onPractice}>
          Practice missed keys
        </button>
      )}
    </section>
  );
}
