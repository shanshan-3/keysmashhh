import { memo, useLayoutEffect, useRef, useState } from "react";
import { useTypingEffects } from "./motion.js";
import { playTypedLetter, streakLevel } from "./typingEffects.js";

const WORDS_STEP = 20;
const STEPS_AHEAD = 4;

// Remembered per word, so a keystroke only redraws the words it touches.
const Word = memo(function Word({ text, typed, caretAt, ghostAt, last }) {
  let position = 0;
  return (
    <span className={`typing-word${caretAt < 0 ? "" : " current-word"}`}>
      {[...text, ...(last ? [] : [" "])].map((ch) => {
        const index = position;
        position += ch.length;
        const state =
          typed.length <= index
            ? "untyped"
            : typed.slice(index, index + ch.length) === ch
              ? "correct"
              : "incorrect";
        return (
          <span
            key={index}
            data-caret={index === caretAt || undefined}
            className={`${state}${index === ghostAt ? " ghost-char" : ""}`}
          >
            {ch}
          </span>
        );
      })}
      {last && ghostAt === text.length && (
        <span className="ghost-char" aria-hidden="true">
          &nbsp;
        </span>
      )}
    </span>
  );
});

// Three lines of text. The line being typed stays in the middle once the first
// line is done, and the text slides up under it.
function TypingText({
  words,
  typed,
  combo = 0,
  ghostCursor,
  focused,
  unblurred = false,
}) {
  const viewRef = useRef(null);
  const railRef = useRef(null);
  const [caret, setCaret] = useState(null);
  const cursor = typed.length;
  const effects = useTypingEffects().on;
  const layerRef = useRef(null);
  const playedRef = useRef({ cursor, combo });

  const offsets = [];
  let offset = 0;
  let current = 0;
  for (const [index, word] of words.entries()) {
    if (offset <= cursor) current = index;
    else if (
      index >=
      (Math.floor(current / WORDS_STEP) + STEPS_AHEAD) * WORDS_STEP
    )
      break;
    offsets.push(offset);
    offset += word.length + 1;
  }

  useLayoutEffect(() => {
    const view = viewRef.current;
    const rail = railRef.current;
    function measure() {
      const span = rail.querySelector("[data-caret]");
      const firstSpan = rail.querySelector(".typing-word > span");
      if (!span || !firstSpan) return;
      // Offsets ignore the slide in progress, so the caret never drifts.
      const next = {
        x: span.offsetLeft,
        y: span.offsetTop,
        h: span.offsetHeight,
      };
      const lineHeight = parseFloat(getComputedStyle(view).lineHeight);
      const visibleLines =
        Number.isFinite(lineHeight) && lineHeight > 0
          ? Math.max(1, Math.round(view.clientHeight / lineHeight))
          : 3;
      const keepAbove =
        visibleLines >= 3 ? view.clientHeight / visibleLines : 0;
      next.shift = Math.max(0, next.y - firstSpan.offsetTop - keepAbove);
      setCaret((previous) =>
        previous &&
        Object.keys(next).every((key) => previous[key] === next[key])
          ? previous
          : next,
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    observer.observe(rail);
    window.addEventListener("resize", measure);
    document.fonts.ready.then(measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [words, typed]);

  useLayoutEffect(() => {
    const before = playedRef.current;
    playedRef.current = { cursor, combo };
    if (effects && cursor > before.cursor)
      playTypedLetter(railRef.current, layerRef.current, combo, before.combo);
  }, [cursor, combo, effects]);

  return (
    <>
      <div
        className="typing-text"
        ref={viewRef}
        aria-label="Text to type"
        style={{ filter: focused || unblurred ? undefined : "blur(4px)" }}
      >
        <div
          className="typing-rail"
          ref={railRef}
          style={{ transform: `translateY(${-(caret?.shift || 0)}px)` }}
        >
          {offsets.map((start, index) => {
            const end = start + words[index].length;
            const inWord = (position) =>
              position >= start && position <= end ? position - start : -1;
            return (
              <Word
                key={start}
                text={words[index]}
                typed={typed.slice(start, end + 1)}
                caretAt={inWord(cursor)}
                ghostAt={inWord(ghostCursor)}
                last={index === words.length - 1}
              />
            );
          })}
          {focused && caret && (
            <div
              className="smooth-caret"
              data-streak={effects ? streakLevel(combo) : 0}
              aria-hidden="true"
              style={{
                transform: `translate(${caret.x}px, ${caret.y}px)`,
                height: caret.h,
              }}
            />
          )}
        </div>
      </div>
      {/* Outside the clipped text, so keycaps can jump above the first line. */}
      <div className="typing-effects" ref={layerRef} aria-hidden="true" />
    </>
  );
}

export default memo(TypingText);
