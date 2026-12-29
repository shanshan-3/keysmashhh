import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import KeycapBurst from "./KeycapBurst.jsx";
import Keycaps from "./Keycaps.jsx";
import { playMotion } from "./motion.js";
import KeyboardMenu from "./KeyboardMenu.jsx";
import RaceTrack from "./RaceTrack.jsx";
import ShareCard from "./ShareCard.jsx";
import { formatMode } from "./history.js";
import {
  formatPlace,
  generateRoomCode,
  loadRoomName,
  MAX_ROOM_RACERS,
  parseRoomCode,
  ROOM_WORD_COUNTS,
  sanitizeName,
  saveRoomName,
} from "./liveRoom.js";
import { getRoomTransport } from "./roomTransport.js";
import useLiveRoom from "./useLiveRoom.js";

function extractRouteRoom(path) {
  const clean = String(path || "").replace(/\/+$/, "");
  if (clean === "/room") return { hasCode: false, raw: "", code: null };
  if (!clean.startsWith("/room/"))
    return { hasCode: false, raw: "", code: null };
  const raw = clean.slice(6);
  if (!raw || raw.includes("/")) return { hasCode: true, raw, code: null };
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return { hasCode: true, raw, code: null };
  }
  const code = parseRoomCode(decoded);
  return { hasCode: true, raw: decoded, code };
}

function inviteUrl(code) {
  return `${window.location.origin}/room/${code}`;
}

