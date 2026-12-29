import { useId, useMemo, useState } from "react";
import LineChart from "./LazyLineChart.jsx";
import { chartScales } from "./chartTheme.js";
import useColorScheme from "./useColorScheme.js";
import usePhoneLayout from "./usePhoneLayout.js";
import { axisRange } from "./chartMath.js";
import { formatMode } from "./history.js";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const ranges = [
  { weeks: 12, label: "12 weeks" },
  { weeks: 26, label: "6 months" },
  { weeks: 52, label: "1 year" },
];

const shortWeek = (week) =>
  week
    ? new Date(`${week}T00:00:00Z`).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    : "";

function currentUtcWeek() {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.getTime();
}

export default function ProfileImprovement({ modes, trends }) {
  const id = useId();
  const scheme = useColorScheme();
  const isPhone = usePhoneLayout();
  const [chosenMode, setChosenMode] = useState("");
  const [weeks, setWeeks] = useState(12);
  const mode =
    modes.find((record) => record.mode === chosenMode)?.mode ||
    modes[0]?.mode ||
    "";
  const currentWeek = currentUtcWeek();
  const buckets = useMemo(() => {
    const values = new Map(
      (trends || [])
        .filter((entry) => entry.mode === mode)
        .map((entry) => [entry.week_start, entry]),
    );
    return Array.from({ length: weeks }, (_, index) => {
      const week = new Date(currentWeek - (weeks - index - 1) * WEEK_MS)
        .toISOString()
        .slice(0, 10);
      return { week, value: values.get(week) };
    });
  }, [trends, mode, weeks, currentWeek]);
  const measured = buckets.filter((bucket) => bucket.value);
  const data = useMemo(() => {
    return {
      labels: buckets.map((bucket) => bucket.week),
      datasets: [
        {
          label: "Weekly average",
          data: buckets.map((bucket) =>
            bucket.value ? Number(bucket.value.average_wpm) : null,
          ),
          spanGaps: false,
          borderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
      ],
    };
  }, [buckets]);
  const scales = useMemo(
    () =>
      chartScales(
        {
          type: "category",
          ticks: { callback: (index) => shortWeek(buckets[index]?.week) },
        },
        axisRange(
          measured.length
            ? measured.map((bucket) => Number(bucket.value.average_wpm))
            : [0],
        ),
      ),
    [buckets, scheme],
  );
  const tooltip = useMemo(
    () => ({
      title: (items) => `Week of ${shortWeek(items[0]?.label)}`,
      label: (item) =>
        `${item.parsed.y} words a minute over ${buckets[item.dataIndex].value?.run_count ?? 0} ${buckets[item.dataIndex].value?.run_count === 1 ? "test" : "tests"}`,
    }),
    [buckets],
  );
  const first = Math.round(Number(measured[0]?.value.average_wpm));
  const latest = Math.round(Number(measured.at(-1)?.value.average_wpm));
  const story =
    measured.length < 2
      ? "Each dot is one week. Higher is faster."
      : latest === first
        ? `Holding at about ${latest} words a minute.`
        : `Now about ${latest} words a minute, ${latest > first ? "up" : "down"} from ${first}.`;
  const range = ranges.find((entry) => entry.weeks === weeks).label;

  return (
    <section className="profile-improvement" aria-labelledby={`${id}-heading`}>
      <div className="section-heading">
        <h2 id={`${id}-heading`}>Speed each week.</h2>
        {measured.length > 0 && <p>{story}</p>}
      </div>
      {trends == null ? (
        <p className="empty-copy">
          Weekly speeds are unavailable for this profile. Reload the page to
          request it again.
        </p>
      ) : modes.length === 0 ? (
        <p className="empty-copy">
          Speeds appear here after the first test saved online.
        </p>
      ) : (
        <>
          <div className="improvement-controls">
            <label htmlFor={`${id}-mode`}>
              Test type
              <select
                id={`${id}-mode`}
                value={mode}
                onChange={(event) => setChosenMode(event.target.value)}
              >
                {modes.map((record) => (
                  <option key={record.mode} value={record.mode}>
                    {formatMode(record.mode)}
                  </option>
                ))}
              </select>
            </label>
            <div
              className="segmented"
              role="group"
              aria-label="Improvement range"
            >
              {ranges.map((entry) => (
                <button
                  key={entry.weeks}
                  aria-pressed={weeks === entry.weeks}
                  onClick={() => setWeeks(entry.weeks)}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
          {measured.length === 0 ? (
            <p className="empty-copy">
              No tests of this type in this time. Pick a longer time or another
              test type.
            </p>
          ) : (
            <LineChart
              className="improvement-chart"
              height={isPhone ? 200 : 272}
              data={data}
              scales={scales}
              tooltip={tooltip}
              label={`${formatMode(mode)} average words a minute each week over ${range}. Gaps are weeks without tests. Every week is listed below.`}
            />
          )}
          <details className="improvement-data">
            <summary>See every week</summary>
            <div
              className="table-scroll"
              role="region"
              aria-label="Weekly improvement data"
              tabIndex={0}
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Week starting</th>
                    <th scope="col">Words a minute</th>
                    <th scope="col">Tests</th>
                  </tr>
                </thead>
                <tbody>
                  {buckets.map((bucket) => (
                    <tr key={bucket.week}>
                      <th scope="row">{bucket.week}</th>
                      <td>
                        {bucket.value ? bucket.value.average_wpm : "No tests"}
                      </td>
                      <td>{bucket.value?.run_count ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
