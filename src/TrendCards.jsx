import { useMemo } from "react";
import LineChart from "./LazyLineChart.jsx";
import { AVERAGE_RUNS, axisRange } from "./chartMath.js";
import { chartScales } from "./chartTheme.js";
import { fmtDate } from "./history.js";
import useColorScheme from "./useColorScheme.js";

const SHOWN = 20;
const METRICS = {
  wpm: {
    title: "Speed",
    unit: " words per minute",
    better: "faster",
    worse: "slower",
    step: 1,
    ceiling: Infinity,
  },
  acc: {
    title: "Accuracy",
    unit: "%",
    better: "points better",
    worse: "points lower",
    step: 0.1,
    ceiling: 100,
  },
};

// How the latest test compares with the ones just before it.
function compare(values, { unit, better, worse, step }) {
  const before = values.slice(-AVERAGE_RUNS - 1, -1);
  const round = (value) => Number((Math.round(value / step) * step).toFixed(1));
  const usual = round(
    before.reduce((sum, value) => sum + value, 0) / before.length,
  );
  const change = round(values.at(-1) - usual);
  const than = `than your usual ${usual}${unit === "%" ? "%" : ""}`;
  if (!change) return "The same as your usual.";
  return `${Math.abs(change)} ${change > 0 ? better : worse} ${than}.`;
}

function TrendCard({ runs, metric }) {
  const scheme = useColorScheme();
  const settings = METRICS[metric];
  const values = useMemo(() => runs.map((run) => run[metric]), [runs, metric]);
  const latest = values.at(-1);
  const story =
    values.length > 1
      ? compare(values, settings)
      : "Take one more test to compare.";
  const data = useMemo(
    () => ({
      labels: runs.map((run) => fmtDate(run.created_at)),
      datasets: [
        {
          data: values,
          borderWidth: 2.5,
          borderJoinStyle: "round",
          // Only the latest test is marked until the pointer is near another.
          pointRadius: values.map((_, index) =>
            index === values.length - 1 ? 5 : 2,
          ),
        },
      ],
    }),
    [runs, values, scheme],
  );
  const scales = useMemo(
    () =>
      chartScales(
        { offset: false, ticks: { display: false } },
        {
          ...axisRange(values, settings.ceiling),
          ticks:
            settings.unit === "%"
              ? { callback: (value) => `${value}%`, maxTicksLimit: 4 }
              : { maxTicksLimit: 4 },
        },
      ),
    [values, settings, scheme],
  );
  const tooltip = useMemo(
    () => ({
      label: (item) => `${item.parsed.y}${settings.unit}`,
    }),
    [settings],
  );
  return (
    <figure className="trend-card">
      <figcaption>
        <h3>{settings.title}</h3>
        <strong>
          {latest}
          {metric === "acc" && "%"} <small>latest</small>
        </strong>
        <p className="muted">{story}</p>
      </figcaption>
      {values.length > 1 && (
        <>
          <LineChart
            data={data}
            scales={scales}
            tooltip={tooltip}
            height={150}
            label={`${settings.title} in your last ${values.length} tests, oldest first: ${values.join(", ")}.`}
          />
          <p className="trend-ends" aria-hidden="true">
            <span>Oldest</span>
            <span>Latest</span>
          </p>
        </>
      )}
    </figure>
  );
}

// Runs arrive newest first; the charts read oldest to newest.
export default function TrendCards({ runs }) {
  const shown = useMemo(
    () =>
      runs
        .filter((run) => Number.isFinite(run.wpm) && Number.isFinite(run.acc))
        .slice(0, SHOWN)
        .reverse(),
    [runs],
  );
  if (!shown.length) return null;
  return (
    <div className="stats-grid">
      <TrendCard runs={shown} metric="wpm" />
      <TrendCard runs={shown} metric="acc" />
    </div>
  );
}
