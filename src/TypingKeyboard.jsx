import { useEffect, useRef, useState } from "react";
import { isTypingKey } from "./keySounds.js";

export default function TypingKeyboard({ active }) {
  const containerRef = useRef(null);
  const [status, setStatus] = useState("loading");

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
      keyboard?.dispose();
    };
  }, []);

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
        ref={containerRef}
        aria-hidden="true"
        // Clicking the picture must not take focus from the typing box.
        onMouseDown={(event) => event.preventDefault()}
      />
    </div>
  );
}
