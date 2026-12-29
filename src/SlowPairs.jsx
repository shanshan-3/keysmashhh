import { useId } from "react";

// Letter pairs that take longer than the typist's usual speed.
export default function SlowPairs({ pairs, onPractice }) {
  const headingId = useId();
  if (!pairs.length) return null;
  return (
    <section className="missed-words" aria-labelledby={headingId}>
      <div className="missed-words-head">
        <div>
          <h3 id={headingId}>Letters you type slowly</h3>
          <p className="muted">
            Two letters in a row that take you longer than usual.
          </p>
        </div>
        <button type="button" className="button" onClick={onPractice}>
          Practice slow letters
        </button>
      </div>
      <ul className="missed-word-list">
        {pairs.map(({ pair, slower }) => (
          <li key={pair} className="missed-word-chip">
            <span>{pair}</span>
            <small>{slower}% slower</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
