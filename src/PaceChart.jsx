import { useMemo } from "react";
import LineChart from "./LazyLineChart.jsx";
import { chartColor, chartScales } from "./chartTheme.js";
import useColorScheme from "./useColorScheme.js";
import usePhoneLayout from "./usePhoneLayout.js";
import { paceStory, smoothPace } from "./chartMath.js";

const EMPTY = [];
const timed = (samples) =>
  (Array.isArray(samples) ? samples : EMPTY).filter((sample) =>
    Number.isFinite(sample?.second),
  );
const at = (series, x) => series.find((point) => point.x === x)?.y;
const nearest = (series, x) =>
  series.reduce(
    (best, point) =>
      Math.abs(point.x - x) < Math.abs((best?.x ?? Infinity) - x)
        ? point
        : best,
    null,
  );
// The first point is the average speed since the start, so the line can begin
// at zero seconds.
const fromStart = (series) =>
  series.length && series[0].y !== null
    ? [{ x: 0, y: series[0].y }, ...series]
    : series;
const plural = (count) => `${count} ${count === 1 ? "mistake" : "mistakes"}`;

// Runs saved before mistakes were timed have none to mark.
const mistakesIn = (points) =>
  points
    .map((point, index) => ({
      x: point.second,
      count: point.missed - (points[index - 1]?.missed ?? 0),
    }))
    .filter(({ count }) => count > 0);

export function SpeedTable({
  samples = EMPTY,
  comparison = EMPTY,
  comparisonLabel,
}) {
  const points = timed(samples);
  const others = timed(comparison);
  const mistakes = mistakesIn(points);
  if (!points.length) return null;
  return (
    <details className="sample-details">
      <summary>See every second</summary>
      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Speed by second"
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Second</th>
              <th scope="col">Words per minute</th>
              {mistakes.length > 0 && <th scope="col">Mistakes</th>}
              {others.length > 0 && <th scope="col">{comparisonLabel}</th>}
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.second}>
                <td>{Number(point.second.toFixed(1))}</td>
                <td>
                  {Number.isFinite(point.net) ? point.net : "Unavailable"}
                </td>
                {mistakes.length > 0 && (
                  <td>
                    {mistakes.find(({ x }) => x === point.second)?.count ?? 0}
                  </td>
                )}
                {others.length > 0 && (
                  <td>
                    {others.findLast(
                      ({ second }) => second <= point.second + 0.5,
                    )?.net ?? ""}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

// Compact leaves out the heading and the table, for the results screen.
export default function PaceChart({
  samples = EMPTY,
  comparison = EMPTY,
  comparisonLabel = "Previous best",
  compact = false,
}) {
  const scheme = useColorScheme();
  const isPhone = usePhoneLayout();
  const points = useMemo(() => timed(samples), [samples]);
  const others = useMemo(() => timed(comparison), [comparison]);
  const series = useMemo(() => {
    const pace = smoothPace(points);
    const net = fromStart(pace);
    const mistakes = mistakesIn(points).map((mistake) => ({
      ...mistake,
      y: at(net, mistake.x) ?? net[0]?.y ?? null,
    }));
    return {
      net,
      story: paceStory(pace),
      other: fromStart(smoothPace(others)),
      mistakes,
    };
  }, [points, others]);
  const { net, story, other, mistakes } = series;
  const data = useMemo(() => {
    const line = { pointRadius: 0, spanGaps: false };
    return {
      datasets: [
        {
          ...line,
          label: "Mistakes",
          data: mistakes,
          showLine: false,
          pointStyle: "crossRot",
          pointRadius: 5,
          pointHoverRadius: 6,
          pointBorderWidth: 2,
          pointBorderColor: chartColor("--danger"),
        },
        {
          ...line,
          label: "Speed",
          data: net,
          borderWidth: 2.5,
          fill: "origin",
          backgroundColor: `${chartColor("--accent")}14`,
        },
        {
          ...line,
          label: comparisonLabel,
          data: other,
          borderColor: chartColor("--text"),
          borderDash: [6, 5],
          borderWidth: 1.5,
        },
      ].filter((set) => set.data.some((point) => point.y !== null)),
    };
  }, [net, other, mistakes, comparisonLabel, scheme]);
  const scales = useMemo(() => {
    const highest = Math.max(
      0,
      ...[...net, ...other].map((point) => point.y ?? 0),
    );
    const top = Math.max(20, Math.ceil((highest + 2) / 20) * 20);
    return chartScales(
      {
        type: "linear",
        min: 0,
        max: Math.max(1, ...[...net, ...other].map((point) => point.x)),
        ticks: { callback: (value) => `${Number(value.toFixed(1))}s` },
      },
      { min: 0, max: top, ticks: compact ? { stepSize: top / 2 } : undefined },
    );
  }, [net, other, scheme, compact]);
  const tooltip = useMemo(
    () => ({
      title: (items) =>
        items.length ? `${Number(items[0].parsed.x.toFixed(1))}s` : "",
      beforeBody: (items) => {
        const x = items[0]?.parsed.x;
        if (x === undefined) return [];
        const now = nearest(net, x)?.y;
        const then = nearest(other, x)?.y;
        const missed = mistakes.find((mistake) => mistake.x === x)?.count;
        return [
          Number.isFinite(now) && `${now} words per minute`,
          Number.isFinite(then) && `${comparisonLabel} ${then}`,
          missed && plural(missed),
        ].filter(Boolean);
      },
      label: () => [],
    }),
    [net, other, mistakes, comparisonLabel],
  );

  if (!points.length)
    return (
      <p className="empty-copy">
        This test has no speed details. New tests record them.
      </p>
    );
  const legend = (
    <div className="chart-legend">
      <span>
        <i /> Speed
      </span>
      {other.length > 0 && (
        <span>
          <i className="dashed" /> {comparisonLabel}
        </span>
      )}
      {mistakes.length > 0 && (
        <span>
          <b aria-hidden="true">×</b> Mistakes
        </span>
      )}
    </div>
  );
  return (
    <figure className={`pace-chart${compact ? " is-compact" : ""}`}>
      {!compact && (
        <figcaption className="chart-heading">
          <div>
            <h3>Speed during the test</h3>
            <p className="muted">{story}</p>
          </div>
          {legend}
        </figcaption>
      )}
      <LineChart
        data={data}
        scales={scales}
        tooltip={tooltip}
        height={compact ? 116 : isPhone ? 200 : 260}
        label={`Speed during the test, in words per minute. ${story} Every second is listed below.`}
      />
      {compact && other.length > 0 && legend}
      {!compact && (
        <SpeedTable
          samples={samples}
          comparison={comparison}
          comparisonLabel={comparisonLabel}
        />
      )}
    </figure>
  );
}
