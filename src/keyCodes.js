// US QWERTY mapping from a single character to KeyboardEvent.code values.
// Uppercase letters and shifted symbols pair with the Shift key on the
// opposite hand.
const LEFT_HAND = new Set([
  "Backquote",
  "Digit1",
  "Digit2",
  "Digit3",
  "Digit4",
  "Digit5",
  "KeyQ",
  "KeyW",
  "KeyE",
  "KeyR",
  "KeyT",
  "KeyA",
  "KeyS",
  "KeyD",
  "KeyF",
  "KeyG",
  "KeyZ",
  "KeyX",
  "KeyC",
  "KeyV",
  "KeyB",
]);

const UNSHIFTED = {
  " ": "Space",
  "`": "Backquote",
  "-": "Minus",
  "=": "Equal",
  "[": "BracketLeft",
  "]": "BracketRight",
  "\\": "Backslash",
  ";": "Semicolon",
  "'": "Quote",
  ",": "Comma",
  ".": "Period",
  "/": "Slash",
};

const SHIFTED = {
  "~": "Backquote",
  "!": "Digit1",
  "@": "Digit2",
  "#": "Digit3",
  $: "Digit4",
  "%": "Digit5",
  "^": "Digit6",
  "&": "Digit7",
  "*": "Digit8",
  "(": "Digit9",
  ")": "Digit0",
  _: "Minus",
  "+": "Equal",
  "{": "BracketLeft",
  "}": "BracketRight",
  "|": "Backslash",
  ":": "Semicolon",
  '"': "Quote",
  "<": "Comma",
  ">": "Period",
  "?": "Slash",
};

function withShift(code) {
  return [LEFT_HAND.has(code) ? "ShiftRight" : "ShiftLeft", code];
}

export function codesForChar(char) {
  if (typeof char !== "string" || char.length !== 1) return [];
  const codePoint = char.charCodeAt(0);
  if (codePoint >= 97 && codePoint <= 122) return [`Key${char.toUpperCase()}`];
  if (codePoint >= 65 && codePoint <= 90) return withShift(`Key${char}`);
  if (codePoint >= 48 && codePoint <= 57) return [`Digit${char}`];
  if (UNSHIFTED[char]) return [UNSHIFTED[char]];
  if (SHIFTED[char]) return withShift(SHIFTED[char]);
  return [];
}
