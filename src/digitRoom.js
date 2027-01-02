// The font's 1 is narrower than its other digits. Giving every digit the room
// of a 0 keeps the label beside a live number still while the number changes.
export function digitRoom(value) {
  const [whole, decimal] = String(value).split(".");
  // A decimal point is under half as wide as a digit.
  const room = Math.max(2, whole.length) + (decimal ? decimal.length + 0.4 : 0);
  return { minWidth: `${room}ch` };
}
