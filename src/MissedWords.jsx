import { useId } from "react";

// Shared missed-words list used on the results view and in Stats > Progress.
export default function MissedWords({
  words,
  onPractice,
  title = "Words you missed",
  subtitle,
}) {
  const headingId = useId();
  if (!Array.isArray(words) || !words.length) return null;
  const items = words
    .map((entry) =>
      typeof entry === "string"
        ? { word: entry, count: null }
        : Array.isArray(entry)
          ? { word: entry[0], count: entry[1] }
          : entry,
    )
    .filter((item) => item?.word);
  if (!items.length) return null;
  const wordList = items.map((item) => item.word);
  return (
    <section className="missed-words" aria-labelledby={headingId}>
      <div className="missed-words-head">
        <div>
          <h3 id={headingId}>{title}</h3>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
        {onPractice && (
          <button
            type="button"
            className="button"
            onClick={() => onPractice(wordList)}
          >
            Practice these words
          </button>
        )}
      </div>
      <ul className="missed-word-list">
        {items.map(({ word, count }) => (
          <li key={word} className="missed-word-chip">
            <span>{word}</span>
            {count > 1 && (
              <>
                <small aria-hidden="true">×{count}</small>
                <span className="sr-only">missed {count} times</span>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
