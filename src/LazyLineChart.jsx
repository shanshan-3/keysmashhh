import { lazy, Suspense } from "react";

function Unavailable({ height }) {
  return (
    <p className="empty-copy" role="status" style={{ minHeight: height }}>
      The chart could not load. Reload the page to try again.
    </p>
  );
}

// A failed download must not take the page down with it.
const load = () =>
  import("./LineChart.jsx").catch(() => ({ default: Unavailable }));
const LineChart = lazy(load);

// Fetched once the page is quiet, so it is ready before the first test ends.
const whenIdle =
  globalThis.requestIdleCallback ?? ((run) => setTimeout(run, 1500));
whenIdle(() => import("./LineChart.jsx").catch(() => {}));

export default function LazyLineChart({
  height = 230,
  className = "",
  ...props
}) {
  return (
    <Suspense
      fallback={
        <div className={`line-chart ${className}`} style={{ height }} />
      }
    >
      <LineChart height={height} className={className} {...props} />
    </Suspense>
  );
}
