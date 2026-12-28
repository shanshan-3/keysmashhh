import { useId, useState } from "react";

const day = (date) =>
  date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
const weekStart = (bucket) => new Date(`${bucket.week}T00:00:00Z`);

function weekLabel(bucket) {
  const end = weekStart(bucket);
  end.setUTCDate(end.getUTCDate() + 6);
  const count = Number(bucket.value?.run_count || 0);
  return `${day(weekStart(bucket))} to ${day(end)}: ${count} ${count === 1 ? "test" : "tests"}`;
}

export default function ProfileActivity({ activity }) {
  const id = useId();
  const [selectedIndex, setSelected] = useState(51);
  const [hovered, setHovered] = useState(null);
  const buckets = [...activity]
    .sort((a, b) => a.week_start.localeCompare(b.week_start))
    .map((value) => ({ week: value.week_start, value }));
  const selected = Math.min(selectedIndex, Math.max(0, buckets.length - 1));
  const maximum = Math.max(
    0,
    ...buckets.map((bucket) => Number(bucket.value?.run_count || 0)),
  );
  const total = buckets.reduce(
    (sum, bucket) => sum + Number(bucket.value?.run_count || 0),
    0,
  );

  function move(event) {
    const last = buckets.length - 1;
    const next = {
      ArrowRight: Math.min(last, selected + 1),
      ArrowDown: Math.min(last, selected + 1),
      ArrowLeft: Math.max(0, selected - 1),
      ArrowUp: Math.max(0, selected - 1),
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setSelected(next);
    setHovered(null);
  }

  function inspect(event) {
    const week = event.target.closest("[data-week-index]");
    if (!week) return;
    setSelected(Number(week.dataset.weekIndex));
    setHovered(null);
    event.currentTarget.focus();
  }

  return (
    <section className="profile-activity" aria-labelledby={`${id}-heading`}>
      <div className="section-heading">
        <h2 id={`${id}-heading`}>Tests each week.</h2>
        {buckets.length > 0 && (
          <p>
            {total} {total === 1 ? "test" : "tests"} in {buckets.length} weeks
          </p>
        )}
      </div>
      {buckets.length === 0 ? (
        <p className="empty-copy">
          Weekly activity is unavailable for this profile. Reload the page to
          request it again.
        </p>
      ) : maximum === 0 ? (
        <p className="empty-copy">
          No tests saved online in the past {buckets.length} weeks.
        </p>
      ) : (
        <>
          <p id={`${id}-instructions`} className="profile-data-note">
            Weeks start on Monday (UTC).
          </p>
          <div
            className="activity-strikes"
            role="slider"
            tabIndex={0}
            aria-label="Tests finished each week"
            aria-describedby={`${id}-instructions`}
            aria-valuemin={1}
            aria-valuemax={buckets.length}
            aria-valuenow={selected + 1}
            aria-valuetext={weekLabel(buckets[selected])}
            onFocus={() => setHovered(null)}
            onPointerLeave={() => setHovered(null)}
            onClick={inspect}
            onKeyDown={move}
          >
            {buckets.map((bucket, index) => (
              <span
                key={bucket.week}
                data-week-index={index}
                aria-hidden="true"
                className={`activity-week${selected === index ? " selected" : ""}${hovered === index ? " hovered" : ""}`}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") setHovered(index);
                }}
              >
                <span
                  className="activity-strike"
                  aria-hidden="true"
                  style={{
                    height: `${(Number(bucket.value?.run_count || 0) / maximum) * 100}%`,
                  }}
                />
              </span>
            ))}
          </div>
          <div className="activity-dates" aria-hidden="true">
            <span>{day(weekStart(buckets[0]))}</span>
            <span>{day(weekStart(buckets.at(-1)))}</span>
          </div>
          <p
            className="activity-detail"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {weekLabel(buckets[hovered ?? selected])}
          </p>
        </>
      )}
    </section>
  );
}
