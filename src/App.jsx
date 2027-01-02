import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  buildRunPayload,
  cloudRunPayload,
  consistencyFromSamples,
  correctCount,
  currentWordStart,
  decorateWords,
  sampleProgress,
  scoreRun,
  streamWords,
  testMode,
  WORD_SET_VERSION,
} from "./engine.js";
import { ghostPosition, prepareGhost } from "./ghosts.js";
import { pageForPath, raceRequest } from "./raceRoutes.js";
import {
  bestKey,
  formatMode,
  isPracticeMode,
  loadHistory,
  loadPbs,
  oldBest,
  saveRun,
} from "./history.js";
import {
  DAILY_MODE,
  DAILY_STORAGE_KEY,
  DAILY_WORD_COUNT,
  DAILY_WORD_SET_VERSION,
  dailySeed,
  dailyTitle,
  loadDailyScores,
  msUntilNextDaily,
  saveDailyScore,
  utcDateKey,
} from "./daily.js";
import {
  addPairTime,
  missedPracticeWords,
  normalizeMissedWord,
  slowestPairs,
  weakestKeys,
  weakKeyWords,
} from "./weakKeys.js";
import { quoteAt } from "./quotes.js";
import { codesForChar } from "./keyCodes.js";
import { digitRoom } from "./digitRoom.js";
import Stats from "./Stats.jsx";
import PublicProfile from "./PublicProfile.jsx";
import OwnerProfile from "./OwnerProfile.jsx";
import Masthead from "./Masthead.jsx";
import KeyboardMenu from "./KeyboardMenu.jsx";
import DailyPanel from "./DailyPanel.jsx";
import RaceTrack from "./RaceTrack.jsx";
import { ghostRacers } from "./raceProgress.js";
import TypingKeyboard from "./TypingKeyboard.jsx";
import TypingText from "./TypingText.jsx";
import TestSettings, {
  CustomTextEditor,
  formatPhoneSettingsSummary,
} from "./TestSettings.jsx";
import OptionsDialog from "./OptionsDialog.jsx";
import Combo from "./Combo.jsx";
import { playMotion } from "./motion.js";
import useKeyboardView from "./useKeyboardView.js";
import usePhoneLayout, { PHONE_MEDIA_QUERY } from "./usePhoneLayout.js";
import useVirtualKeyboard from "./useVirtualKeyboard.js";
import AuthDialog from "./AuthDialog.jsx";
import RunResults from "./RunResults.jsx";
import useAuth from "./useAuth.js";

const RoomPage = lazy(() => import("./RoomPage.jsx"));
import {
  loadOwnerGhost,
  loadOwnerProfile,
  loadPublicGhost,
} from "./profiles.js";
import { loginStorageAvailable, supabase } from "./supabase.js";
import {
  customTarget,
  loadCustomSetup,
  prepareCustomText,
  saveCustomSetup,
} from "./customPractice.js";

import {
  MISSED_WORD_COUNT,
  MISSED_WORDS_LIMIT,
  loadTextOptions,
  saveTextOptions,
} from "./practiceSettings.js";

// Word tests have no clock to end them, so one left alone is thrown away.
const IDLE_LIMIT_MS = 60000;
// Text is added in steps this long, well before the typist reaches the end.
const TEXT_STEP = 200;

const PAGE_TITLES = {
  daily: "Daily test",
  room: "Race friends",
  stats: "Your progress",
  owner: "Your profile",
  profile: "Public profile",
  race: "Race",
};

const idleRun = () => ({
  typed: "",
  // Characters typed and how many were wrong. Backspace counts as neither.
  presses: 0,
  mistakes: 0,
  startedAt: null,
  lastKeyAt: null,
  now: Date.now(),
  result: null,
  // Correct letters in a row, and how far the text has been typed so far.
  combo: 0,
  bestCombo: 0,
  reach: 0,
});
const countMissed = (missed) =>
  Object.values(missed).reduce((sum, count) => sum + count, 0);

