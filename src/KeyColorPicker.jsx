import { useId } from "react";
import { chooseKeyColors, KEY_COLORS, useKeyColors } from "./keyColors.js";

export default function KeyColorPicker() {
  const current = useKeyColors();
  const name = useId();
  return (
    <fieldset className="key-colors">
      <legend>Key colors</legend>
      <div className="key-colors-list">
        {KEY_COLORS.map(([id, label]) => (
          <label key={id} data-keys={id}>
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={id === current}
              onChange={() => chooseKeyColors(id)}
            />
            <span className="key-colors-caps" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
