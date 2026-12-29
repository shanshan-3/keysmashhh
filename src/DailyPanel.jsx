import Keycaps from "./Keycaps.jsx";
import KeyboardMenu from "./KeyboardMenu.jsx";
import {
  dailyTitle,
  dailyWeekRow,
  formatTimeUntilNextDaily,
  utcDateKey,
} from "./daily.js";

export default function DailyPanel({
  dateKey,
  scores,
  now,
  result,
  outcome,
  keyboardView,
  running,
  onKeyboardDone,
}) {
  const week = dailyWeekRow(scores, new Date(`${dateKey}T12:00:00Z`));
  const todayEntry = outcome?.entry || scores[dateKey] || null;
  const rolledOver = utcDateKey(now) !== dateKey;
  const nextWords = rolledOver
    ? "New words are ready. Restart to get them."
    : `New words in ${formatTimeUntilNextDaily(now)}.`;

  return (
    <section className="daily-panel" aria-labelledby="daily-heading">
      <div className="daily-header">
        <div className="daily-heading-copy">
          <h1 id="daily-heading" tabIndex={-1}>
            {dailyTitle(dateKey)}
          </h1>
          <p className="muted">Everyone gets the same 50 words today.</p>
        </div>
        <KeyboardMenu
          view={keyboardView}
          running={running}
          onDone={onKeyboardDone}
        />
      </div>
      <div className="daily-week">
        <Keycaps
          items={
            result && outcome?.recorded
              ? week.items.map((item) => ({ ...item, press: item.current }))
              : week.items
          }
          className="daily-week-caps"
          label={`Last 7 days, ${week.summary}`}
        />
        <p className="daily-week-summary">{week.summary}</p>
      </div>
      {result && todayEntry ? (
        <p className="daily-status" role="status">
          {outcome?.recorded
            ? `Today's score: ${todayEntry.wpm} WPM. ${nextWords}`
            : `Practice test. Today's score: ${todayEntry.wpm} WPM. ${nextWords}`}
        </p>
      ) : todayEntry ? (
        <p className="daily-status">
          Today&apos;s score: <strong>{todayEntry.wpm} WPM</strong>. More tests
          today are practice.
        </p>
      ) : null}
    </section>
  );
}
