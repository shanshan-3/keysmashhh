import { memo, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useKeyColors } from "./keyColors.js";
import { isTypingKey } from "./keySounds.js";

function TypingKeyboard({ ref, active }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const pendingHintRef = useRef([]);
  const clickedRef = useRef(null);
  const [status, setStatus] = useState("loading");
  const colors = useKeyColors();

  useImperativeHandle(
    ref,
    () => ({
      setHint(codes) {
        pendingHintRef.current = codes;
        sceneRef.current?.setHint(codes);
      },
      flashError(code) {
        sceneRef.current?.flashError(code);
      },
    }),
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let keyboard;
    import("./keyboardScene.js")
      .then(({ createKeyboardScene }) =>
        createKeyboardScene(containerRef.current, signal),
      )
      .then(
        (created) => {
          if (signal.aborted) {
            created.dispose();
            return;
          }
          keyboard = created;
          sceneRef.current = created;
          if (pendingHintRef.current.length)
            created.setHint(pendingHintRef.current);
          setStatus("ready");
          window.addEventListener(
            "keydown",
            (event) => {
              if (isTypingKey(event)) keyboard.setKey(event.code, true);
            },
            { capture: true, signal },
          );
          window.addEventListener(
            "keyup",
            (event) => {
              keyboard.setKey(event.code, false);
              // macOS can omit keyup for keys held with Command.
              if (event.key === "Meta") keyboard.releaseAll();
            },
            { capture: true, signal },
          );
          window.addEventListener("blur", () => keyboard.releaseAll(), {
            signal,
          });
        },
        () => {
          if (!signal.aborted) setStatus("failed");
        },
      );
    return () => {
      controller.abort();
      sceneRef.current = null;
      keyboard?.dispose();
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setColors();
  }, [colors]);

  // Once the settings have folded away, show the keyboard without hiding the
  // clock. The clock wins when both do not fit.
  useEffect(() => {
    if (!active || status !== "ready") return;
    let current = true;
    const folding = document.querySelector(".settings-fold").getAnimations();
    Promise.allSettled(folding.map((item) => item.finished)).then(() => {
      if (!current) return;
      const strip = document.querySelector(".live-strip");
      const header = document.querySelector(".masthead");
      const hidden =
        containerRef.current.getBoundingClientRect().bottom +
        16 -
        window.innerHeight;
      const room =
        strip.getBoundingClientRect().top -
        Math.max(0, header.getBoundingClientRect().bottom) -
        8;
      const top = room < 0 ? room : Math.max(0, Math.min(hidden, room));
      if (!top) return;
      // Instant, because typing interrupts a smooth scroll.
      window.scrollBy({ top, behavior: "instant" });
    });
    return () => {
      current = false;
    };
  }, [active, status]);

  function pressClicked(code, down) {
    clickedRef.current = down ? code : null;
    sceneRef.current?.setKey(code, down);
    // Key sounds listen for this, because a click is not a key press.
    window.dispatchEvent(
      new CustomEvent("keysmash:key", {
        detail: { code, phase: down ? "down" : "up" },
      }),
    );
  }
  function releaseClicked() {
    if (clickedRef.current) pressClicked(clickedRef.current, false);
  }

  if (status === "failed")
    return (
      <p className="typing-keyboard-error" role="status">
        The 3D keyboard could not load. Typing still works.
      </p>
    );
  return (
    <div className="typing-keyboard">
      <div
        className="typing-keyboard-view"
        data-playable={(status === "ready" && !active) || undefined}
        ref={containerRef}
        aria-hidden="true"
        // Clicking the picture must not take focus from the typing box.
        onMouseDown={(event) => event.preventDefault()}
        // Between tests the keys can be pressed for fun. Nothing is typed.
        onPointerDown={(event) => {
          if (active || event.button !== 0) return;
          const code = sceneRef.current?.keyAt(event.clientX, event.clientY);
          if (code) pressClicked(code, true);
        }}
        onPointerUp={releaseClicked}
        onPointerLeave={releaseClicked}
        onPointerCancel={releaseClicked}
      />
    </div>
  );
}

export default memo(TypingKeyboard);
