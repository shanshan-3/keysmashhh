import "./race-share.css";

export default function Keycaps({
  text = "",
  tone = "cream",
  label,
  items,
  className = "",
}) {
  const caps = Array.isArray(items)
    ? items
    : [...String(text)].map((char) => ({ text: char, tone }));
  const accessibleLabel = label ?? (Array.isArray(items) ? "" : String(text));

  return (
    <span className={className ? `keycaps ${className}` : "keycaps"}>
      {accessibleLabel && <span className="sr-only">{accessibleLabel}</span>}
      {caps.map((cap, index) => {
        if (cap.text === " ") {
          return (
            <span
              key={`space-${index}`}
              className="keycap-space"
              aria-hidden="true"
            />
          );
        }
        const capTone = cap.tone === "green" ? "green" : "cream";
        return (
          <span
            key={cap.key ?? `${cap.text}-${index}`}
            className="keycap"
            data-tone={capTone}
            data-current={cap.current ? "true" : undefined}
            data-press={cap.press || undefined}
          >
            <span aria-hidden="true">{cap.text}</span>
            {cap.label && <span className="sr-only">{cap.label}</span>}
          </span>
        );
      })}
    </span>
  );
}
