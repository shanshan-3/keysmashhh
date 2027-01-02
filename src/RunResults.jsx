import { useEffect, useMemo, useState } from "react";
import { ghostOutcome, ghostPace } from "./ghosts.js";
import { isPracticeMode } from "./history.js";

import CountUp from "./CountUp.jsx";
import KeycapBurst from "./KeycapBurst.jsx";
import PaceChart, { SpeedTable } from "./PaceChart.jsx";
import MissedWords from "./MissedWords.jsx";
import MissedKeysChart from "./MissedKeysChart.jsx";
import ShareCard from "./ShareCard.jsx";

// Whoever opens the details sees them after every test of this visit.
let moreOpen = false;

// Smaller gaps than this are ordinary ups and downs.
const NOTICEABLE = 2;

// One plain line on how this score compares.
function resultStory(result, ghost, rival) {
  const { wpm, previous, usual } = result;
  if (ghost) {
    const gap = wpm - ghost.wpm;
    const compared =
      gap === 0
        ? "You typed at the same speed."
        : `You were ${Math.abs(gap)} ${gap > 0 ? "faster" : "slower"}.`;
    return {
      title: ghostOutcome(result, ghost),
      detail: `${compared} ${rival || "The ghost"} typed ${ghost.wpm} words per minute with ${ghost.accuracy}% accuracy.`,
    };
  }
  if (result.isBest)
    return {
      title: "New personal best",
      detail: !previous
        ? "This is your first score here. Type again to beat it."
        : wpm > previous.wpm
          ? `${wpm - previous.wpm} faster than your old best of ${previous.wpm}.`
          : "The same speed as your old best, with better accuracy.",
    };
  if (result.mode.startsWith("daily"))
    return {
      title: "Daily test finished",
      detail: "Come back tomorrow for new words.",
    };
  const best = previous ? `Your best is ${previous.wpm}.` : "";
  if (usual === null)
    return isPracticeMode(result.mode)
      ? {
          title: "Practice finished",
          detail: "Practice tests do not count as bests.",
        }
      : { title: "Test finished", detail: best };
  const gap = wpm - usual;
  return {
    title:
      gap >= NOTICEABLE
        ? "Faster than usual"
        : gap <= -NOTICEABLE
          ? "Slower than usual"
          : "Right at your usual speed",
    detail: `You usually type about ${usual} here. ${best}`.trim(),
  };
}

export default function RunResults({
  ref,
  result,
  ghost,
  challengedHandle,
  testLabel,
  pb,
  streak = 0,
  celebrate = false,
  saveStatus,
  shareTitle,
  onRestart,
  onRematch,
  onWeakKeys,
  onMissedWords,
  onBack,
}) {
  const [shareOpen, setShareOpen] = useState(false);
  const [more, setMore] = useState(moreOpen);

  useEffect(() => {
    setShareOpen(false);
  }, [result?.id]);

  const { title, detail } = resultStory(result, ghost, challengedHandle);
  const best = ghost ? ghost.wpm : pb?.wpm;
  const ghostSamples = useMemo(
    () => (ghost ? ghostPace(ghost) : undefined),
    [ghost],
  );
  const mistakes = Object.values(result.missed_keys || {}).reduce(
    (sum, count) => sum + count,
    0,
  );

  return (
    <section
      className="results"
      ref={ref}
      tabIndex={-1}
      aria-label="Test results"
      onKeyDown={(e) => {
        if (shareOpen) return;
        if (e.key === "Tab" && !e.shiftKey && e.target === e.currentTarget) {
          e.preventDefault();
          onRestart();
        }
      }}
    >
      <h2 className="sr-only">Results</h2>
      {/* The score is laid out like a small keyboard. */}
      <div className="score-board">
        <div className="result-story">
          <h3 className={result.isBest ? "best-stamp" : undefined}>{title}</h3>
          <p className="muted">{detail}</p>
          {testLabel && <p className="result-test">{testLabel}</p>}
        </div>
        <div className="score-speed">
          <p className="score-keys">
            <span className="sr-only">{result.wpm}</span>
            {[...String(result.wpm)].map((digit, index) => (
              <span
                className="score-key"
                key={`${result.id}-${index}`}
                aria-hidden="true"
              >
                {digit}
              </span>
            ))}
            {celebrate && <KeycapBurst key={result.id} />}
          </p>
          <p className="metric-label">Words per minute</p>
        </div>
        <dl className="score-stats">
          <div>
            <dt>Accuracy</dt>
            <dd>
              <CountUp value={result.acc} />%
            </dd>
          </div>
          <div>
            <dt>Mistakes</dt>
            <dd>{mistakes}</dd>
          </div>
          <div>
            <dt>Steadiness</dt>
            <dd>{result.consistency}%</dd>
          </div>
          <div>
            <dt>Best streak</dt>
            <dd>{streak}</dd>
          </div>
          {best && (
            <div>
              <dt>{ghost ? "Ghost" : "Your best"}</dt>
              <dd>{best}</dd>
            </div>
          )}
        </dl>
        <div className="result-actions">
          <button className="button primary" onClick={() => onRestart()}>
            {ghost ? "Rematch" : "Type again"} <kbd>Tab</kbd>
          </button>
          {!ghost && pb && (
            <button className="button result-secondary" onClick={onRematch}>
              Race your best
            </button>
          )}
          {ghost && (
            <button
              className="button result-secondary"
              onClick={() => onBack()}
            >
              Leave race
            </button>
          )}
          <button
            type="button"
            className="button result-share"
            onClick={() => setShareOpen(true)}
          >
            Share result
          </button>
          {!ghost && Object.keys(result.missed_keys || {}).length > 0 && (
            <button className="text-button" onClick={onWeakKeys}>
              Practice missed keys
            </button>
          )}
        </div>
      </div>
      <PaceChart
        compact
        samples={result.samples}
        comparison={ghostSamples}
        comparisonLabel="Ghost"
      />
      <details
        className="result-more"
        open={more}
        onToggle={(event) => {
          if (event.target !== event.currentTarget) return;
          moreOpen = event.currentTarget.open;
          setMore(moreOpen);
        }}
      >
        <summary>See details</summary>
        {more && (
          <>
            <MissedWords
              words={result.missed_words}
              onPractice={onMissedWords}
            />
            <MissedKeysChart missed={result.missed_keys} />
            <SpeedTable
              samples={result.samples}
              comparison={ghostSamples}
              comparisonLabel="Ghost"
            />
            <p className="muted">
              Counting your mistakes too, you typed {result.raw} words per
              minute. The test took {Number(result.elapsed_s.toFixed(1))}{" "}
              seconds.
            </p>
          </>
        )}
      </details>
      <p className="result-meta" role="status">
        {saveStatus}
      </p>
      <ShareCard
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        result={result}
        ghost={ghost}
        shareTitle={shareTitle}
      />
    </section>
  );
}
