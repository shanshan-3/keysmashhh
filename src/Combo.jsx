import { useRef } from "react";
import { digitRoom } from "./digitRoom.js";

const SHOWN_FROM = 20;
const MILESTONE = 50;

// Correct letters in a row. Hidden from screen readers, because it changes
// with every key.
export default function Combo({ value }) {
  const lastRef = useRef(0);
  const broken = value < SHOWN_FROM;
  if (!broken) lastRef.current = value;
  const shown = lastRef.current;
  if (!shown) return null;
  return (
    <p
      className={broken ? "combo is-broken" : "combo"}
      key={broken ? "broken" : "running"}
      aria-hidden="true"
    >
      <span
        className={shown >= MILESTONE ? "combo-milestone" : undefined}
        key={Math.floor(shown / MILESTONE)}
      >
        <strong key={shown} style={digitRoom(shown)}>
          {shown}
        </strong>
      </span>{" "}
      in a row
    </p>
  );
}
