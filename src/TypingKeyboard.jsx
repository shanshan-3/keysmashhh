import { useEffect, useRef, useState } from "react";
import { isTypingKey } from "./keySounds.js";

const MODEL_PAGE =
  "https://sketchfab.com/3d-models/custom-mechanical-keyboard-90d61eec0c484332ab562c5f4eda6f52";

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

  // Bring the keyboard into view as a test starts, but keep the text on screen.
  useEffect(() => {
    if (!active || status !== "ready") return;
    const hidden =
      containerRef.current.getBoundingClientRect().bottom +
      16 -
      window.innerHeight;
    const card = document.querySelector(".typing-card");
    const header = document.querySelector(".masthead");
    const room =
      card.getBoundingClientRect().top -
      Math.max(0, header.getBoundingClientRect().bottom) -
      16;
    const top = Math.min(hidden, room);
    if (top <= 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    window.scrollBy({ top, behavior: reduced.matches ? "instant" : "smooth" });
  }, [active, status]);

  if (status === "failed")
    return (
      <p className="typing-keyboard-credit" role="status">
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
      <p className="typing-keyboard-credit">
        <a href={MODEL_PAGE} target="_blank" rel="noreferrer">
          Keyboard model
        </a>{" "}
        by unknown.fbx,{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY 4.0
        </a>
        , modified
      </p>
    </div>
  );
}
