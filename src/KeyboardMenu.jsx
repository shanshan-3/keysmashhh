import { useEffect, useRef, useState } from "react";
import ChoiceIcon from "./ChoiceIcon.jsx";
import KeySounds from "./KeySounds.jsx";
import AnimationsSwitch from "./AnimationsSwitch.jsx";
import KeyColorPicker from "./KeyColorPicker.jsx";
import Switch from "./Switch.jsx";

export default function KeyboardMenu({ view, running, onDone }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (running) setOpen(false);
  }, [running]);

  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  return (
    <fieldset
      className="keyboard-menu"
      ref={containerRef}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }}
    >
      <legend className="sr-only">Keyboard</legend>
      <div className="segmented">
        <button
          type="button"
          ref={triggerRef}
          aria-label="Keyboard options"
          title="Keyboard options"
          aria-expanded={open}
          aria-controls="keyboard-options"
          onClick={(event) => {
            setOpen(!open);
            // Mouse users go straight back to typing; keyboard focus stays put.
            if (open && event.detail > 0) onDone();
          }}
        >
          <ChoiceIcon name="keyboard" />
          <span className="keyboard-label">Keyboard</span>
        </button>
      </div>
      {/* Stays mounted while closed, because it also plays the sounds. */}
      {/* Focusable, so a click on its text or gaps does not close it. */}
      <div
        id="keyboard-options"
        className="keyboard-menu-panel"
        tabIndex={-1}
        hidden={!open}
      >
        <KeySounds />
        {view.supported && (
          <Switch
            label="3D keyboard"
            checked={view.shown}
            onChange={view.toggle}
          />
        )}
        {view.shown && (
          <Switch
            label="Show next key"
            checked={view.hint}
            onChange={view.toggleHint}
          />
        )}
        <KeyColorPicker />
        <AnimationsSwitch />
      </div>
    </fieldset>
  );
}
