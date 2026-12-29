import { useRef, useState } from "react";
import { reducedMotion } from "./motion.js";

const COUNT = 18;

// A handful of loose keycaps that jump up and fall once.
export default function KeycapBurst() {
  const [caps, setCaps] = useState(() =>
    reducedMotion.matches
      ? []
      : Array.from({ length: COUNT }, (_, index) => ({
          x: (index / (COUNT - 1) - 0.4) * 240 + (Math.random() - 0.5) * 30,
          up: 50 + Math.random() * 80,
          tilt: (Math.random() - 0.5) * 240,
          delay: Math.random() * 90,
          size: 10 + Math.random() * 8,
        })),
  );
  const landedRef = useRef(0);
  if (!caps.length) return null;
  return (
    <span
      className="keycap-burst"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        landedRef.current += 1;
        event.stopPropagation();
        if (landedRef.current === COUNT) setCaps([]);
      }}
    >
      {caps.map((cap, index) => (
        <i
          key={index}
          data-tone={index % 2 ? "green" : "cream"}
          style={{
            "--x": `${cap.x}px`,
            "--up": `${-cap.up}px`,
            "--tilt": `${cap.tilt}deg`,
            width: cap.size,
            height: cap.size,
            animationDelay: `${300 + cap.delay}ms`,
          }}
        />
      ))}
    </span>
  );
}