export default function RoomPage({
  path,
  keyboardView,
  onNavigate,
  onFixedTestChange,
  fixedTestKey,
  typingStage,
}) {
  const transport = useMemo(() => getRoomTransport(), []);
  const routeRoom = useMemo(() => extractRouteRoom(path), [path]);
  const [savedName, setSavedName] = useState(() => loadRoomName());
  const [nameDraft, setNameDraft] = useState(() => loadRoomName());
  const [editingName, setEditingName] = useState(false);
  const [nameError, setNameError] = useState("");
  const [joinDraft, setJoinDraft] = useState("");
  const [joinError, setJoinError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [localResult, setLocalResult] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);

  const activeCode =
    transport && routeRoom.code && savedName ? routeRoom.code : null;
  const {
    state: room,
    setWordCount,
    startRace,
    reportProgress,
    reportFinish,
    reconnect,
  } = useLiveRoom({
    code: activeCode,
    name: savedName,
    transport,
  });

  const reportProgressRef = useRef(reportProgress);
  reportProgressRef.current = reportProgress;
  const reportFinishRef = useRef(reportFinish);
  reportFinishRef.current = reportFinish;

  const raceId = room?.race?.raceId ?? null;
  const raceSeed = room?.race?.seed ?? null;
  const raceWords = room?.race?.words ?? null;
  const raceStartedAt = room?.race?.startedAt ?? null;
  const roomPhase = room?.phase ?? null;
  const selfFinished = room?.race?.selfFinished ?? false;

  useEffect(() => {
    setLocalResult(null);
    setShareOpen(false);
  }, [raceId, activeCode]);

  useEffect(() => {
    setCopyStatus("");
  }, [activeCode]);

  const handleProgress = useCallback((progress) => {
    reportProgressRef.current(progress);
  }, []);

  const handleFinish = useCallback((entry) => {
    setLocalResult(entry);
    reportFinishRef.current({
      wpm: entry.wpm,
      acc: entry.acc,
      seconds: entry.elapsed_s,
    });
  }, []);

  const inTypingStage =
    Boolean(room && room.race) &&
    (roomPhase === "countdown" || (roomPhase === "racing" && !selfFinished));

  useEffect(() => {
    if (!inTypingStage || !raceId || raceSeed === null || !raceWords) {
      onFixedTestChange(null);
      return;
    }
    onFixedTestChange({
      key: `room:${raceId}`,
      mode: `room-${raceWords}w`,
      seed: raceSeed,
      words: raceWords,
      wordSetVersion: 2,
      practice: true,
      locked: roomPhase === "countdown",
      startedAt: raceStartedAt,
      allowRestart: false,
      disableIdleStop: true,
      hideResults: true,
      onProgress: handleProgress,
      onFinish: handleFinish,
    });
  }, [
    inTypingStage,
    raceId,
    raceSeed,
    raceWords,
    roomPhase,
    raceStartedAt,
    onFixedTestChange,
    handleProgress,
    handleFinish,
  ]);

  useEffect(() => {
    return () => onFixedTestChange(null);
  }, [onFixedTestChange]);

  function commitName(raw = nameDraft) {
    const clean = sanitizeName(raw);
    if (!clean) {
      setNameError("Enter a name up to 16 characters.");
      return null;
    }
    saveRoomName(clean);
    setSavedName(clean);
    setNameDraft(clean);
    setEditingName(false);
    setNameError("");
    return clean;
  }

  function handleCreateRoom() {
    const clean = savedName && !editingName ? savedName : commitName();
    if (!clean) return;
    const nextCode = generateRoomCode();
    setJoinError("");
    onNavigate(`/room/${nextCode}`);
  }

  function handleJoinSubmit(event) {
    event.preventDefault();
    const clean = savedName && !editingName ? savedName : commitName();
    if (!clean) return;
    const parsed = parseRoomCode(joinDraft);
    if (!parsed) {
      setJoinError("Enter a 6-character room code or paste an invite link.");
      return;
    }
    setJoinError("");
    setJoinDraft("");
    onNavigate(`/room/${parsed}`);
  }

  function handleNameGateSubmit(event) {
    event.preventDefault();
    commitName();
  }

  async function handleCopyInvite(code) {
    const url = inviteUrl(code);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setCopyStatus("Invite link copied.");
        document
          .querySelectorAll(".room-page .keycap")
          .forEach((cap, index) =>
            playMotion(
              cap,
              [{}, { transform: "translateY(4px)", boxShadow: "none" }, {}],
              { duration: 220, delay: index * 45, easing: "ease-out" },
            ),
          );
        return;
      }
      setCopyStatus(`Share this link: ${url}`);
    } catch {
      setCopyStatus(`Copy this link: ${url}`);
    }
  }

  if (!transport) {
    return (
      <div className="room-page">
        <div className="page-heading">
          <h1 tabIndex={-1}>Race friends</h1>
          <button
            type="button"
            className="button"
            onClick={() => onNavigate("type")}
          >
            Start typing
          </button>
        </div>
        <section className="state-panel room-state-panel">
          <p>Friend races are not available right now.</p>
        </section>
      </div>
    );
  }

  // Invalid code in URL: /room/BADCODE
  if (routeRoom.hasCode && !routeRoom.code) {
    return (
      <div className="room-page">
        <div className="page-heading">
          <div>
            <h1 tabIndex={-1}>Race friends</h1>
          </div>
          <button
            type="button"
            className="button"
            onClick={() => onNavigate("/room")}
          >
            Back to Friends
          </button>
        </div>
        <section className="state-panel room-state-panel" role="alert">
          <h2>That room code is not valid.</h2>
          <p>
            Check the invite link for a typo, or create a new room and send your
            friends the link.
          </p>
          {(!savedName || editingName) && (
            <div className="room-field room-inline-name">
              <label htmlFor="badcode-name">Your name</label>
              <input
                id="badcode-name"
                type="text"
                maxLength={16}
                value={nameDraft}
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  if (nameError) setNameError("");
                }}
                placeholder="Sam"
                aria-invalid={!!nameError}
              />
              {nameError && <p role="alert">{nameError}</p>}
            </div>
          )}
          <div className="room-actions">
            <button
              type="button"
              className="button primary"
              onClick={handleCreateRoom}
            >
              Create a room
            </button>
          </div>
        </section>
      </div>
    );
  }

  // /room landing page (create or join)
  if (!routeRoom.hasCode) {
    return (
      <div className="room-page">
        <div className="page-heading">
          <div>
            <h1 tabIndex={-1}>Race friends</h1>
            <p className="muted room-subtitle">
              Type the same words together. Up to {MAX_ROOM_RACERS} people, no
              account needed.
            </p>
          </div>
        </div>

        <section className="room-card room-identity">
          {savedName && !editingName ? (
            <div className="room-name-saved">
              <p>
                Racing as <strong>{savedName}</strong>
              </p>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setNameDraft(savedName);
                  setEditingName(true);
                  setNameError("");
                }}
              >
                Change name
              </button>
            </div>
          ) : (
            <div className="room-field">
              <label htmlFor="room-player-name">Your name</label>
              <div className="room-input-row">
                <input
                  id="room-player-name"
                  type="text"
                  maxLength={16}
                  value={nameDraft}
                  onChange={(e) => {
                    setNameDraft(e.target.value);
                    if (nameError) setNameError("");
                  }}
                  placeholder="Sam"
                  aria-invalid={!!nameError}
                />
                {savedName && (
                  <button
                    type="button"
                    className="button"
                    onClick={() => commitName()}
                  >
                    Save name
                  </button>
                )}
              </div>
              <p className="muted room-hint">
                Shown to people in your room. Up to 16 characters.
              </p>
              {nameError && (
                <p className="room-error" role="alert">
                  {nameError}
                </p>
              )}
            </div>
          )}
        </section>

        <div className="room-landing-grid">
          <section className="room-card">
            <h2>Start a room</h2>
            <p className="muted">
              Create a private room code and share the link with up to{" "}
              {MAX_ROOM_RACERS - 1} friends.
            </p>
            <div className="room-actions">
              <button
                type="button"
                className="button primary"
                onClick={handleCreateRoom}
              >
                Create a room
              </button>
            </div>
          </section>

          <section className="room-card">
            <h2>Join a room</h2>
            <p className="muted">
              Enter a 6-character code or paste a full invite link.
            </p>
            <form className="room-join-form" onSubmit={handleJoinSubmit}>
              <label htmlFor="room-code-input" className="sr-only">
                Room code or invite link
              </label>
              <input
                id="room-code-input"
                type="text"
                value={joinDraft}
                onChange={(e) => {
                  setJoinDraft(e.target.value);
                  if (joinError) setJoinError("");
                }}
                placeholder="K7QD2M or invite link"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!joinError}
              />
              <button type="submit" className="button">
                Join room
              </button>
            </form>
            {joinError && (
              <p className="room-error" role="alert">
                {joinError}
              </p>
            )}
          </section>
        </div>
      </div>
    );
  }

  // Opened /room/CODE directly without a saved name yet
  if (!savedName) {
    return (
      <div className="room-page">
        <div className="page-heading">
          <h1 tabIndex={-1}>Join friend race</h1>
          <button
            type="button"
            className="button"
            onClick={() => onNavigate("/room")}
          >
            Back to Friends
          </button>
        </div>
        <section className="room-card room-name-gate">
          <div className="room-code-block">
            <span className="metric-label">Room code</span>
            <Keycaps
              text={routeRoom.code}
              tone="cream"
              label={`Room code ${routeRoom.code.split("").join(" ")}`}
            />
          </div>
          <form className="room-field" onSubmit={handleNameGateSubmit}>
            <label htmlFor="room-gate-name">Your name</label>
            <div className="room-input-row">
              <input
                id="room-gate-name"
                type="text"
                maxLength={16}
                value={nameDraft}
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  if (nameError) setNameError("");
                }}
                placeholder="Sam"
                aria-invalid={!!nameError}
              />
              <button type="submit" className="button primary">
                Join room
              </button>
            </div>
            <p className="muted room-hint">
              Asked once and remembered on this device. Up to 16 characters.
            </p>
            {nameError && (
              <p className="room-error" role="alert">
                {nameError}
              </p>
            )}
          </form>
        </section>
      </div>
    );
  }

  // Active typing stage (countdown or racing before local finish)
  if (inTypingStage) {
    const isCountdown = room.phase === "countdown";
    const synced = fixedTestKey === `room:${room.race.raceId}`;
    return (
      <div className="room-race-shell">
        <div
          className={`test-workspace${room.phase === "racing" ? " is-running" : ""}`}
        >
          <div className="test-console">
            <div className="room-race-bar">
              <div className="room-race-status">
                <h1 tabIndex={-1} className="sr-only">
                  Friend race
                </h1>
                {isCountdown ? (
                  <p
                    className="room-countdown"
                    role="status"
                    aria-live="assertive"
                  >
                    <span>Starting in</span>
                    <strong className="keycap" data-tone="green">
                      <span key={room.countdown}>{room.countdown}</span>
                    </strong>
                  </p>
                ) : (
                  <p className="room-race-label" role="status">
                    {formatMode(`room-${room.race.words}w`)}
                  </p>
                )}
                <span className="muted room-race-code">Room {room.code}</span>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() => onNavigate("/room")}
              >
                Leave room
              </button>
            </div>
            {synced && typingStage.liveStrip}
          </div>
          {synced ? (
            typingStage.renderStage({
              raceTrack: (
                <RaceTrack
                  racers={room.race.trackRacers}
                  compact={typingStage.keyboardOpen}
                />
              ),
            })
          ) : (
            <div className="test-stage">
              <p className="state-panel" role="status">
                Preparing race...
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Room connected states: connecting, full, disconnected, lobby, spectating, results
  const phase = room?.phase ?? "connecting";

  if (phase === "full") {
    return (
      <div className="room-page">
        <div className="page-heading">
          <h1 tabIndex={-1}>Race friends</h1>
        </div>
        <section className="state-panel room-state-panel" role="status">
          <h2>This room is full.</h2>
          <p>Up to {MAX_ROOM_RACERS} people can race in a room at once.</p>
          <div className="room-actions">
            <button
              type="button"
              className="button primary"
              onClick={handleCreateRoom}
            >
              Create a new room
            </button>
            <button
              type="button"
              className="button"
              onClick={() => onNavigate("/room")}
            >
              Back to Friends
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (phase === "disconnected") {
    return (
      <div className="room-page">
        <div className="page-heading">
          <h1 tabIndex={-1}>Race friends</h1>
        </div>
        <section className="state-panel room-state-panel" role="alert">
          <h2>Connection lost.</h2>
          <p>
            Check your internet. You will rejoin room {routeRoom.code} when it
            is back.
          </p>
          <div className="room-actions">
            <button
              type="button"
              className="button primary"
              onClick={reconnect}
            >
              Reconnect
            </button>
            <button
              type="button"
              className="button"
              onClick={() => onNavigate("/room")}
            >
              Leave room
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (phase === "connecting" || !room) {
    return (
      <div className="room-page">
        <div className="page-heading">
          <h1 tabIndex={-1}>Race friends</h1>
          <button
            type="button"
            className="button room-leave-btn"
            onClick={() => onNavigate("/room")}
          >
            Leave room
          </button>
        </div>
        <section className="room-card room-code-panel">
          <div className="room-code-block">
            <span className="metric-label">Room code</span>
            <Keycaps
              text={routeRoom.code}
              tone="cream"
              label={`Room code ${routeRoom.code.split("").join(" ")}`}
            />
          </div>
          <p className="muted" role="status">
            Joining room...
          </p>
        </section>
      </div>
    );
  }

  if (phase === "results" && room.race) {
    const canRaceAgain =
      room.isHost && room.race.ended && room.members.length >= 2;
    const selfRow = room.race.ranked.find((r) => r.id === room.selfId);
    const headingText = selfRow?.place
      ? `You finished ${formatPlace(selfRow.place)}`
      : room.race.ended
        ? "Race results"
        : "Waiting for racers";

    return (
      <div className="room-page">
        <div className="page-heading">
          <div>
            <h1 tabIndex={-1}>{headingText}</h1>
            {selfRow?.place === 1 && room.race.ended && (
              <KeycapBurst key={room.race.raceId} />
            )}
            <p className="muted room-subtitle">
              {formatMode(`room-${room.race.words}w`)}
            </p>
          </div>
          <button
            type="button"
            className="button room-leave-btn"
            onClick={() => onNavigate("/room")}
          >
            Leave room
          </button>
        </div>

        {!room.race.ended && <RaceTrack racers={room.race.trackRacers} />}

        <section
          className="room-card room-results-card"
          aria-label="Race standings"
        >
          <ol className="room-standings">
            {room.race.ranked.map((racer) => {
              const isYou = racer.id === room.selfId;
              const isRacerHost = racer.id === room.hostId;
              return (
                <li
                  key={racer.id}
                  className={isYou ? "room-standing is-you" : "room-standing"}
                >
                  <span className="room-place">
                    {racer.place ? formatPlace(racer.place) : "-"}
                  </span>
                  <span className="room-standing-name">
                    <span>{racer.name}</span>
                    {isYou && <span className="room-badge">You</span>}
                    {isRacerHost && <span className="room-badge">Host</span>}
                  </span>
                  <span className="room-standing-score">
                    {racer.finished ? (
                      <>
                        <strong>{racer.wpm} WPM</strong>
                        <span>{racer.acc}%</span>
                        <span>{Number(racer.seconds.toFixed(1))}s</span>
                      </>
                    ) : racer.left ? (
                      <span className="muted">Left</span>
                    ) : room.race.ended ? (
                      <span className="muted">Did not finish</span>
                    ) : (
                      <span className="muted">Still typing</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="room-card room-next-controls">
          {room.isHost ? (
            <>
              <div className="room-host-row">
                <fieldset>
                  <legend>Next race length</legend>
                  <div className="segmented">
                    {ROOM_WORD_COUNTS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        aria-pressed={room.wordCount === count}
                        onClick={() => setWordCount(count)}
                      >
                        {count} words
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="room-actions">
                  <button
                    type="button"
                    className="button primary"
                    disabled={!canRaceAgain}
                    onClick={() => startRace(room.wordCount)}
                  >
                    Race again
                  </button>
                  {localResult && (
                    <button
                      type="button"
                      className="button"
                      onClick={() => setShareOpen(true)}
                    >
                      Share result
                    </button>
                  )}
                </div>
              </div>
              {!room.race.ended ? (
                <p className="muted" role="status">
                  Waiting for remaining racers to finish.
                </p>
              ) : room.members.length < 2 ? (
                <p className="muted" role="status">
                  At least 2 people are needed to race again.
                </p>
              ) : null}
            </>
          ) : (
            <div className="room-guest-results">
              <p className="muted" role="status">
                {!room.race.ended
                  ? "Waiting for remaining racers to finish."
                  : `Waiting for ${room.hostName || "the host"} to start the next race.`}
              </p>
              {localResult && (
                <button
                  type="button"
                  className="button"
                  onClick={() => setShareOpen(true)}
                >
                  Share result
                </button>
              )}
            </div>
          )}
        </section>

        <section className="room-card room-invite-strip">
          <div className="room-code-inline">
            <span className="metric-label">Room</span>
            <Keycaps
              text={room.code}
              tone="cream"
              label={`Room code ${room.code.split("").join(" ")}`}
            />
          </div>
          <div className="room-invite-actions">
            <button
              type="button"
              className="button"
              onClick={() => handleCopyInvite(room.code)}
            >
              Copy invite link
            </button>
            {copyStatus && (
              <p className="muted room-copy-status" role="status">
                {copyStatus}
              </p>
            )}
          </div>
        </section>

        {localResult && (
          <ShareCard
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            result={localResult}
            shareTitle={formatMode(localResult.mode)}
          />
        )}
      </div>
    );
  }

  // Lobby or Spectating (late joiner)
  const isSpectating = phase === "spectating";

  return (
    <div className="room-page">
      <div className="page-heading">
        <div>
          <h1 tabIndex={-1}>Friend race</h1>
          <p className="muted room-subtitle">
            Share the room code so friends can join.
          </p>
        </div>
        <button
          type="button"
          className="button room-leave-btn"
          onClick={() => onNavigate("/room")}
        >
          Leave room
        </button>
      </div>

      <section className="room-card room-code-panel">
        <div className="room-code-block">
          <span className="metric-label">Room code</span>
          <Keycaps
            text={room.code}
            tone="cream"
            label={`Room code ${room.code.split("").join(" ")}`}
          />
        </div>
        <div className="room-invite-actions">
          <button
            type="button"
            className="button"
            onClick={() => handleCopyInvite(room.code)}
          >
            Copy invite link
          </button>
          <KeyboardMenu view={keyboardView} running={false} onDone={() => {}} />
        </div>
        {copyStatus && (
          <p className="muted room-copy-status" role="status">
            {copyStatus}
          </p>
        )}
      </section>

      {isSpectating && (
        <section className="state-panel room-state-panel" role="status">
          <h2>Race in progress. You are in the next one.</h2>
          <p>
            Stay on this page and you will join automatically when the next race
            starts.
          </p>
        </section>
      )}

      <div className="room-lobby-grid">
        <section className="room-card" aria-labelledby="room-people-heading">
          <div className="section-heading">
            <h2 id="room-people-heading">People</h2>
            <span>
              {room.members.length} of {MAX_ROOM_RACERS}
            </span>
          </div>
          <ul className="room-members">
            {room.members.map((member) => {
              const isYou = member.id === room.selfId;
              const isMemberHost = member.id === room.hostId;
              return (
                <li
                  key={member.id}
                  className={isYou ? "room-member is-you" : "room-member"}
                >
                  <span className="room-member-name">{member.name}</span>
                  <span className="room-member-badges">
                    {isYou && <span className="room-badge">You</span>}
                    {isMemberHost && <span className="room-badge">Host</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {!isSpectating && (
          <section className="room-card room-controls-card">
            <h2>Race setup</h2>
            {room.isHost ? (
              <>
                <fieldset>
                  <legend>Word count</legend>
                  <div className="segmented">
                    {ROOM_WORD_COUNTS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        aria-pressed={room.wordCount === count}
                        onClick={() => setWordCount(count)}
                      >
                        {count} words
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="room-actions">
                  <button
                    type="button"
                    className="button primary"
                    disabled={room.members.length < 2}
                    onClick={() => startRace(room.wordCount)}
                  >
                    Start race
                  </button>
                </div>
                {room.members.length < 2 && (
                  <p className="muted" role="status">
                    Share the invite link. At least 2 people are needed to
                    start.
                  </p>
                )}
              </>
            ) : (
              <p className="room-wait-note" role="status">
                Waiting for {room.hostName || "the host"} to start.
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
