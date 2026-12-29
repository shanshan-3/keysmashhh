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
const plural = (count) => `${count} ${count === 1 ? "mistake" : "mistakes"}`;

export default function PaceChart({
  samples = EMPTY,
  comparison = EMPTY,
  comparisonLabel = "Previous best",
}) {
  const scheme = useColorScheme();
  const isPhone = usePhoneLayout();
  const points = useMemo(() => timed(samples), [samples]);
  const others = useMemo(() => timed(comparison), [comparison]);
  const series = useMemo(() => {
    const net = smoothPace(points);
    // Runs saved before mistakes were timed have none to mark.
    const mistakes = points
      .map((point, index) => ({
        x: point.second,
        count: point.missed - (points[index - 1]?.missed ?? 0),
      }))
      .filter(({ count }) => count > 0)
      .map(({ x, count }) => ({
        x,
        count,
        y: at(net, x) ?? net[0]?.y ?? null,
      }));
    return {
      net,
      other: smoothPace(others),
      mistakes,
    };
  }, [points, others]);
  const { net, other, mistakes } = series;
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
    return chartScales(
      {
        type: "linear",
        min: 0,
        max: Math.max(1, ...[...net, ...other].map((point) => point.x)),
        ticks: { callback: (value) => `${Number(value.toFixed(1))}s` },
      },
      { min: 0, max: Math.max(20, Math.ceil((highest + 2) / 20) * 20) },
    );
  }, [net, other, scheme]);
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
  return (
    <figure className="pace-chart">
      <figcaption className="chart-heading">
        <div>
          <h3>Speed during the test</h3>
          <p className="muted">{paceStory(net)}</p>
        </div>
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
      </figcaption>
      <LineChart
        data={data}
        scales={scales}
        tooltip={tooltip}
        height={isPhone ? 200 : 260}
        label={`Speed during the test, in words per minute. ${paceStory(net)} Every second is listed below.`}
      />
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
    </figure>
  );
}
