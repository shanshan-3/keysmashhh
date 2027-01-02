// One small line drawing per choice. The label next to it carries the meaning.
const SHAPES = {
  standard: "M4 6h16M4 12h16M4 18h9",
  quotes:
    "M10 7H5v6h5V7Zm0 6c0 2.5-1.3 4-4 4.5M19 7h-5v6h5V7Zm0 6c0 2.5-1.3 4-4 4.5",
  practice:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  custom: "m4 20 1-4.5L16.5 4 20 7.5 8.5 19 4 20ZM14 6.5l3.5 3.5",
  missed:
    "M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM9.5 9.5l5 5M14.5 9.5l-5 5",
  slow: "M6 3h12M6 21h12M7 3v3.5L12 12l5-5.5V3M7 21v-3.5L12 12l5 5.5V21",
  time: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3.5 2",
  words: "M5 19 11.5 5h1L19 19M7.5 14h9",
  punctuation: "M8 4v10M8 19v.01M16 17v1c0 1.5-.6 2.4-2 3M16 17v.01",
  numbers: "M5 9h15M4 15h15M10 4 8 20M16 4l-2 16",
  keyboard:
    "M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM7 10v.01M12 10v.01M17 10v.01M8 14h8",
};

export default function ChoiceIcon({ name }) {
  return (
    <svg
      className="choice-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={SHAPES[name]} />
    </svg>
  );
}
