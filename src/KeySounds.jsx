import { useEffect, useRef, useState } from "react";
import { clackety } from "clackety";
import {
  isTypingKey,
  loadKeySounds,
  saveKeySounds,
  SOUND_PACKS,
} from "./keySounds.js";

export default function KeySounds({ onDone }) {
  const [settings, setSettings] = useState(loadKeySounds);
  const [failed, setFailed] = useState(false);
  const keyboardRef = useRef(null);
  const readyRef = useRef(false);
  const previewRef = useRef(false);
  const { on, pack, volume } = settings;

  function change(next) {
    const updated = { ...settings, ...next };
    setSettings(updated);
    saveKeySounds(updated);
  }

  function play(code, phase) {
    if (readyRef.current)
      keyboardRef.current?.play(code, phase).catch(() => {});
  }

  useEffect(() => {
    if (!on) return;
    const keyboard = clackety({ switch: pack, volume: volume / 100 });
    keyboardRef.current = keyboard;
    const held = new Set();
    function onDown(event) {
      if (!isTypingKey(event)) return;
      held.add(event.code);
      play(event.code, "down");
    }
    function onUp(event) {
      if (held.delete(event.code)) play(event.code, "up");
    }
    const clear = () => held.clear();
    window.addEventListener("keydown", onDown, true);
    window.addEventListener("keyup", onUp, true);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", onDown, true);
      window.removeEventListener("keyup", onUp, true);
      window.removeEventListener("blur", clear);
      keyboardRef.current = null;
      keyboard.destroy().catch(() => {});
    };
  }, [on]);

  useEffect(() => {
    if (!on) return;
    let active = true;
    // Keys pressed while loading stay silent instead of all playing at once.
    readyRef.current = false;
    setFailed(false);
    keyboardRef.current.setSwitch(pack).then(
      () => {
        if (!active) return;
        readyRef.current = true;
        if (previewRef.current) play("KeyA", "down");
        previewRef.current = false;
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
      readyRef.current = false;
    };
  }, [on, pack]);

  useEffect(() => {
    keyboardRef.current?.setVolume(volume / 100);
  }, [on, volume]);

  return (
    <fieldset className="key-sounds">
      <legend>Key sounds</legend>
      <div className="key-sounds-controls">
        <div className="segmented">
          <button
            type="button"
            aria-label="Key sounds"
            aria-pressed={on}
            onClick={(event) => {
              previewRef.current = !on;
              change({ on: !on });
              // Mouse users go straight back to typing; keyboard focus stays put.
              if (event.detail > 0) onDone();
            }}
          >
            {on ? "On" : "Off"}
          </button>
        </div>
        {on && (
          <>
            <select
              aria-label="Switch sound"
              value={pack}
              onChange={(event) => {
                previewRef.current = true;
                change({ pack: event.target.value });
              }}
            >
              {SOUND_PACKS.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <label className="key-sounds-volume">
              Volume
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={volume}
                aria-valuetext={`${volume}%`}
                onChange={(event) =>
                  change({ volume: Number(event.target.value) })
                }
                onPointerUp={() => play("KeyA", "down")}
              />
              <output>{volume}%</output>
            </label>
          </>
        )}
      </div>
      <p role="status">
        {on && failed && "This sound could not load. Try another switch."}
      </p>
    </fieldset>
  );
}
