import { useLayoutEffect, useState } from "react";
import { reducedMotion } from "./motion.js";

const DURATION_MS = 600;

// Counts up to a score. Screen readers only ever get the final number.
export default function CountUp({ value }) {
  const [shown, setShown] = useState(value);
  useLayoutEffect(() => {
    if (reducedMotion.matches) {
      setShown(value);
      return;
    }
    const decimals = Number.isInteger(value) ? 0 : 1;
    let frame;
    let start;
    function step(now) {
      start ??= now;
      const elapsed = Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - (1 - elapsed) ** 3;
      setShown(elapsed === 1 ? value : (value * eased).toFixed(decimals));
      if (elapsed < 1) frame = requestAnimationFrame(step);
    }
    setShown((0).toFixed(decimals));
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{shown}</span>
    </>
  );
}
