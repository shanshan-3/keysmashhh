import { dayKey, dayStreak, recentWeeks } from "./activity.js";

const WEEKS = 5;
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const tests = (count) => `${count} ${count === 1 ? "test" : "tests"}`;
const longDay = (date) =>
  date.toLocaleDateString(undefined, { month: "long", day: "numeric" });

function level(count) {
  if (!count) return 0;
  return count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4;
}

export default function PracticeCalendar({ days }) {
  const calendar = recentWeeks(days, WEEKS);
  const streak = dayStreak(days);
  const today = days[dayKey()] || 0;
  const practiced = calendar.filter(({ count }) => count > 0);
  return (
    <section className="practice-days" aria-labelledby="practice-days">
      <div>
        <h3 id="practice-days">
          {streak > 1 ? `${streak} days in a row` : "Days you practiced"}
        </h3>
        <p className="muted">
          {today ? `${tests(today)} today.` : "No tests today yet."} Stronger
          color means more tests.
        </p>
      </div>
      <p className="sr-only">
        In the last {WEEKS} weeks:{" "}
        {practiced
          .map(({ date, count }) => `${longDay(date)}, ${tests(count)}`)
          .join("; ") || "no tests"}
        .
      </p>
      <div className="day-map" aria-hidden="true">
        {WEEKDAYS.map((letter, index) => (
          <b key={index}>{letter}</b>
        ))}
        {calendar.map(({ key, date, count, today: isToday }) => (
          <span
            key={key}
            data-level={level(count)}
            className={
              count === null ? "to-come" : isToday ? "is-today" : undefined
            }
            title={
              count === null ? undefined : `${longDay(date)}: ${tests(count)}`
            }
          >
            {date.getDate()}
          </span>
        ))}
      </div>
    </section>
  );
}
