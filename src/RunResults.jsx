import { useEffect, useState } from "react";
import { ghostOutcome, ghostPace } from "./ghosts.js";

import CountUp from "./CountUp.jsx";
import KeycapBurst from "./KeycapBurst.jsx";
import PaceChart from "./PaceChart.jsx";
import MissedWords from "./MissedWords.jsx";
import MissedKeysChart from "./MissedKeysChart.jsx";
import ShareCard from "./ShareCard.jsx";

export default function RunResults({
  ref,
  result,
  ghost,
  challengedHandle,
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

  useEffect(() => {
    setShareOpen(false);
  }, [result?.id]);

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
      {result.isBest && <p className="best-stamp">New personal best</p>}
      {ghost && (
        <div className="ghost-result">
          <h3>{ghostOutcome(result, ghost)}</h3>
          <p>
            {challengedHandle || "Ghost"}: {ghost.wpm} WPM, {ghost.accuracy}%
            accuracy. You: {result.wpm - ghost.wpm >= 0 ? "+" : ""}
            {result.wpm - ghost.wpm} WPM,{" "}
            {Number((result.acc - ghost.accuracy).toFixed(1)) >= 0 ? "+" : ""}
            {Number((result.acc - ghost.accuracy).toFixed(1))} accuracy points
          </p>
        </div>
      )}
      <div className="result-hero">
        <div>
          <span className="metric-label">Words per minute</span>
          <strong>
            <CountUp value={result.wpm} />
          </strong>
          {celebrate && <KeycapBurst key={result.id} />}
        </div>
        <div>
          <span className="metric-label">Accuracy</span>
          <strong>
            <CountUp value={result.acc} />
            <small>%</small>
          </strong>
        </div>
      </div>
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
          <button className="button result-secondary" onClick={() => onBack()}>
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
      <PaceChart
        samples={result.samples}
        comparison={ghost ? ghostPace(ghost) : result.previous?.samples || []}
        comparisonLabel={ghost ? "Ghost" : "Previous best"}
      />
      <dl className="result-details">
        <div>
          <dt>Speed including mistakes</dt>
          <dd>{result.raw}</dd>
        </div>

        <div>
          <dt>Steadiness</dt>
          <dd>{result.consistency}%</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd>{Number(result.elapsed_s.toFixed(1))} seconds</dd>
        </div>
        {streak > 0 && (
          <div>
            <dt>Longest streak</dt>
            <dd>
              {streak} {streak === 1 ? "letter" : "letters"}
            </dd>
          </div>
        )}
      </dl>
      <MissedWords words={result.missed_words} onPractice={onMissedWords} />
      <MissedKeysChart missed={result.missed_keys} />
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
