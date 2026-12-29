import { streamWords, WORD_SET_VERSION } from "./engine.js";

export const ROOM_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const ROOM_CODE_LENGTH = 6;
export const MAX_ROOM_RACERS = 6;
export const ROOM_WORD_COUNTS = [25, 50, 100];
export const COUNTDOWN_SECONDS = 3;
export const LEAVE_GRACE_MS = 5000;
export const FINISH_TIMEOUT_MS = 60000;
export const PROGRESS_THROTTLE_MS = 250;
export const MAX_VALID_WPM = 1000;
export const MAX_RACE_SECONDS = 3600;
export const ROOM_NAME_KEY = "keysmash-room-name-v1";

const CODE_PATTERN = new RegExp(
  `^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`,
);
const BIDI_OR_ZERO_WIDTH = new Set([
  0x061c, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x202a, 0x202b, 0x202c,
  0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069, 0xfeff,
]);

function isControlCode(code) {
  return code <= 0x1f || (code >= 0x7f && code <= 0x9f);
}

function hasControlChar(value) {
  for (let i = 0; i < value.length; i++) {
    if (isControlCode(value.charCodeAt(i))) return true;
  }
  return false;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function compareIds(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function isValidRoomCode(code) {
  return typeof code === "string" && CODE_PATTERN.test(code);
}

// Accepts raw codes (case-insensitive) and pasted full invite links.
export function parseRoomCode(input) {
  if (typeof input !== "string") return null;
  let candidate = input.trim();
  if (!candidate) return null;
  const linkMatch = /\/room\/([^/?#\s]+)/i.exec(candidate);
  if (linkMatch) {
    try {
      candidate = decodeURIComponent(linkMatch[1]);
    } catch {
      return null;
    }
  }
  const normalized = candidate.trim().toUpperCase();
  return isValidRoomCode(normalized) ? normalized : null;
}

export function generateRoomCode(getRandomValues) {
  const fill =
    getRandomValues ||
    ((buf) => {
      if (!globalThis.crypto?.getRandomValues) {
        throw new Error("Secure random generator unavailable");
      }
      return globalThis.crypto.getRandomValues(buf);
    });
  const alphabetSize = ROOM_CODE_ALPHABET.length;
  const limit = Math.floor(256 / alphabetSize) * alphabetSize;
  const chars = [];
  const bytes = new Uint8Array(16);
  while (chars.length < ROOM_CODE_LENGTH) {
    fill(bytes);
    for (let i = 0; i < bytes.length && chars.length < ROOM_CODE_LENGTH; i++) {
      if (bytes[i] < limit) {
        chars.push(ROOM_CODE_ALPHABET[bytes[i] % alphabetSize]);
      }
    }
  }
  return chars.join("");
}

export function sanitizeName(raw) {
  if (typeof raw !== "string") return "";
  let filtered = "";
  for (const ch of raw) {
    const code = ch.codePointAt(0);
    if (isControlCode(code) || BIDI_OR_ZERO_WIDTH.has(code)) continue;
    filtered += ch;
  }
  const cleaned = filtered.replace(/\s+/g, " ").trim();
  return [...cleaned].slice(0, 16).join("").trim();
}

export function loadRoomName(storage) {
  const store = storage === undefined ? globalThis.localStorage : storage;
  try {
    return sanitizeName(store?.getItem?.(ROOM_NAME_KEY) || "");
  } catch {
    return "";
  }
}

export function saveRoomName(raw, storage) {
  const clean = sanitizeName(raw);
  const store = storage === undefined ? globalThis.localStorage : storage;
  try {
    if (clean) store?.setItem?.(ROOM_NAME_KEY, clean);
  } catch {
    // Keep the name for this visit even if storage is unavailable.
  }
  return clean;
}

export function formatPlace(place) {
  if (!Number.isInteger(place) || place < 1) return "";
  const mod100 = place % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${place}th`;
  const suffix =
    place % 10 === 1
      ? "st"
      : place % 10 === 2
        ? "nd"
        : place % 10 === 3
          ? "rd"
          : "th";
  return `${place}${suffix}`;
}

export function selectHost(members) {
  if (!Array.isArray(members) || !members.length) return null;
  const sorted = [...members].sort(
    (a, b) => a.joinedAt - b.joinedAt || compareIds(a.id, b.id),
  );
  return sorted[0] || null;
}

// Every client sorts finished racers by elapsed seconds, then accuracy, then id,
// so placements agree without relying on message arrival order.
export function rankRacers(racers) {
  const finished = [];
  const typing = [];
  const left = [];
  for (const racer of Array.isArray(racers) ? racers : []) {
    if (!racer) continue;
    if (racer.finished) finished.push(racer);
    else if (racer.left) left.push(racer);
    else typing.push(racer);
  }
  finished.sort(
    (a, b) => a.seconds - b.seconds || b.acc - a.acc || compareIds(a.id, b.id),
  );
  typing.sort((a, b) => b.position - a.position || compareIds(a.id, b.id));
  left.sort((a, b) => compareIds(a.id, b.id));
  return [
    ...finished.map((racer, index) => ({ ...racer, place: index + 1 })),
    ...typing.map((racer) => ({ ...racer, place: null })),
    ...left.map((racer) => ({ ...racer, place: null })),
  ];
}

function isValidId(value) {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 64 &&
    !hasControlChar(value)
  );
}

export function validateStartPayload(
  payload,
  { selfId, hostId, knownMemberIds, seenRaceIds } = {},
) {
  if (!isPlainObject(payload)) return null;
  const { raceId, seed, words, id } = payload;
  if (!isValidId(raceId)) return null;
  if (seenRaceIds?.has(raceId)) return null;
  if (!isValidId(id) || id === selfId) return null;
  if (knownMemberIds && !knownMemberIds.has(id)) return null;
  if (hostId && id !== hostId) return null;
  if (
    typeof seed !== "number" ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff
  ) {
    return null;
  }
  if (typeof words !== "number" || !ROOM_WORD_COUNTS.includes(words)) {
    return null;
  }
  return { raceId, seed, words, id };
}

export function validateProgressPayload(
  payload,
  { selfId, raceId, knownRacerIds, maxPosition } = {},
) {
  if (!isPlainObject(payload)) return null;
  const { id, position, wpm } = payload;
  if (!isValidId(payload.raceId) || payload.raceId !== raceId) return null;
  if (!isValidId(id) || id === selfId) return null;
  if (!knownRacerIds?.has(id)) return null;
  if (
    typeof position !== "number" ||
    !Number.isInteger(position) ||
    position < 0 ||
    position > maxPosition
  ) {
    return null;
  }
  if (
    typeof wpm !== "number" ||
    !Number.isFinite(wpm) ||
    wpm < 0 ||
    wpm > MAX_VALID_WPM
  ) {
    return null;
  }
  return {
    raceId: payload.raceId,
    id,
    position,
    wpm: Math.round(wpm),
  };
}

export function validateFinishPayload(
  payload,
  { selfId, raceId, knownRacerIds } = {},
) {
  if (!isPlainObject(payload)) return null;
  const { id, wpm, acc, seconds } = payload;
  if (!isValidId(payload.raceId) || payload.raceId !== raceId) return null;
  if (!isValidId(id) || id === selfId) return null;
  if (!knownRacerIds?.has(id)) return null;
  if (
    typeof wpm !== "number" ||
    !Number.isFinite(wpm) ||
    wpm < 0 ||
    wpm > MAX_VALID_WPM
  ) {
    return null;
  }
  if (
    typeof acc !== "number" ||
    !Number.isFinite(acc) ||
    acc < 0 ||
    acc > 100
  ) {
    return null;
  }
  if (
    typeof seconds !== "number" ||
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    seconds > MAX_RACE_SECONDS
  ) {
    return null;
  }
  return {
    raceId: payload.raceId,
    id,
    wpm: Math.round(wpm),
    acc: Math.round(acc * 10) / 10,
    seconds,
  };
}

function defaultSeed() {
  if (globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0];
  }
  return Math.floor(Math.random() * 0xffffffff);
}

function defaultId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `r-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

function sanitizePresenceList(rawEntries) {
  const byId = new Map();
  for (const entry of Array.isArray(rawEntries) ? rawEntries : []) {
    if (!isPlainObject(entry)) continue;
    if (!isValidId(entry.id)) continue;
    if (
      typeof entry.joinedAt !== "number" ||
      !Number.isFinite(entry.joinedAt) ||
      entry.joinedAt < 0
    ) {
      continue;
    }
    const name = sanitizeName(entry.name) || "Player";
    const raceId = isValidId(entry.raceId) ? entry.raceId : null;
    const existing = byId.get(entry.id);
    if (!existing || entry.joinedAt < existing.joinedAt) {
      byId.set(entry.id, {
        id: entry.id,
        name,
        joinedAt: entry.joinedAt,
        raceId,
      });
    }
  }
  return [...byId.values()].sort(
    (a, b) => a.joinedAt - b.joinedAt || compareIds(a.id, b.id),
  );
}

function buildTrackRacers(race, selfId) {
  const ranked = rankRacers(race.racers);
  const placeById = new Map(ranked.map((r) => [r.id, r.place]));
  return race.racers.map((racer) => {
    const place = placeById.get(racer.id);
    const progress = racer.finished
      ? 1
      : race.targetLength > 0
        ? Math.max(0, Math.min(1, racer.position / race.targetLength))
        : 0;
    const note = racer.finished
      ? `Finished, ${formatPlace(place)}`
      : racer.left
        ? "Left"
        : race.ended
          ? "Did not finish"
          : `${Math.round(racer.wpm)} WPM`;
    return {
      id: racer.id,
      name: racer.name,
      progress,
      you: racer.id === selfId,
      note,
    };
  });
}

export function createRoomController({
  code,
  name,
  transport,
  selfId = defaultId(),
  now = () => Date.now(),
  setTimer = (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimer = (id) => globalThis.clearTimeout(id),
  createRaceId = defaultId,
  randomSeed = defaultSeed,
  leaveGraceMs = LEAVE_GRACE_MS,
  finishTimeoutMs = FINISH_TIMEOUT_MS,
  countdownSeconds = COUNTDOWN_SECONDS,
  progressThrottleMs = PROGRESS_THROTTLE_MS,
  onChange = () => {},
}) {
  const selfName = sanitizeName(name) || "Player";
  const channelName = `room:${code}`;

  let destroyed = false;
  let connection = null;
  let pendingTrack = null;
  let phase = "connecting";
  let error = "";
  let wordCount = 50;
  let countdown = null;
  let selfJoinedAt = now();
  let trackedOnce = false;
  let hasJoinedRoom = false;
  let seenRaceIds = new Set();

  // Map<id, { id, name, joinedAt, raceId }>
  const membersMap = new Map();
  // Map<id, timerId>
  const leaveTimers = new Map();

  let race = null;
  let countdownTimer = null;
  let finishTimeoutTimer = null;
  let progressTimer = null;
  let lastProgressSentAt = 0;
  let lastSentProgress = null;
  let pendingProgress = null;

  function clearLeaveTimers() {
    for (const timer of leaveTimers.values()) clearTimer(timer);
    leaveTimers.clear();
  }

  function clearRaceTimers() {
    if (countdownTimer !== null) {
      clearTimer(countdownTimer);
      countdownTimer = null;
    }
    if (finishTimeoutTimer !== null) {
      clearTimer(finishTimeoutTimer);
      finishTimeoutTimer = null;
    }
    if (progressTimer !== null) {
      clearTimer(progressTimer);
      progressTimer = null;
    }
    pendingProgress = null;
  }

  function sortedMembers() {
    return [...membersMap.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt || compareIds(a.id, b.id))
      .slice(0, MAX_ROOM_RACERS);
  }

  function activePresenceRaceId() {
    return race && !race.ended ? race.raceId : null;
  }

  function selfPresence() {
    return {
      id: selfId,
      name: selfName,
      joinedAt: selfJoinedAt,
      raceId: activePresenceRaceId(),
    };
  }

  function trackSelf() {
    if (destroyed) return;
    const presence = selfPresence();
    membersMap.set(selfId, presence);
    trackedOnce = true;
    if (!connection) {
      pendingTrack = presence;
      return;
    }
    try {
      connection.track(presence);
    } catch {
      // Transport status callbacks handle connection failures.
    }
  }

  function getState() {
    const members = sortedMembers();
    const host = members[0] || null;
    const raceSnapshot = race
      ? {
          raceId: race.raceId,
          seed: race.seed,
          words: race.words,
          targetLength: race.targetLength,
          startedAt: race.startedAt,
          ended: race.ended,
          selfFinished: race.selfFinished,
          racers: race.racers.map((r) => ({ ...r })),
          ranked: rankRacers(race.racers),
          trackRacers: buildTrackRacers(race, selfId),
        }
      : null;
    return {
      code,
      selfId,
      name: selfName,
      phase,
      error,
      wordCount,
      countdown,
      members,
      hostId: host?.id ?? null,
      hostName: host?.name ?? "",
      isHost: Boolean(host && host.id === selfId),
      race: raceSnapshot,
    };
  }

  function emit() {
    if (destroyed) return;
    onChange(getState());
  }

  function disconnectTransport() {
    const current = connection;
    connection = null;
    if (current) {
      try {
        current.disconnect();
      } catch {
        // Ignore teardown errors.
      }
    }
  }

  function enterFull() {
    clearRaceTimers();
    clearLeaveTimers();
    membersMap.clear();
    race = null;
    countdown = null;
    phase = "full";
    error = "This room is full.";
    disconnectTransport();
    emit();
  }

  function endRace() {
    if (!race || race.ended) return;
    race.ended = true;
    countdown = null;
    clearRaceTimers();
    phase = "results";
    trackSelf();
    emit();
  }

  function ensureFinishTimeout() {
    if (finishTimeoutTimer !== null || !race || race.ended) return;
    finishTimeoutTimer = setTimer(() => {
      finishTimeoutTimer = null;
      if (!destroyed && race && !race.ended) endRace();
    }, finishTimeoutMs);
  }

  function checkRaceEnd() {
    if (!race || race.ended) return;
    const remaining = race.racers.filter((r) => !r.left);
    if (remaining.length > 0 && remaining.every((r) => r.finished)) {
      endRace();
    }
  }

  function beginCountdown({ raceId, seed, words }) {
    clearRaceTimers();
    seenRaceIds.add(raceId);
    const wordList = streamWords(seed, words, WORD_SET_VERSION);
    const targetLength = wordList.join(" ").length;
    const participants = sortedMembers().slice(0, MAX_ROOM_RACERS);
    race = {
      raceId,
      seed,
      words,
      targetLength,
      startedAt: null,
      ended: false,
      selfFinished: false,
      racers: participants.map((member) => ({
        id: member.id,
        name: member.name,
        position: 0,
        wpm: 0,
        finished: false,
        acc: null,
        seconds: null,
        left: false,
      })),
    };
    wordCount = words;
    phase = "countdown";
    countdown = countdownSeconds;
    lastProgressSentAt = 0;
    lastSentProgress = null;
    pendingProgress = null;
    trackSelf();
    emit();

    const tick = () => {
      countdownTimer = null;
      if (destroyed || !race || race.raceId !== raceId || race.ended) return;
      if (countdown > 1) {
        countdown -= 1;
        emit();
        countdownTimer = setTimer(tick, 1000);
      } else {
        countdown = 0;
        race.startedAt = now();
        phase = "racing";
        emit();
      }
    };

    if (countdownSeconds <= 0) {
      countdown = 0;
      race.startedAt = now();
      phase = "racing";
      emit();
    } else {
      countdownTimer = setTimer(tick, 1000);
    }
  }

  function updateLateJoinState(liveAdmitted) {
    if (phase !== "connecting" && phase !== "lobby" && phase !== "spectating") {
      return;
    }
    const activeOther = liveAdmitted.find(
      (entry) =>
        entry.id !== selfId && entry.raceId && entry.raceId !== race?.raceId,
    );
    phase = activeOther ? "spectating" : "lobby";
  }

  function handlePresence(rawEntries) {
    if (destroyed || phase === "full" || phase === "disconnected") return;
    const liveSorted = sanitizePresenceList(rawEntries);
    const others = liveSorted.filter((entry) => entry.id !== selfId);

    if (!hasJoinedRoom && !trackedOnce) {
      if (others.length >= MAX_ROOM_RACERS) {
        enterFull();
        return;
      }
      const maxOtherJoined = others.reduce(
        (max, entry) => Math.max(max, entry.joinedAt),
        0,
      );
      selfJoinedAt = Math.max(now(), maxOtherJoined + 1);
      trackSelf();
    }

    const admittedLive = liveSorted.slice(0, MAX_ROOM_RACERS);
    const selfInLive = liveSorted.some((entry) => entry.id === selfId);
    const selfAdmitted = admittedLive.some((entry) => entry.id === selfId);

    if (selfInLive && !selfAdmitted) {
      enterFull();
      return;
    }
    if (!selfInLive && others.length >= MAX_ROOM_RACERS) {
      enterFull();
      return;
    }
    if (selfAdmitted) hasJoinedRoom = true;

    const admittedIds = new Set(admittedLive.map((entry) => entry.id));

    for (const entry of admittedLive) {
      if (leaveTimers.has(entry.id)) {
        clearTimer(leaveTimers.get(entry.id));
        leaveTimers.delete(entry.id);
      }
      if (entry.id === selfId) {
        membersMap.set(selfId, selfPresence());
      } else {
        membersMap.set(entry.id, entry);
      }
      if (
        race &&
        !race.ended &&
        phase === "countdown" &&
        entry.raceId === race.raceId &&
        race.racers.length < MAX_ROOM_RACERS &&
        !race.racers.some((r) => r.id === entry.id)
      ) {
        race.racers.push({
          id: entry.id,
          name: entry.name,
          position: 0,
          wpm: 0,
          finished: false,
          acc: null,
          seconds: null,
          left: false,
        });
      }
    }

    // Ensure self stays in the room member map while connected.
    if (trackedOnce && !membersMap.has(selfId)) {
      membersMap.set(selfId, selfPresence());
    }

    for (const id of membersMap.keys()) {
      if (id === selfId || admittedIds.has(id) || leaveTimers.has(id)) continue;
      const timer = setTimer(() => {
        leaveTimers.delete(id);
        if (destroyed) return;
        membersMap.delete(id);
        if (race && !race.ended) {
          const racer = race.racers.find((r) => r.id === id);
          if (racer && !racer.finished) {
            racer.left = true;
          }
          checkRaceEnd();
        }
        updateLateJoinState(sortedMembers());
        emit();
      }, leaveGraceMs);
      leaveTimers.set(id, timer);
    }

    updateLateJoinState(admittedLive);
    emit();
  }

  function handleBroadcast(event, payload) {
    if (destroyed || phase === "full" || phase === "disconnected") return;

    if (event === "start") {
      if (
        phase !== "lobby" &&
        phase !== "spectating" &&
        !(phase === "results" && race?.ended)
      ) {
        return;
      }
      const members = sortedMembers();
      const host = members[0] || null;
      const valid = validateStartPayload(payload, {
        selfId,
        hostId: host?.id ?? null,
        knownMemberIds: new Set(members.map((m) => m.id)),
        seenRaceIds,
      });
      if (!valid) return;
      beginCountdown(valid);
      return;
    }

    if (!race || race.ended) return;
    const knownRacerIds = new Set(race.racers.map((r) => r.id));

    if (event === "progress") {
      const valid = validateProgressPayload(payload, {
        selfId,
        raceId: race.raceId,
        knownRacerIds,
        maxPosition: race.targetLength,
      });
      if (!valid) return;
      const racer = race.racers.find((r) => r.id === valid.id);
      if (!racer || racer.finished) return;
      racer.position = valid.position;
      racer.wpm = valid.wpm;
      emit();
      return;
    }

    if (event === "finish") {
      const valid = validateFinishPayload(payload, {
        selfId,
        raceId: race.raceId,
        knownRacerIds,
      });
      if (!valid) return;
      const racer = race.racers.find((r) => r.id === valid.id);
      if (!racer || racer.finished) return;
      racer.finished = true;
      racer.left = false;
      racer.position = race.targetLength;
      racer.wpm = valid.wpm;
      racer.acc = valid.acc;
      racer.seconds = valid.seconds;
      ensureFinishTimeout();
      checkRaceEnd();
      emit();
    }
  }

  function handleStatus(status) {
    if (destroyed || phase === "full") return;
    if (status === "connected") {
      // The connection can recover by itself after a drop, so join again as new.
      if (phase === "disconnected") {
        membersMap.clear();
        trackedOnce = false;
        hasJoinedRoom = false;
        phase = "connecting";
      }
      error = "";
      if (!trackedOnce) {
        selfJoinedAt = now();
        trackSelf();
        if (phase === "connecting") phase = "lobby";
      }
      emit();
      return;
    }
    if (status === "disconnected" || status === "error") {
      clearRaceTimers();
      clearLeaveTimers();
      race = null;
      countdown = null;
      phase = "disconnected";
      error = "Connection lost.";
      emit();
    }
  }

  function flushProgress() {
    if (destroyed || !connection || !race || race.ended || race.selfFinished) {
      pendingProgress = null;
      return;
    }
    const next = pendingProgress;
    pendingProgress = null;
    if (!next) return;
    if (
      lastSentProgress &&
      lastSentProgress.position === next.position &&
      lastSentProgress.wpm === next.wpm
    ) {
      return;
    }
    lastProgressSentAt = now();
    lastSentProgress = next;
    connection.send("progress", {
      raceId: race.raceId,
      id: selfId,
      position: next.position,
      wpm: next.wpm,
    });
  }

  function connect() {
    if (destroyed) return;
    disconnectTransport();
    clearRaceTimers();
    clearLeaveTimers();
    membersMap.clear();
    race = null;
    countdown = null;
    trackedOnce = false;
    hasJoinedRoom = false;
    phase = "connecting";
    error = "";
    emit();

    pendingTrack = null;
    try {
      connection = transport.connect({
        channelName,
        selfId,
        onPresence: handlePresence,
        onBroadcast: handleBroadcast,
        onStatus: handleStatus,
      });
      if (destroyed || phase === "full" || phase === "disconnected") {
        pendingTrack = null;
        disconnectTransport();
        return;
      }
      if (pendingTrack) {
        const toTrack = pendingTrack;
        pendingTrack = null;
        connection.track(toTrack);
      }
    } catch {
      pendingTrack = null;
      phase = "disconnected";
      error = "Connection lost.";
      emit();
    }
  }

  function setWordCount(count) {
    if (!ROOM_WORD_COUNTS.includes(count)) return;
    wordCount = count;
    emit();
  }

  function startRace(words = wordCount) {
    if (destroyed || !connection) return false;
    if (!ROOM_WORD_COUNTS.includes(words)) return false;
    const members = sortedMembers();
    const host = members[0] || null;
    if (!host || host.id !== selfId || members.length < 2) return false;
    if (phase !== "lobby" && !(phase === "results" && race?.ended))
      return false;

    const payload = {
      raceId: createRaceId(),
      seed: randomSeed() >>> 0,
      words,
      id: selfId,
    };
    connection.send("start", payload);
    beginCountdown(payload);
    return true;
  }

  function reportProgress({ position, wpm }) {
    if (
      destroyed ||
      !race ||
      race.ended ||
      race.selfFinished ||
      phase !== "racing"
    ) {
      return;
    }
    const clampedPos = Math.max(
      0,
      Math.min(race.targetLength, Math.floor(Number(position) || 0)),
    );
    const clampedWpm = Math.max(
      0,
      Math.min(MAX_VALID_WPM, Math.round(Number(wpm) || 0)),
    );
    const selfRacer = race.racers.find((r) => r.id === selfId);
    if (
      selfRacer &&
      (selfRacer.position !== clampedPos || selfRacer.wpm !== clampedWpm)
    ) {
      selfRacer.position = clampedPos;
      selfRacer.wpm = clampedWpm;
      emit();
    }

    if (
      lastSentProgress &&
      lastSentProgress.position === clampedPos &&
      lastSentProgress.wpm === clampedWpm
    ) {
      pendingProgress = null;
      return;
    }

    pendingProgress = { position: clampedPos, wpm: clampedWpm };
    const elapsed = now() - lastProgressSentAt;
    if (elapsed >= progressThrottleMs) {
      if (progressTimer !== null) {
        clearTimer(progressTimer);
        progressTimer = null;
      }
      flushProgress();
    } else if (progressTimer === null) {
      progressTimer = setTimer(() => {
        progressTimer = null;
        flushProgress();
      }, progressThrottleMs - elapsed);
    }
  }

  function reportFinish({ wpm, acc, seconds }) {
    if (destroyed || !race || race.ended || race.selfFinished) return false;
    const safeSeconds = Math.max(
      0.001,
      Math.min(MAX_RACE_SECONDS, Number(seconds) || 0.001),
    );
    const safeWpm = Math.max(
      0,
      Math.min(MAX_VALID_WPM, Math.round(Number(wpm) || 0)),
    );
    const safeAcc = Math.max(
      0,
      Math.min(100, Math.round((Number(acc) || 0) * 10) / 10),
    );

    if (progressTimer !== null) {
      clearTimer(progressTimer);
      progressTimer = null;
    }
    pendingProgress = null;

    const selfRacer = race.racers.find((r) => r.id === selfId);
    if (selfRacer) {
      selfRacer.finished = true;
      selfRacer.left = false;
      selfRacer.position = race.targetLength;
      selfRacer.wpm = safeWpm;
      selfRacer.acc = safeAcc;
      selfRacer.seconds = safeSeconds;
    }
    race.selfFinished = true;
    phase = "results";

    connection?.send("finish", {
      raceId: race.raceId,
      id: selfId,
      wpm: safeWpm,
      acc: safeAcc,
      seconds: safeSeconds,
    });

    ensureFinishTimeout();
    checkRaceEnd();
    emit();
    return true;
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clearRaceTimers();
    clearLeaveTimers();
    disconnectTransport();
  }

  return {
    connect,
    reconnect: connect,
    setWordCount,
    startRace,
    reportProgress,
    reportFinish,
    getState,
    destroy,
  };
}
