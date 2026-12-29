import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase.js";
import { loadActivity } from "./activity.js";
import {
  fmtDate,
  formatMode,
  isPracticeMode,
  loadHistory,
  loadPbs,
} from "./history.js";
import PaceChart from "./PaceChart.jsx";
import MissedKeysChart from "./MissedKeysChart.jsx";
import MissedKeyboard from "./MissedKeyboard.jsx";
import MissedWords from "./MissedWords.jsx";
import ProgressSummary from "./ProgressSummary.jsx";
import TrendCards from "./TrendCards.jsx";
import BestsStrip from "./BestsStrip.jsx";
import PracticeCalendar from "./PracticeCalendar.jsx";
import useRunHistory from "./useRunHistory.js";
import { RUN_PAGE_SIZE } from "./cloudHistory.js";
import SlowPairs from "./SlowPairs.jsx";
import { slowestPairs, topMissedWords } from "./weakKeys.js";

const TABS = [
  ["trends", "Progress"],
  ["runs", "Past tests"],
];

function mostUsedMode(runs) {
  const counts = {};
  for (const { mode, wpm } of runs)
    if (wpm > 0 && !isPracticeMode(mode))
      counts[mode] = (counts[mode] || 0) + 1;
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || "all";
}

export default function Stats({
  user,
  onLogin,
  onBack,
  onPractice,
  onMissedWords,
  onSlowPairs,
  freshRun,
  embedded = false,
  cloudModes = [],
}) {
  const [source, setSource] = useState("local");
  const [discovered, setDiscovered] = useState({ account: null, modes: [] });
  const detailHeading = useRef(null);
  const focusDetail = useRef(false);
  const localRuns = useMemo(
    () =>
      [...loadHistory()].sort(
        (a, b) =>
          b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
      ),
    [freshRun],
  );
  const activity = useMemo(loadActivity, [freshRun]);
  const pbs = useMemo(loadPbs, [freshRun]);
  const [tab, setTab] = useState("trends");
  // Each tab keeps its own filter. A trend needs runs that compare, so it opens
  // on the mode used most; the run list opens on everything.
  const [filters, setFilters] = useState(() => ({
    trends: mostUsedMode(localRuns),
    runs: "all",
  }));
  const mode = filters[tab];
  const setMode = (value) => setFilters({ ...filters, [tab]: value });
  const history = useRunHistory({
    source,
    userId: user?.id,
    mode,
    freshRun,
    localRuns,
  });
  const modeKey = history.modes.join("|");
  useEffect(() => {
    if (source !== "cloud" || !user?.id) return;
    setDiscovered((previous) => ({
      account: user.id,
      modes: [
        ...new Set([
          ...(previous.account === user.id ? previous.modes : []),
          ...history.modes,
        ]),
      ],
    }));
  }, [modeKey, source, user?.id]);
  useEffect(() => {
    if (focusDetail.current && history.selected) {
      focusDetail.current = false;
      detailHeading.current?.focus();
      detailHeading.current?.scrollIntoView({ block: "nearest" });
    }
  }, [history.selected?.id]);

  const modes = [
    ...new Set(
      source === "local"
        ? localRuns.map((run) => run.mode)
        : [
            ...cloudModes,
            ...(discovered.account === user?.id ? discovered.modes : []),
            ...history.modes,
            ...(mode === "all" ? [] : [mode]),
          ],
    ),
  ];
  // A test nobody typed in says nothing about speed.
  const recent = history.overview.filter((run) => run.wpm > 0);
  const trippedWords = useMemo(
    () => topMissedWords(localRuns, 12),
    [localRuns],
  );
  const slowPairs = useMemo(() => slowestPairs(localRuns, 6), [localRuns]);
  const selectedIndex = history.rows.findIndex(
    (run) => run.id === history.selected?.id,
  );
  function selectRun(run) {
    history.select(run.id);
    // Selecting the already active row still takes keyboard users to its charts.
    requestAnimationFrame(() => {
      detailHeading.current?.focus();
      detailHeading.current?.scrollIntoView({ block: "nearest" });
    });
  }
  function changePage(index, edge = "first") {
    focusDetail.current = true;
    history.pageTo(index, edge);
  }
  function adjacent(direction) {
    const next = history.rows[selectedIndex + direction];
    if (next) selectRun(next);
    else changePage(history.page + direction, direction < 0 ? "last" : "first");
  }
  function moveTab(event) {
    const index = TABS.findIndex(([id]) => id === tab);
    const next = {
      ArrowRight: (index + 1) % TABS.length,
      ArrowLeft: (index + TABS.length - 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setTab(TABS[next][0]);
    event.currentTarget.children[next].focus();
  }
  function changeSource(next) {
    focusDetail.current = false;
    setSource(next);
    setFilters({
      trends: next === "local" ? mostUsedMode(localRuns) : "all",
      runs: "all",
    });
  }

  return (
    <div className="stats-page">
      <div className="page-heading">
        <div>
          {embedded ? (
            <h2 id="history" tabIndex={-1}>
              Your progress{" "}
            </h2>
          ) : (
            <h1 tabIndex={-1}>Your progress</h1>
          )}
        </div>
        {(source === "local" || user) && (
          <label className="mode-filter">
            Test type
            <select
              value={mode}
              onChange={(event) => {
                focusDetail.current = false;
                setMode(event.target.value);
              }}
            >
              <option value="all">All tests</option>
              {modes.map((value) => (
                <option key={value} value={value}>
                  {formatMode(value)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {supabase && (
        <div className="history-toolbar">
          <div className="segmented" role="group" aria-label="History source">
            <button
              aria-pressed={source === "local"}
              onClick={() => changeSource("local")}
            >
              This device
            </button>
            <button
              aria-pressed={source === "cloud"}
              onClick={() => changeSource("cloud")}
            >
              {" "}
              Online{" "}
            </button>
          </div>
        </div>
      )}
      {source === "cloud" && !user ? (
        <section className="state-panel">
          <h2>Keep your tests on every device.</h2>
          <p>
            Log in to see tests saved online. Tests taken on this device are
            under This device.
          </p>
          <button className="button primary" onClick={onLogin}>
            Log in
          </button>
        </section>
      ) : (
        <>
          <div
            className="stats-tabs"
            role="tablist"
            aria-label="Your progress"
            onKeyDown={moveTab}
          >
            {TABS.map(([id, name]) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`stats-tab-${id}`}
                aria-selected={tab === id}
                aria-controls="stats-panel"
                tabIndex={tab === id ? 0 : -1}
                onClick={() => setTab(id)}
              >
                {name}
              </button>
            ))}
          </div>
          <div
            className="stats-panel"
            key={tab}
            id="stats-panel"
            role="tabpanel"
            aria-labelledby={`stats-tab-${tab}`}
          >
            {tab === "trends" ? (
              <section className="history-chart" aria-label="Progress">
                {history.overviewLoading ? (
                  <p role="status" className="empty-copy">
                    Loading your progress...
                  </p>
                ) : history.overviewError ? (
                  <div role="alert">
                    <p>{history.overviewError}</p>
                    <button className="button" onClick={history.retryOverview}>
                      Try again
                    </button>
                  </div>
                ) : (
                  <>
                    {recent.length > 0 ? (
                      <>
                        <ProgressSummary runs={recent} />
                        <TrendCards runs={recent} />
                      </>
                    ) : (
                      <div className="state-panel">
                        <h3>
                          No tests {mode === "all" ? "yet" : "of this type"}.
                        </h3>
                        <p>
                          Finish a test to see your speed and accuracy here.
                        </p>
                        <button className="button" onClick={onBack}>
                          Start a test
                        </button>
                      </div>
                    )}
                    {source === "local" && localRuns.length > 0 && (
                      <BestsStrip
                        pbs={pbs}
                        modes={modes}
                        mode={mode}
                        onMode={setMode}
                      />
                    )}
                    <div className="stats-grid">
                      {recent.length > 0 && (
                        <MissedKeyboard runs={recent} onPractice={onPractice} />
                      )}
                      {source === "local" && localRuns.length > 0 && (
                        <PracticeCalendar days={activity} />
                      )}
                      {source === "local" && (
                        <>
                          <SlowPairs
                            pairs={slowPairs}
                            onPractice={onSlowPairs}
                          />
                          <MissedWords
                            words={trippedWords}
                            title="Words that trip you up"
                            subtitle="The words you miss most often on this device."
                            onPractice={onMissedWords}
                          />
                        </>
                      )}
                    </div>
                  </>
                )}
              </section>
            ) : (
              <>
                {history.selected && (
                  <section
                    className="history-chart run-detail"
                    aria-labelledby="run-detail-heading"
                  >
                    <div className="section-heading">
                      <h2
                        id="run-detail-heading"
                        ref={detailHeading}
                        tabIndex={-1}
                      >
                        {history.selected.wpm} words per minute,{" "}
                        {history.selected.acc}% accuracy
                      </h2>
                      <p>
                        {formatMode(history.selected.mode)} on{" "}
                        {fmtDate(history.selected.created_at)}
                      </p>
                    </div>

                    <div
                      className="run-pagination"
                      role="group"
                      aria-label="Browse tests one by one"
                    >
                      <button
                        className="button"
                        disabled={
                          history.loading ||
                          (selectedIndex === 0 && history.page === 0)
                        }
                        onClick={() => adjacent(-1)}
                      >
                        Newer test
                      </button>
                      <button
                        className="button"
                        disabled={
                          history.loading ||
                          (selectedIndex === history.rows.length - 1 &&
                            !history.hasMore)
                        }
                        onClick={() => adjacent(1)}
                      >
                        Older test
                      </button>
                    </div>
                    {history.detailLoading ? (
                      <p className="empty-copy" role="status">
                        Loading this test...
                      </p>
                    ) : history.detailError ? (
                      <div role="alert">
                        <p>{history.detailError}</p>
                        <button
                          className="button"
                          onClick={history.retryDetails}
                        >
                          Try again
                        </button>
                      </div>
                    ) : (
                      history.details && (
                        <>
                          <PaceChart
                            samples={
                              Array.isArray(history.details.samples)
                                ? history.details.samples
                                : []
                            }
                          />
                          <MissedWords
                            words={history.details.missed_words}
                            onPractice={onMissedWords}
                          />
                          <MissedKeysChart
                            missed={history.details.missed_keys}
                          />
                        </>
                      )
                    )}
                  </section>
                )}
                <section className="run-browser" aria-label="Past tests">
                  <div className="section-heading">
                    <h2>All tests</h2>
                    {source === "local" && (
                      <p>Your latest 50 tests are kept.</p>
                    )}
                  </div>
                  {history.loading && (
                    <p role="status">Loading your tests...</p>
                  )}
                  {history.pageError && (
                    <div role="alert">
                      <p>{history.pageError}</p>
                      <button
                        className="button"
                        onClick={() => {
                          focusDetail.current = true;
                          history.retryPage();
                        }}
                      >
                        Try again
                      </button>
                    </div>
                  )}
                  {!history.loading &&
                    !history.pageError &&
                    !history.rows.length && (
                      <div className="state-panel">
                        <h3>
                          {mode === "all"
                            ? "No tests yet."
                            : "No tests of this type."}
                        </h3>
                        <p>
                          {mode === "all"
                            ? "Finish a typing test and it will show up here."
                            : "Pick another test type, or take one of these."}
                        </p>
                        <button className="button" onClick={onBack}>
                          Start a test
                        </button>
                      </div>
                    )}
                  {history.rows.length > 0 && (
                    <>
                      <div
                        className="table-scroll"
                        tabIndex={0}
                        role="region"
                        aria-label="All tests"
                      >
                        <table className="runs-table">
                          <thead>
                            <tr>
                              <th scope="col">Date</th>
                              {mode === "all" && <th scope="col">Test type</th>}
                              <th scope="col">Words per minute</th>
                              <th scope="col">Accuracy</th>
                            </tr>
                          </thead>
                          <tbody>
                            {history.rows.map((run) => (
                              <tr
                                key={run.id}
                                className={
                                  history.selected?.id === run.id
                                    ? "selected-row"
                                    : ""
                                }
                              >
                                <td>
                                  <button
                                    className="text-button run-link"
                                    aria-pressed={
                                      history.selected?.id === run.id
                                    }
                                    aria-label={`${fmtDate(run.created_at)}, view charts`}
                                    onClick={() => selectRun(run)}
                                  >
                                    {fmtDate(run.created_at)}
                                  </button>
                                </td>
                                {mode === "all" && (
                                  <td>{formatMode(run.mode)}</td>
                                )}
                                <td>{run.wpm}</td>
                                <td>{run.acc}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {(history.page > 0 || history.hasMore) && (
                        <div
                          className="run-pagination"
                          role="group"
                          aria-label="More tests"
                        >
                          <button
                            className="button"
                            disabled={history.loading || history.page === 0}
                            onClick={() => changePage(history.page - 1)}
                          >
                            Newer tests
                          </button>
                          <p role="status">
                            Tests {history.page * RUN_PAGE_SIZE + 1}–
                            {history.page * RUN_PAGE_SIZE + history.rows.length}
                          </p>
                          <button
                            className="button"
                            disabled={history.loading || !history.hasMore}
                            onClick={() => changePage(history.page + 1)}
                          >
                            Older tests
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </section>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
