import { bestKey, fmtDate, formatMode } from "./history.js";
import { testMode, WORD_SET_VERSION } from "./engine.js";
import { DURATIONS, WORD_COUNTS } from "./practiceSettings.js";

const GROUPS = [
  ["Timed", DURATIONS.map((seconds) => [testMode({ seconds }), `${seconds}s`])],
  [
    "Words",
    WORD_COUNTS.map((words) => [testMode({ words }), `${words} words`]),
  ],
];

// The best speed for every standard test. One that has runs in the history
// also shows its progress when pressed.
export default function BestsStrip({ pbs, modes, mode, onMode }) {
  return (
    <section className="bests-strip" aria-labelledby="bests-heading">
      <div>
        <h3 id="bests-heading">Your bests</h3>
        <p className="muted">
          Words per minute on this device, without punctuation or numbers. Pick
          one to see its progress.
        </p>
      </div>
      <div className="bests-groups">
        {GROUPS.map(([group, tests]) => (
          <ul key={group} aria-label={`${group} tests`}>
            {tests.map(([value, name]) => {
              const best = pbs[bestKey(value, WORD_SET_VERSION)];
              const content = (
                <>
                  <span className="bests-name">{name}</span>
                  <strong>{best ? best.wpm : "–"}</strong>
                  <small>{best ? `${best.acc}%` : "Not yet"}</small>
                </>
              );
              return (
                <li key={value}>
                  {modes.includes(value) ? (
                    <button
                      type="button"
                      aria-pressed={mode === value}
                      title={best && `Set ${fmtDate(best.created_at)}`}
                      onClick={() => onMode(value)}
                    >
                      <span className="sr-only">{formatMode(value)}: </span>
                      {content}
                    </button>
                  ) : (
                    <div>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </section>
  );
}
