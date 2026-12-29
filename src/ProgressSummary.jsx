import { AVERAGE_RUNS } from "./chartMath.js";

const average = (runs, metric) =>
  Math.round(runs.reduce((sum, run) => sum + run[metric], 0) / runs.length);
const slips = (accuracy) =>
  accuracy === 100
    ? "almost no wrong keys"
    : `about ${100 - accuracy} wrong in every 100 keys`;
// Smaller changes than this are ordinary ups and downs.
const NOTICEABLE = 2;

function headline(runs) {
  const latest = runs.slice(0, AVERAGE_RUNS);
  const before = runs.slice(AVERAGE_RUNS, AVERAGE_RUNS * 2);
  const missing = AVERAGE_RUNS * 2 - runs.length;
  if (missing > 0)
    return {
      title:
        runs.length === 1 ? "Your first test is in." : "You're off to a start.",
      detail: `Take ${missing} more ${missing === 1 ? "test" : "tests"} like this to see if you're getting faster.`,
    };
  const now = average(latest, "wpm");
  const then = average(before, "wpm");
  const compared = `Your last ${AVERAGE_RUNS} tests averaged ${now} words per minute. The ${AVERAGE_RUNS} before averaged ${then}.`;
  if (now - then >= NOTICEABLE)
    return { title: "You're getting faster.", detail: compared };
  if (then - now >= NOTICEABLE)
    return { title: "A little slower lately.", detail: compared };
  return { title: "Your speed is steady.", detail: compared };
}

// Runs arrive newest first.
export default function ProgressSummary({ runs }) {
  const mixed = new Set(runs.map((run) => run.mode)).size > 1;
  const latest = runs.slice(0, AVERAGE_RUNS);
  const { title, detail } = mixed
    ? {
        title: "All your tests together.",
        detail: "Pick one test type above to see if you're getting faster.",
      }
    : headline(runs);
  return (
    <section className="progress-summary" aria-labelledby="progress-title">
      <h2 id="progress-title">{title}</h2>
      <p>{detail}</p>
      <dl className="history-summary">
        <div>
          <dt>Usual speed</dt>
          <dd>
            {average(latest, "wpm")} <small>words per minute</small>
          </dd>
        </div>
        <div>
          <dt>Fastest</dt>
          <dd>
            {Math.max(...runs.map((run) => run.wpm))}{" "}
            <small>words per minute</small>
          </dd>
        </div>
        <div>
          <dt>Accuracy</dt>
          <dd>
            {average(latest, "acc")}%{" "}
            <small>{slips(average(latest, "acc"))}</small>
          </dd>
        </div>
      </dl>
    </section>
  );
}