export default function App() {
  const [rememberedSetup] = useState(loadCustomSetup);
  const [duration, setDuration] = useState(60);
  const [wordCount, setWordCount] = useState(50);
  const [endsOn, setEndsOn] = useState("time");
  const [textOptions, setTextOptions] = useState(loadTextOptions);
  const { punctuation, numbers } = textOptions;
  const [missedPractice, setMissedPractice] = useState(null);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const [textSource, setTextSource] = useState("words");
  const [customDraft, setCustomDraft] = useState(rememberedSetup.text);
  const [customText, setCustomText] = useState(rememberedSetup.text);
  const [customDuration, setCustomDuration] = useState(
    rememberedSetup.duration,
  );
  const [customSetupStatus, setCustomSetupStatus] = useState(
    rememberedSetup.warning,
  );
  const [customError, setCustomError] = useState("");
  const [focusKeys, setFocusKeys] = useState([]);
  const [focusPairs, setFocusPairs] = useState([]);
  const [quoteLength, setQuoteLength] = useState("medium");
  const [quoteTurn, setQuoteTurn] = useState(() =>
    Math.floor(Math.random() * 1000),
  );
  const [run, setRun] = useState(idleRun);
  const runRef = useRef(run);
  const samplesRef = useRef([]);
  const missedRef = useRef({});
  const attemptsRef = useRef({});
  const missedWordsRef = useRef([]);
  const pairTimesRef = useRef({});
  // The last letter typed correctly, to time the next one from.
  const lastLetterRef = useRef(null);
  const keyboardRef = useRef(null);
  const lastPressedRef = useRef(null);
  const [ghost, setGhost] = useState(null);
  const [raceState, setRaceState] = useState({});
  const [raceRetry, setRaceRetry] = useState(0);
  const cloudRaceActive = useRef(false);
  const [localGhostUnavailable, setLocalGhostUnavailable] = useState(false);
  const [focused, setFocused] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [stoppedIdle, setStoppedIdle] = useState(false);
  const [ownerProfile, setOwnerProfile] = useState(null);
  const ownerProfileVersion = useRef(0);
  const [route, setRoute] = useState(
    () => window.location.pathname + window.location.hash,
  );
  const path = route.split("#")[0];
  const page = pageForPath(path);
  const publicHandle = path.slice(3);
  const onAuthCallback = useCallback(() => {
    setRoute("/");
  }, []);
  const auth = useAuth(onAuthCallback);
  const {
    user,
    setUser,
    authOpen,
    setAuthOpen,
    setAuthMsg,
    authLoading,
    authRestoring,
  } = auth;
  const [dailyDate, setDailyDate] = useState(() => utcDateKey());
  const [dailyNow, setDailyNow] = useState(() => Date.now());
  const [dailyScores, setDailyScores] = useState(() => loadDailyScores());
  const [dailyOutcome, setDailyOutcome] = useState(null);
  const [roomTest, setRoomTest] = useState(null);
  const prevFixedKeyRef = useRef(null);
  const request = raceRequest(path);
  const publicRace = page === "race" && !request.owner;
  const raceAccount = publicRace ? null : user?.id;
  const raceAuthPending = !publicRace && (authRestoring || authLoading);
  const handleRoomTestChange = useCallback((next) => {
    setRoomTest(next);
  }, []);
  const handleDailyFinish = useCallback(
    (entry) => {
      const savedDaily = saveDailyScore(dailyDate, {
        wpm: entry.wpm,
        acc: entry.acc,
      });
      setDailyScores(savedDaily.scores);
      setDailyOutcome(savedDaily);
      setDailyNow(Date.now());
    },
    [dailyDate],
  );
  const dailyFixedTest = useMemo(
    () =>
      page === "daily"
        ? {
            key: `daily:${dailyDate}`,
            mode: DAILY_MODE,
            seed: dailySeed(dailyDate),
            words: DAILY_WORD_COUNT,
            wordSetVersion: DAILY_WORD_SET_VERSION,
            practice: true,
            locked: false,
            startedAt: null,
            allowRestart: true,
            disableIdleStop: false,
            onFinish: handleDailyFinish,
          }
        : null,
    [page, dailyDate, handleDailyFinish],
  );
  const activeRoomTest = page === "room" ? roomTest : null;
  const fixedTest = page === "daily" ? dailyFixedTest : activeRoomTest;
  const fixedLocked = Boolean(fixedTest?.locked);
  const allowRestart = fixedTest ? fixedTest.allowRestart !== false : true;
  const typingPage =
    page === "type" ||
    page === "race" ||
    page === "daily" ||
    Boolean(activeRoomTest);
  const missed =
    !fixedTest && Boolean(missedPractice?.length) && page !== "race" && !ghost;
  const custom =
    !fixedTest &&
    textSource === "custom" &&
    page !== "race" &&
    !ghost &&
    !missed;
  const ownTest = !fixedTest && page !== "race" && !ghost && !missed;
  const weak = ownTest && textSource === "weak";
  const pairs = ownTest && textSource === "pairs";
  const quotes = ownTest && textSource === "quote";
  const quote = useMemo(
    () => (quotes ? quoteAt(quoteLength, quoteTurn) : null),
    [quotes, quoteLength, quoteTurn],
  );
  const standard =
    !fixedTest && !custom && !weak && !pairs && !quotes && !missed && !ghost;
  const practice = fixedTest
    ? fixedTest.practice !== false
    : !ghost && (custom || weak || pairs || quotes || missed);
  const activePunctuation = fixedTest
    ? false
    : ghost
      ? ghost.limits.punctuation
      : standard && punctuation;
  const activeNumbers = fixedTest
    ? false
    : ghost
      ? ghost.limits.numbers
      : standard && numbers;
  // A race or fixed session keeps its own limits, so your settings stay intact.
  const limits = fixedTest
    ? {
        seconds: null,
        words: fixedTest.words,
        punctuation: false,
        numbers: false,
      }
    : ghost
      ? ghost.limits
      : missed
        ? {
            seconds: null,
            words: MISSED_WORD_COUNT,
            punctuation: false,
            numbers: false,
          }
        : custom
          ? {
              seconds: customDuration,
              words: null,
              punctuation: false,
              numbers: false,
            }
          : quote
            ? {
                seconds: null,
                words: quote.text.split(" ").length,
                punctuation: false,
                numbers: false,
              }
            : endsOn === "time"
              ? {
                  seconds: duration,
                  words: null,
                  punctuation: activePunctuation,
                  numbers: activeNumbers,
                }
              : {
                  seconds: null,
                  words: wordCount,
                  punctuation: activePunctuation,
                  numbers: activeNumbers,
                };
  const barWords = !custom && endsOn === "words";
  const activeSeed = fixedTest ? fixedTest.seed : seed;
  const wordSetVersion = fixedTest
    ? fixedTest.wordSetVersion
    : (ghost?.word_set_version ?? WORD_SET_VERSION);
  const textSteps = limits.words ? 0 : Math.floor(run.typed.length / TEXT_STEP);
  const words = useMemo(() => {
    if (fixedTest) {
      return streamWords(activeSeed, limits.words, wordSetVersion);
    }
    if (custom) {
      const text = customTarget(customText, (textSteps + 4) * TEXT_STEP);
      return text ? text.split(" ") : [];
    }
    if (quote) return quote.text.split(" ");
    // The shortest word and its space take two characters.
    const count = limits.words ?? ((textSteps + 2) * TEXT_STEP) / 2;
    if (missed) return missedPracticeWords(activeSeed, count, missedPractice);
    if (weak) return weakKeyWords(activeSeed, count, focusKeys);
    if (pairs) {
      return weakKeyWords(
        activeSeed,
        count,
        focusPairs.map(({ pair }) => pair),
      );
    }
    const base = streamWords(activeSeed, count, wordSetVersion);
    return activePunctuation || activeNumbers
      ? decorateWords(base, activeSeed, {
          punctuation: activePunctuation,
          numbers: activeNumbers,
        })
      : base;
  }, [
    fixedTest,
    custom,
    customText,
    textSteps,
    limits.words,
    missed,
    missedPractice,
    weak,
    pairs,
    quote,
    activeSeed,
    focusKeys,
    focusPairs,
    wordSetVersion,
    activePunctuation,
    activeNumbers,
  ]);
  const target = useMemo(() => words.join(" "), [words]);
  const [freshRun, setFreshRun] = useState(0);
  const [saveStatus, setSaveStatus] = useState("");
  const keyboardView = useKeyboardView();
  const isPhone = usePhoneLayout();
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsTriggerRef = useRef(null);
  const inputRef = useRef(null);
  const resultRef = useRef(null);
  const elapsed =
    run.startedAt === null
      ? 0
      : Math.min(limits.seconds ?? Infinity, (run.now - run.startedAt) / 1000);
  const live = scoreRun({
    correctChars: correctCount(target, run.typed),
    keystrokes: run.presses,
    mistakes: run.mistakes,
    seconds: Math.max(elapsed, 0.5),
  });
  const active = run.startedAt !== null && !run.result;
  const mode = fixedTest
    ? fixedTest.mode
    : ghost
      ? ghost.mode
      : missed
        ? `missed-${MISSED_WORD_COUNT}w`
        : custom
          ? `custom-${limits.seconds}s`
          : quotes
            ? `quote-${quoteLength}`
            : weak || pairs
              ? testMode({
                  seconds: limits.seconds,
                  words: limits.words,
                }).replace(/^[a-z]+/, textSource)
              : testMode(limits);
  const pbs = practice ? {} : loadPbs();
  const pb = pbs[bestKey(mode, wordSetVersion)] || null;
  const oldPb = !practice && !ghost && !pb ? oldBest(pbs, limits) : null;
  const progress = limits.words
    ? (run.typed.length / target.length) * 100
    : (elapsed / limits.seconds) * 100;
  const countWords = (typed) =>
    limits.words && typed.length === target.length
      ? limits.words
      : (typed.match(/ /g) || []).length;
  const completedWords = countWords(run.typed);

  function updateRun(next) {
    runRef.current = next;
    setRun(next);
  }

  function reset({
    nextGhost = ghost,
    nextSeed = nextGhost?.seed ?? Math.floor(Math.random() * 1e9),
    focus = true,
    syncFocus = false,
  } = {}) {
    setSeed(nextSeed);
    updateRun(idleRun());
    samplesRef.current = [];
    missedRef.current = {};
    attemptsRef.current = {};
    missedWordsRef.current = [];
    pairTimesRef.current = {};
    lastLetterRef.current = null;
    lastPressedRef.current = null;
    const history = loadHistory();
    setFocusKeys(weakestKeys(history));
    setFocusPairs(slowestPairs(history));
    setQuoteTurn((turn) => turn + 1);
    setGhost(nextGhost);
    setLocalGhostUnavailable(false);
    setStoppedIdle(false);
    setSaveStatus("");
    playMotion(
      document.querySelector(".typing-text"),
      [{ opacity: 0, transform: "translateY(4px)" }, {}],
      { duration: 140, easing: "ease-out" },
    );
    if (syncFocus) inputRef.current?.focus();
    else if (focus) requestAnimationFrame(() => inputRef.current?.focus());
  }

  function restartTest({ syncFocus = false } = {}) {
    if (page === "daily") {
      const now = Date.now();
      const today = utcDateKey(now);
      setDailyNow(now);
      setDailyScores(loadDailyScores());
      setDailyOutcome(null);
      if (today !== dailyDate) {
        setDailyDate(today);
        if (syncFocus) inputRef.current?.focus();
        return;
      }
      reset({ nextGhost: null, nextSeed: dailySeed(today), syncFocus });
      return;
    }
    reset({ syncFocus });
  }

  function finish(
    typed = runRef.current.typed,
    presses = runRef.current.presses,
    at = Date.now(),
  ) {
    const current = runRef.current;
    if (current.result || current.startedAt === null) return;
    const seconds = Math.max(
      0.001,
      Math.min(limits.seconds ?? Infinity, (at - current.startedAt) / 1000),
    );
    const correctChars = correctCount(target, typed);
    const score = scoreRun({
      correctChars,
      keystrokes: presses,
      mistakes: current.mistakes,
      seconds,
    });
    const samples = sampleProgress(samplesRef.current, {
      seconds,
      correctChars,
      keystrokes: presses,
      missed: countMissed(missedRef.current),
    });
    const entry = {
      ...(custom
        ? {
            ...score,
            mode: `custom-${limits.seconds}s`,
            duration_s: limits.seconds,
            missed_keys: { ...missedRef.current },
            samples,
            elapsed_s: seconds,
          }
        : buildRunPayload({
            ...score,
            mode,
            duration: limits.seconds ?? Math.ceil(seconds),
            wordCount: limits.words ?? countWords(typed),
            missed: { ...missedRef.current },
            seed: activeSeed,
            samples,
            elapsed: seconds,
            wordSetVersion,
          })),
      key_attempts: { ...attemptsRef.current },
      missed_words: [...missedWordsRef.current],
      pair_times: { ...pairTimesRef.current },
      id: crypto.randomUUID(),
      created_at: new Date(at).toISOString(),
      raw: Math.round(presses / 5 / (seconds / 60)),
      consistency: consistencyFromSamples(samples),
    };
    const saved = saveRun(entry);
    const fullResult = { ...entry, ...saved };
    updateRun({
      ...current,
      typed,
      presses,
      now: current.startedAt + seconds * 1000,
      result: fullResult,
    });
    fixedTest?.onFinish?.(fullResult);
    setFreshRun((n) => n + 1);
    setSaveStatus(
      saved.persisted
        ? ""
        : "This browser could not save your test. It will be gone when you close the page.",
    );
    if (!practice && !isPracticeMode(entry.mode) && supabase && user) {
      const localStatus = saved.persisted
        ? "Saved on this device."
        : "Kept until you close the page.";
      setSaveStatus(`${localStatus} Saving online...`);
      supabase
        .from("results")
        .insert(cloudRunPayload(entry, user.id))
        .abortSignal(AbortSignal.timeout(10000))
        .then(
          ({ error }) => {
            if (runRef.current.result?.id === entry.id)
              setSaveStatus(
                error
                  ? `${localStatus} Could not save online. Check your connection.`
                  : `${localStatus} Saved online too.`,
              );
            if (!error) setFreshRun((n) => n + 1);
          },
          () => {
            if (runRef.current.result?.id === entry.id)
              setSaveStatus(
                `${localStatus} Could not save online. Check your connection.`,
              );
          },
        );
    }
  }

  useEffect(() => {
    if (!typingPage || run.startedAt === null || run.result) return;
    const timer = setInterval(() => {
      const current = runRef.current;
      const at = Date.now();
      if (
        !limits.seconds &&
        !fixedTest?.disableIdleStop &&
        at - current.lastKeyAt >= IDLE_LIMIT_MS
      ) {
        reset({ focus: false });
        setStoppedIdle(true);
        return;
      }
      const seconds = Math.min(
        limits.seconds ?? Infinity,
        (at - current.startedAt) / 1000,
      );
      if (limits.seconds && seconds >= limits.seconds) {
        finish(current.typed, current.presses, at);
        return;
      }
      if (
        Math.floor(seconds) > Math.floor(samplesRef.current.at(-1)?.second || 0)
      ) {
        samplesRef.current = sampleProgress(samplesRef.current, {
          seconds,
          correctChars: correctCount(target, current.typed),
          keystrokes: current.presses,
          missed: countMissed(missedRef.current),
        });
      }
      updateRun({ ...current, now: at });
    }, 100);
    return () => clearInterval(timer);
  }, [
    run.startedAt,
    run.result,
    limits.seconds,
    limits.words,
    mode,
    practice,
    custom,
    activeSeed,
    wordSetVersion,
    target,
    user?.id,
    typingPage,
    fixedTest,
  ]);

  // Keep run state synced with fixed-setting sessions (daily and friend rooms).
  useEffect(() => {
    const nextKey = fixedTest?.key ?? null;
    if (prevFixedKeyRef.current !== nextKey) {
      prevFixedKeyRef.current = nextKey;
      const startedAt = fixedTest?.startedAt ?? null;
      updateRun({
        ...idleRun(),
        startedAt,
        lastKeyAt: startedAt,
        now: startedAt ?? Date.now(),
      });
      samplesRef.current = [];
      missedRef.current = {};
      attemptsRef.current = {};
      missedWordsRef.current = [];
      pairTimesRef.current = {};
      lastLetterRef.current = null;
      lastPressedRef.current = null;
      setStoppedIdle(false);
      setSaveStatus("");
      if (nextKey && !fixedTest?.locked) {
        requestAnimationFrame(() => inputRef.current?.focus());
      }
      return;
    }
    if (
      fixedTest &&
      fixedTest.startedAt !== null &&
      runRef.current.startedAt === null &&
      !runRef.current.result
    ) {
      const startedAt = fixedTest.startedAt;
      updateRun({
        ...runRef.current,
        startedAt,
        lastKeyAt: startedAt,
        now: Math.max(Date.now(), startedAt),
      });
      inputRef.current?.focus();
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [fixedTest?.key, fixedTest?.startedAt, fixedTest?.locked]);

  useEffect(() => {
    const name = PAGE_TITLES[page];
    document.title = name ? `${name} | Keysmash` : "Keysmash typing test";
  }, [page]);

  useEffect(() => {
    if (page !== "room" && roomTest) setRoomTest(null);
  }, [page, roomTest]);

  useEffect(() => {
    if (page !== "daily") return;
    const now = Date.now();
    setDailyDate(utcDateKey(now));
    setDailyNow(now);
    setDailyScores(loadDailyScores());
    setDailyOutcome(null);
  }, [page]);

  useEffect(() => {
    if (page !== "daily") return;
    let timer = null;
    const schedule = () => {
      const now = Date.now();
      setDailyNow(now);
      const wait = Math.min(30000, msUntilNextDaily(now) + 50);
      timer = setTimeout(schedule, Math.max(250, wait));
    };
    const initialWait = Math.min(30000, msUntilNextDaily(Date.now()) + 50);
    timer = setTimeout(schedule, Math.max(250, initialWait));
    const onStorage = (event) => {
      if (event.key === DAILY_STORAGE_KEY || event.key === null) {
        setDailyScores(loadDailyScores());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, [page]);

  const onFixedProgress = fixedTest?.onProgress;
  const liveCorrectChars = useMemo(
    () => (onFixedProgress ? correctCount(target, run.typed) : 0),
    [onFixedProgress, target, run.typed],
  );
  useEffect(() => {
    if (
      !onFixedProgress ||
      fixedLocked ||
      run.startedAt === null ||
      run.result
    ) {
      return;
    }
    onFixedProgress({ position: liveCorrectChars, wpm: live.wpm });
  }, [
    onFixedProgress,
    fixedLocked,
    run.startedAt,
    run.result,
    liveCorrectChars,
    live.wpm,
  ]);

  useEffect(() => {
    if (run.result && typingPage && !fixedTest?.hideResults) {
      if (isPhone) inputRef.current?.blur();
      resultRef.current?.focus({ preventScroll: true });
      // Tall results would otherwise slide the heading under the menu.
      window.scrollTo(0, 0);
    }
  }, [run.result, page, typingPage, fixedTest?.hideResults, isPhone]);

  useEffect(() => {
    const onPop = () => {
      setRoute(window.location.pathname + window.location.hash);
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onPop);
    };
  }, []);

  const updateOwnerProfile = useCallback(
    (profile) => {
      ownerProfileVersion.current++;
      setOwnerProfile({ ...profile, userId: user?.id });
    },
    [user?.id],
  );

  useEffect(() => {
    if (!user || !supabase) {
      setOwnerProfile(null);
      return;
    }
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const version = ownerProfileVersion.current;
    loadOwnerProfile(user.id, controller.signal)
      .then(
        (profile) => {
          if (active && version === ownerProfileVersion.current)
            updateOwnerProfile(profile || { handle: null, published: false });
        },
        () => {
          if (active && version === ownerProfileVersion.current)
            setOwnerProfile(null);
        },
      )
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [user?.id, updateOwnerProfile]);

  useEffect(() => {
    if (authRestoring || authLoading) return;
    const redirect =
      page === "stats" && user
        ? `/profile${window.location.hash}`
        : (page === "owner" || (page === "race" && !publicRace)) && !user
          ? "/stats"
          : null;
    if (redirect) {
      window.history.replaceState({}, "", redirect);
      setRoute(redirect);
      return;
    }
    const frame = requestAnimationFrame(() => {
      const heading =
        page === "daily"
          ? null
          : page === "owner" && window.location.hash === "#history"
            ? document.getElementById("history")
            : document.querySelector("main h1");
      const focusTarget = heading ?? inputRef.current;
      focusTarget?.focus({ preventScroll: true });
      if (heading) heading.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [route, page, user?.id, authRestoring, authLoading]);

  useEffect(() => {
    if (page !== "race") {
      if (cloudRaceActive.current) {
        reset({ nextGhost: null });
        setRaceState({});
        cloudRaceActive.current = false;
      }
      return;
    }
    cloudRaceActive.current = true;
    setMissedPractice(null);
    if (raceAuthPending || (!publicRace && !raceAccount)) return;
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const { handle, mode, valid } = raceRequest(window.location.pathname);
    setRaceState({ route, userId: raceAccount, loading: true });
    setGhost(null);
    updateRun(idleRun());
    const lookup = !valid
      ? Promise.resolve(null)
      : publicRace
        ? loadPublicGhost(handle, mode, controller.signal)
        : loadOwnerGhost(mode, controller.signal);
    lookup
      .then(
        (data) => {
          if (!active) return;
          const selected = prepareGhost(data);
          if (
            !selected ||
            selected.mode !== mode ||
            (publicRace && selected.handle !== handle)
          ) {
            setRaceState({ route, userId: raceAccount, unavailable: true });
            return;
          }
          reset({ nextGhost: selected });
          setRaceState({ route, userId: raceAccount, ready: true });
        },
        () => {
          if (active) setRaceState({ route, userId: raceAccount, error: true });
        },
      )
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [page, route, raceAccount, raceAuthPending, raceRetry]);

  useEffect(() => {
    function onKey(e) {
      if (
        !typingPage ||
        fixedLocked ||
        (page === "race" &&
          (!raceState.ready ||
            raceState.route !== route ||
            raceState.userId !== raceAccount)) ||
        authOpen ||
        optionsOpen ||
        runRef.current.result ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (document.activeElement !== document.body || e.key.length !== 1)
        return;
      e.preventDefault();
      inputRef.current?.focus();
      lastPressedRef.current = { code: e.code, key: e.key };
      acceptText(runRef.current.typed + e.key);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    typingPage,
    fixedLocked,
    page,
    route,
    raceAccount,
    raceState.ready,
    authOpen,
    optionsOpen,
    limits.seconds,
    limits.words,
    custom,
    customText,
    mode,
    practice,
    activeSeed,
    wordSetVersion,
    target,
    fixedTest,
  ]);

  function navigate(next) {
    const path = next.startsWith("/")
      ? next
      : next === "stats"
        ? user
          ? "/profile#history"
          : "/stats"
        : "/";
    if (path === "/") {
      setMissedPractice(null);
      reset({ nextGhost: null });
    }
    window.history.pushState({}, "", path);
    setRoute(path);
    setAuthOpen(false);
    requestAnimationFrame(() => {
      const heading =
        path === "/daily"
          ? null
          : path.endsWith("#history")
            ? document.getElementById("history")
            : (document.querySelector("main h1") ?? inputRef.current);
      const focusTarget = heading ?? inputRef.current;
      focusTarget?.focus();
      if (!path.endsWith("#history")) window.scrollTo(0, 0);
    });
  }

  function acceptText(next) {
    const current = runRef.current;
    if (
      fixedLocked ||
      current.result ||
      authOpen ||
      optionsOpen ||
      (custom && !customText)
    )
      return;
    const at = Date.now();
    if (
      current.startedAt !== null &&
      limits.seconds &&
      at - current.startedAt >= limits.seconds * 1000
    ) {
      finish();
      return;
    }
    if (next.length < current.typed.length) {
      if (!current.typed.startsWith(next)) return;
      // Finished words stay as they are, so only the current one can change.
      next = current.typed.slice(
        0,
        Math.max(next.length, currentWordStart(target, current.typed)),
      );
      if (next === current.typed) {
        playMotion(
          document.querySelector(".smooth-caret"),
          [{}, { translate: "-4px" }, {}],
          { duration: 140, easing: "ease-out" },
        );
        return;
      }
      lastLetterRef.current = null;
      updateRun({
        ...current,
        typed: next,
        lastKeyAt: at,
        now: at,
      });
      return;
    }
    if (
      next.length <= current.typed.length ||
      next.length > target.length ||
      !next.startsWith(current.typed)
    )
      return;
    // Phone keyboards turn straight quote marks into curly ones.
    const added = next
      .slice(current.typed.length)
      .split("")
      .map((char, i) => {
        const expected = target[current.typed.length + i];
        if (expected === "'" && /[\u2018\u2019]/.test(char)) return "'";
        if (expected === '"' && /[\u201c\u201d]/.test(char)) return '"';
        return char;
      })
      .join("");
    next = current.typed + added;
    const pressed = lastPressedRef.current;
    lastPressedRef.current = null;
    let { combo, bestCombo, reach, mistakes } = current;
    for (let i = 0; i < added.length; i++) {
      const pos = current.typed.length + i;
      const expected = target[pos];
      const key = expected === " " ? "space" : expected.toLowerCase();
      attemptsRef.current[key] = (attemptsRef.current[key] || 0) + 1;
      // Typing a deleted letter again does not add to the streak.
      if (added[i] !== expected) combo = 0;
      else if (pos >= reach) combo += 1;
      bestCombo = Math.max(bestCombo, combo);
      reach = Math.max(reach, pos + 1);
      const last = lastLetterRef.current;
      if (added.length === 1 && added[i] === expected) {
        if (last?.pos === pos - 1)
          addPairTime(
            pairTimesRef.current,
            target.slice(pos - 1, pos + 1),
            at - last.at,
          );
        lastLetterRef.current = { pos, at };
      } else lastLetterRef.current = null;
      if (added[i] !== expected) {
        mistakes += 1;
        missedRef.current[key] = (missedRef.current[key] || 0) + 1;
        if (expected !== " ") {
          const start = target.lastIndexOf(" ", pos) + 1;
          const end = target.indexOf(" ", pos);
          const rawWord = target.slice(start, end < 0 ? target.length : end);
          const cleaned = normalizeMissedWord(rawWord, { custom });
          if (
            cleaned &&
            missedWordsRef.current.length < MISSED_WORDS_LIMIT &&
            !missedWordsRef.current.includes(cleaned)
          ) {
            missedWordsRef.current.push(cleaned);
          }
        }
        const pressedCode =
          added.length === 1 && pressed?.key === added[0] && pressed?.code
            ? pressed.code
            : codesForChar(added[i]).at(-1);
        if (pressedCode) keyboardRef.current?.flashError(pressedCode);
      }
    }
    const updated = {
      ...current,
      typed: next,
      presses: current.presses + added.length,
      mistakes,
      startedAt: current.startedAt ?? at,
      lastKeyAt: at,
      now: at,
      combo,
      bestCombo,
      reach,
    };
    updateRun(updated);
    if (limits.words && next.length === target.length)
      finish(next, updated.presses, at);
  }

  function applyCustomText({ focus = !optionsOpen } = {}) {
    const prepared = prepareCustomText(customDraft);
    setCustomError(prepared.error || "");
    if (prepared.error) return false;
    setCustomText(prepared.text);
    setCustomSetupStatus(saveCustomSetup(prepared.text, customDuration));
    reset({ nextGhost: null, focus });
    return true;
  }

  function chooseSource(source) {
    setMissedPractice(null);
    setTextSource(source);
    reset({ nextGhost: null, focus: !optionsOpen });
  }

  function chooseQuoteLength(length) {
    setQuoteLength(length);
    reset({ nextGhost: null, focus: !optionsOpen });
  }

  // Custom text and quotes have no choice of time or words, so picking one
  // goes back to standard text.
  function leaveFixedText() {
    if (textSource === "custom" || textSource === "quote")
      setTextSource("words");
  }

  function chooseEndsOn(value) {
    if (missed) leaveFixedText();
    setMissedPractice(null);
    setEndsOn(value);
    reset({ nextGhost: null, focus: !optionsOpen });
  }

  function chooseLimit(amount) {
    if (missed) {
      setMissedPractice(null);
      leaveFixedText();
      if (barWords) setWordCount(amount);
      else setDuration(amount);
    } else if (custom) {
      setCustomDuration(amount);
      setCustomSetupStatus(saveCustomSetup(customText, amount));
    } else if (limits.words) setWordCount(amount);
    else setDuration(amount);
    reset({ nextGhost: null, focus: !optionsOpen });
  }

  function toggleTextOption(option) {
    const next = {
      punctuation:
        option === "punctuation" ? (missed ? true : !punctuation) : punctuation,
      numbers: option === "numbers" ? (missed ? true : !numbers) : numbers,
    };
    if (missed) {
      setMissedPractice(null);
      setTextSource("words");
    }
    setTextOptions(next);
    saveTextOptions(next);
    reset({ nextGhost: null, focus: !optionsOpen });
  }

  function practiceWeakKeys() {
    navigate("type");
    chooseSource("weak");
  }

  function practiceSlowPairs() {
    navigate("type");
    chooseSource("pairs");
  }

  function practiceMissedWords(wordList) {
    const list = [
      ...new Set(
        (Array.isArray(wordList)
          ? wordList
          : runRef.current.result?.missed_words || []
        ).filter(Boolean),
      ),
    ];
    if (!list.length) return;
    setMissedPractice(list);
    if (page !== "type") {
      window.history.pushState({}, "", "/");
      setRoute("/");
      setAuthOpen(false);
    }
    reset({ nextGhost: null });
  }

  function rematch(best = pb) {
    if (ghost) {
      reset();
      return;
    }
    const selected = prepareGhost(best);
    if (!selected) {
      setLocalGhostUnavailable(true);
      return;
    }
    reset({ nextGhost: selected });
  }

  async function logout() {
    const { error } = await supabase.auth
      .signOut()
      .catch(() => ({ error: true }));
    if (error) {
      setAuthMsg("Could not log out. Check your connection and try again.");
      setAuthOpen(true);
    } else {
      setUser(null);
      setOwnerProfile(null);
      navigate("type");
    }
  }

  const challengedHandle =
    publicRace && ghost?.handle ? `@${ghost.handle}` : null;
  const result = run.result;
  const ghostCursor = ghost ? Math.floor(ghostPosition(ghost, elapsed)) : -1;
  const characterDelta = ghost
    ? correctCount(target, run.typed) - ghostCursor
    : 0;
  const raceReady =
    page !== "race" ||
    (raceState.ready &&
      raceState.route === route &&
      raceState.userId === raceAccount);
  const keyboard = useVirtualKeyboard(
    typingPage && raceReady && !result && focused,
  );
  const keyboardOpen = isPhone && keyboard.open;
  const keyboardCompact =
    keyboardOpen &&
    keyboard.viewportHeight !== null &&
    keyboard.viewportHeight < 250;
  const keyboardMounted =
    typingPage && raceReady && !result && keyboardView.shown;
  const nextHintChar =
    keyboardMounted && !fixedLocked && keyboardView.hint
      ? target[run.typed.length] || ""
      : "";

  useEffect(() => {
    if (optionsOpen && (!isPhone || page !== "type" || ghost || active)) {
      setOptionsOpen(false);
    }
  }, [optionsOpen, isPhone, page, ghost, active]);

  // Bring the typing block to the top when the phone keyboard opens without
  // fighting the user on every keystroke.
  useEffect(() => {
    if (!keyboardOpen) return;
    window.scrollTo(0, 0);
    const frame = requestAnimationFrame(() => window.scrollTo(0, 0));
    const settle = setTimeout(() => window.scrollTo(0, 0), 120);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, [keyboardOpen]);

  const secondsLeft = Math.max(0, Math.ceil(limits.seconds - elapsed));
  const lastSeconds =
    limits.seconds && active && secondsLeft > 0 && secondsLeft <= 5
      ? secondsLeft
      : null;
  const clockValue = limits.seconds ? secondsLeft : completedWords;
  const liveStrip = (
    <div className="live-strip">
      <div className="clock">
        <strong
          key={lastSeconds ?? "clock"}
          className={lastSeconds ? "clock-tick" : undefined}
          style={digitRoom(clockValue)}
        >
          {clockValue}
        </strong>
        <span>
          {limits.seconds ? "seconds left" : `of ${limits.words} words`}
        </span>
      </div>
      <dl className="live-metrics">
        <div>
          <dt>WPM</dt>
          <dd style={digitRoom(live.wpm)}>{live.wpm}</dd>
        </div>
        <div>
          <dt>Accuracy</dt>
          <dd>
            <span style={digitRoom(live.acc)}>{live.acc}</span>
            <small>%</small>
          </dd>
        </div>
      </dl>
      {!isPhone && active && <Combo value={run.combo} />}
      {isPhone && allowRestart ? (
        <button
          type="button"
          className="button phone-restart"
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => restartTest({ syncFocus: true })}
        >
          Restart
        </button>
      ) : (
        <p className="words-done">
          {limits.seconds
            ? `${completedWords}${limits.words ? ` of ${limits.words}` : ""} words`
            : `${Math.floor(elapsed)} seconds`}
        </p>
      )}
    </div>
  );

  function renderTypingStage({ raceTrack = null, showGhostRow = false } = {}) {
    return (
      <div className={`test-stage${keyboardView.shown ? " has-keyboard" : ""}`}>
        {raceTrack}
        <div
          className={`typing-card ${focused || fixedLocked ? "is-focused" : ""}`}
        >
          <TypingText
            words={words}
            typed={run.typed}
            combo={run.combo}
            ghostCursor={ghostCursor}
            focused={focused}
            unblurred={fixedLocked}
          />
          <textarea
            ref={inputRef}
            disabled={custom && !customText}
            readOnly={fixedLocked}
            aria-disabled={fixedLocked || undefined}
            value={run.typed}
            onChange={(e) => {
              if (fixedLocked) return;
              acceptText(e.target.value);
              e.target.setSelectionRange(
                e.target.value.length,
                e.target.value.length,
              );
            }}
            onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
            onKeyDown={(e) => {
              setCapsLock(e.getModifierState("CapsLock"));
              if (e.key === "Tab" && !e.shiftKey) {
                e.preventDefault();
                if (allowRestart) restartTest();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                inputRef.current.blur();
                document
                  .querySelector(
                    window.matchMedia(PHONE_MEDIA_QUERY).matches
                      ? ".mobile-menu-toggle"
                      : ".desktop-navigation button",
                  )
                  ?.focus();
              }
              if (fixedLocked && e.key !== "Escape") {
                if (e.key.length === 1 || e.key === "Backspace")
                  e.preventDefault();
                return;
              }
              if (
                [
                  "ArrowLeft",
                  "ArrowRight",
                  "ArrowUp",
                  "ArrowDown",
                  "Home",
                  "End",
                ].includes(e.key)
              )
                e.preventDefault();
              if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)
                lastPressedRef.current = { code: e.code, key: e.key };
            }}
            onPaste={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
            onFocus={(e) => {
              setFocused(true);
              e.target.setSelectionRange(run.typed.length, run.typed.length);
            }}
            onBlur={() => setFocused(false)}
            onSelect={(e) => {
              if (e.target.selectionStart !== e.target.value.length)
                e.target.setSelectionRange(
                  e.target.value.length,
                  e.target.value.length,
                );
            }}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Typing input"
            aria-describedby="typing-help"
            className="typing-input"
          />
          {!focused && !fixedLocked && (
            <div className="focus-cover" aria-hidden="true">
              <span>
                {custom && !customText
                  ? 'Press "Use this text" to begin'
                  : "Click here or press a key to type"}
              </span>
            </div>
          )}
          <div
            className="test-progress"
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Typing progress"
          >
            <div style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
        </div>
        {keyboardView.shown && (
          <TypingKeyboard ref={keyboardRef} active={active} />
        )}
        {isPhone ? (
          <p id="typing-help" className="sr-only">
            {allowRestart ? "Tab restarts. " : ""}
            Esc leaves the test.
          </p>
        ) : (
          <div className="test-bottom">
            <p id="typing-help">
              {allowRestart && <span className="sr-only">Tab restarts.</span>}
              <kbd>Esc</kbd> leave test
            </p>
            {capsLock && focused && (
              <p className="caps-note" role="status">
                Caps Lock is on
              </p>
            )}
            {allowRestart && (
              <button className="button" onClick={() => restartTest()}>
                Restart <kbd>Tab</kbd>
              </button>
            )}
          </div>
        )}
        {showGhostRow && (
          <>
            <div className="ghost-row">
              {page === "daily" ? (
                !dailyScores[dailyDate] && (
                  <p className="muted">
                    Your first finished test counts as today&apos;s score.
                  </p>
                )
              ) : practice ? (
                <p className="muted">
                  Practice tests stay on this device and do not count as bests.
                </p>
              ) : ghost ? (
                <>
                  <p>
                    Target: <strong>{ghost.wpm} WPM</strong>.{" "}
                    <strong>
                      {Math.abs(characterDelta)} characters{" "}
                      {characterDelta >= 0 ? "ahead" : "behind"}
                    </strong>
                    .{" "}
                    {ghost.trace.length === 0 && " It moves at a steady speed."}
                  </p>
                  <button
                    className="text-button"
                    onClick={() => navigate("type")}
                  >
                    Leave race
                  </button>
                </>
              ) : pb ? (
                <>
                  <p>
                    Your best: <strong>{pb.wpm} WPM</strong>
                  </p>
                  <button className="text-button" onClick={() => rematch()}>
                    Race it
                  </button>
                </>
              ) : oldPb ? (
                <>
                  <p className="muted">
                    Your old best: <strong>{oldPb.wpm} WPM</strong> (
                    {formatMode(oldPb.mode)})
                  </p>
                  <button
                    className="text-button"
                    onClick={() => rematch(oldPb)}
                  >
                    Race it
                  </button>
                </>
              ) : (
                <p className="muted">
                  Finish a test to set a best you can race.
                </p>
              )}
            </div>
            {stoppedIdle && (
              <p role="status">
                The test stopped after a minute without typing. Nothing was
                saved.
              </p>
            )}
            {localGhostUnavailable && (
              <p role="status">This score cannot be raced.</p>
            )}
          </>
        )}
      </div>
    );
  }

  useEffect(() => {
    keyboardRef.current?.setHint(
      nextHintChar ? codesForChar(nextHintChar) : [],
    );
  }, [nextHintChar, keyboardMounted]);

  if (
    authLoading ||
    ((page === "owner" ||
      (page === "race" && !publicRace) ||
      page === "stats") &&
      (authRestoring ||
        ((page === "owner" || page === "race") && !user) ||
        (page === "stats" && user)))
  )
    return (
      <main className="app-main">
        <p className="state-panel" role="status">
          Connecting your account...
        </p>
      </main>
    );

  const settingsProps = {
    missed,
    custom,
    standard,
    practicing: weak || pairs,
    quotes,
    quoteLength,
    textSource,
    endsOn,
    barWords,
    duration,
    wordCount,
    customDuration,
    punctuation,
    numbers,
    onChooseSource: chooseSource,
    onChooseQuoteLength: chooseQuoteLength,
    onChooseEndsOn: chooseEndsOn,
    onChooseLimit: chooseLimit,
    onToggleTextOption: toggleTextOption,
    customDraft,
    onCustomDraftChange: setCustomDraft,
    customError,
    customSetupStatus,
    onApplyCustomText: applyCustomText,
  };
  const settingsNote = custom
    ? "Your text repeats until the time runs out."
    : ghost
      ? "The ghost replays this score while you type the same words."
      : missed
        ? `Practicing ${missedPractice.length} ${missedPractice.length === 1 ? "word" : "words"} you missed.`
        : quote
          ? `From ${quote.source} by ${quote.author}.`
          : pairs
            ? focusPairs.length
              ? `Practicing letters you type slowly together: ${focusPairs.map(({ pair }) => pair.toUpperCase()).join(", ")}.`
              : "No slow letters yet. Finish a few tests so the app can find them."
            : focusKeys.length
              ? `Practicing the keys you miss most: ${focusKeys.join(", ").toUpperCase()}.`
              : "No missed keys yet. They show up here after a test with a few mistakes.";
  // A finished test shows only its score. Typing again brings these back.
  const settingsShown = !result || page === "daily";
  const phoneSummary = formatPhoneSettingsSummary({
    missed,
    missedCount: missedPractice?.length ?? 0,
    custom,
    weak,
    pairs,
    quotes,
    quoteLength,
    endsOn,
    duration,
    wordCount,
    customDuration,
    punctuation,
    numbers,
  });

  return (
    <div
      className={`app-shell${keyboardOpen ? " is-keyboard-open" : ""}${keyboardCompact ? " is-keyboard-compact" : ""}`}
    >
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Masthead
        page={page}
        route={route}
        user={user}
        profile={ownerProfile?.userId === user?.id ? ownerProfile : null}
        loginAvailable={!!supabase}
        onNavigate={navigate}
        onLogin={() => {
          setAuthMsg("");
          setAuthOpen(true);
        }}
        onLogout={logout}
      />
      <main id="main" className="app-main" key={page} tabIndex={-1}>
        {page === "owner" ? (
          <OwnerProfile
            key={user.id}
            user={user}
            ownerProfile={
              ownerProfile?.userId === user.id ? ownerProfile : null
            }
            onProfileChange={updateOwnerProfile}
            onBack={() => navigate("type")}
            onPractice={practiceWeakKeys}
            onSlowPairs={practiceSlowPairs}
            onMissedWords={practiceMissedWords}
            onRace={(mode) => navigate(`/profile/race/${mode}`)}
            freshRun={freshRun}
          />
        ) : page === "stats" ? (
          <Stats
            user={user}
            onLogin={() => setAuthOpen(true)}
            onBack={() => navigate("type")}
            onPractice={practiceWeakKeys}
            onSlowPairs={practiceSlowPairs}
            onMissedWords={practiceMissedWords}
            freshRun={freshRun}
          />
        ) : page === "room" ? (
          <Suspense
            fallback={
              <p className="state-panel" role="status">
                Loading friend race...
              </p>
            }
          >
            <RoomPage
              path={path}
              keyboardView={keyboardView}
              onNavigate={navigate}
              onFixedTestChange={handleRoomTestChange}
              fixedTestKey={roomTest?.key ?? null}
              typingStage={{
                liveStrip,
                renderStage: renderTypingStage,
                keyboardOpen,
              }}
            />
          </Suspense>
        ) : page === "profile" ? (
          <PublicProfile
            key={publicHandle}
            handle={publicHandle}
            onBack={() => navigate("type")}
            onRace={(handle, mode) => navigate(`/u/${handle}/race/${mode}`)}
          />
        ) : !raceReady ? (
          <>
            <div className="page-heading">
              <h1 tabIndex={-1}>Ghost race</h1>
              <button
                className="button"
                onClick={() =>
                  navigate(
                    publicRace
                      ? request.valid
                        ? `/u/${request.handle}`
                        : "/"
                      : "/profile",
                  )
                }
              >
                {publicRace && !request.valid
                  ? "Start typing"
                  : "Back to profile"}
              </button>
            </div>
            {raceState.route !== route || raceState.loading ? (
              <p className="state-panel" role="status">
                Loading race...
              </p>
            ) : raceState.error ? (
              <section className="state-panel" role="alert">
                <h2>Race could not load.</h2>
                <p>Check your connection and try again.</p>
                <button
                  className="button"
                  onClick={() => setRaceRetry((n) => n + 1)}
                >
                  Try again
                </button>
              </section>
            ) : (
              <section className="state-panel">
                <h2>Race not available.</h2>
                <p>This score cannot be raced.</p>
              </section>
            )}
          </>
        ) : (
          <>
            <div
              className={`test-workspace${result ? " is-result" : active ? " is-running" : ""}`}
            >
              {(settingsShown || ghost) && (
                <div className="test-console">
                  {(challengedHandle || ghost) && (
                    <div className="test-heading">
                      <h1 tabIndex={-1}>
                        {challengedHandle
                          ? `Race ${challengedHandle}`
                          : "Race your best"}
                      </h1>
                    </div>
                  )}
                  {settingsShown && (
                    <div className="settings-fold">
                      <div className="settings-fold-inner">
                        {page === "daily" ? (
                          <DailyPanel
                            dateKey={dailyDate}
                            scores={dailyScores}
                            now={dailyNow}
                            result={result}
                            outcome={dailyOutcome}
                            keyboardView={keyboardView}
                            running={active}
                            onKeyboardDone={() => inputRef.current?.focus()}
                          />
                        ) : isPhone ? (
                          <>
                            {ghost ? (
                              <div className="test-settings">
                                <p className="race-limits">
                                  {formatMode(ghost.mode)}
                                </p>
                                <KeyboardMenu
                                  view={keyboardView}
                                  running={active}
                                  onDone={() => inputRef.current?.focus()}
                                />
                              </div>
                            ) : (
                              <div className="phone-settings-row">
                                <button
                                  ref={optionsTriggerRef}
                                  type="button"
                                  className="phone-options-trigger"
                                  aria-haspopup="dialog"
                                  aria-expanded={optionsOpen}
                                  onClick={() => setOptionsOpen(true)}
                                >
                                  <span className="phone-options-summary">
                                    {phoneSummary}
                                  </span>
                                  <span className="phone-options-action">
                                    Options
                                  </span>
                                </button>
                                <KeyboardMenu
                                  view={keyboardView}
                                  running={active}
                                  onDone={() => inputRef.current?.focus()}
                                />
                              </div>
                            )}
                            {!standard && (
                              <p className="settings-note">{settingsNote}</p>
                            )}
                            {!ghost && (
                              <OptionsDialog
                                open={optionsOpen}
                                triggerRef={optionsTriggerRef}
                                onClose={() => setOptionsOpen(false)}
                                onFocusTyping={(forceEnable) => {
                                  const input = inputRef.current;
                                  if (!input) return;
                                  if (forceEnable) input.disabled = false;
                                  if (!input.disabled) input.focus();
                                }}
                                settingsProps={settingsProps}
                              />
                            )}
                          </>
                        ) : (
                          <>
                            <div className="test-settings">
                              {ghost ? (
                                <p className="race-limits">
                                  {formatMode(ghost.mode)}
                                </p>
                              ) : (
                                <TestSettings
                                  {...settingsProps}
                                  variant="bar"
                                />
                              )}
                              <KeyboardMenu
                                view={keyboardView}
                                running={active}
                                onDone={() => inputRef.current?.focus()}
                              />
                            </div>
                            {!standard && (
                              <p className="settings-note">{settingsNote}</p>
                            )}
                            {custom && (
                              <CustomTextEditor
                                draft={customDraft}
                                onDraftChange={setCustomDraft}
                                error={customError}
                                status={customSetupStatus}
                                onApply={() => applyCustomText()}
                              />
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                  {!result && liveStrip}
                </div>
              )}
              {!result ? (
                renderTypingStage({
                  raceTrack: ghost ? (
                    <RaceTrack
                      compact={keyboardOpen}
                      racers={ghostRacers({
                        ghost,
                        ghostCursor,
                        correctChars: correctCount(target, run.typed),
                        wpm: active ? live.wpm : 0,
                        targetLength: target.length,
                        handle: challengedHandle,
                      })}
                    />
                  ) : null,
                  showGhostRow: true,
                })
              ) : (
                <RunResults
                  ref={resultRef}
                  result={result}
                  ghost={ghost}
                  challengedHandle={challengedHandle}
                  testLabel={
                    page === "daily"
                      ? null
                      : quote
                        ? `From ${quote.source} by ${quote.author}`
                        : formatMode(result.mode)
                  }
                  pb={pb}
                  streak={run.bestCombo}
                  celebrate={
                    Boolean(result.isBest) ||
                    Boolean(ghost && result.wpm > ghost.wpm) ||
                    (page === "daily" && Boolean(dailyOutcome?.recorded))
                  }
                  saveStatus={saveStatus}
                  shareTitle={
                    page === "daily" ? dailyTitle(dailyDate) : undefined
                  }
                  onRestart={restartTest}
                  onRematch={() => rematch()}
                  onWeakKeys={() =>
                    page === "daily" ? practiceWeakKeys() : chooseSource("weak")
                  }
                  onMissedWords={practiceMissedWords}
                  onBack={() => navigate("type")}
                />
              )}
            </div>
          </>
        )}
      </main>
      {user && (
        <footer className="app-footer">
          {`Signed in as ${user.email}${loginStorageAvailable ? "" : " (this visit only)"}`}
        </footer>
      )}
      {supabase && <AuthDialog {...auth} />}
    </div>
  );
}
