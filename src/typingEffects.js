import { reducedMotion } from "./motion.js";

const MILESTONE = 50;
const MOST_CAPS = 24;

// How hot the streak is, from 0 to 3.
export function streakLevel(combo) {
  return combo >= 100 ? 3 : combo >= 50 ? 2 : combo >= 20 ? 1 : 0;
}

const between = (low, high) => low + Math.random() * (high - low);

function addPiece(layer, className, x, y, frames, options) {
  const piece = document.createElement("i");
  piece.className = className;
  piece.style.left = `${x}px`;
  piece.style.top = `${y}px`;
  layer.append(piece);
  const animation = piece.animate(frames, options);
  animation.onfinish = animation.oncancel = () => piece.remove();
  return piece;
}

// Keycaps jump up, over words already typed and never the next ones.
function throwCap(layer, x, y, { letter = "", level, side, up }) {
  if (layer.childElementCount >= MOST_CAPS) return;
  const cap = addPiece(
    layer,
    "typed-cap",
    x,
    y,
    [
      { opacity: 0, transform: "translate(-50%, -50%) scale(0.5)" },
      { opacity: 1, offset: 0.15 },
      { opacity: 1, offset: 0.92 },
      {
        opacity: 0,
        transform: `translate(calc(-50% + ${side}px), calc(-50% - ${up}px)) rotate(${side}deg)`,
      },
    ],
    { duration: 480 + level * 60, easing: "cubic-bezier(0.2, 0.8, 0.4, 1)" },
  );
  cap.textContent = letter;
  cap.dataset.tone = level > 0 ? "green" : "cream";
}

// A finished word with no mistakes ripples from its first letter to its last.
function rippleWord(word) {
  [...word.children].forEach((letter, index) =>
    letter.animate(
      [
        {},
        {
          transform: "translateY(-0.2em)",
          color: "var(--accent)",
          offset: 0.4,
        },
        {},
      ],
      { duration: 260, delay: Math.min(index, 12) * 16, easing: "ease-out" },
    ),
  );
}

function missLetter(layer, word, x, y) {
  // Moving the word itself would throw off where the caret is measured.
  for (const typed of word.querySelectorAll(".correct, .incorrect"))
    typed.animate(
      [0, -3, 3, -2, 2, 0].map((shift) => ({
        transform: `translateX(${shift}px)`,
      })),
      { duration: 200 },
    );
  addPiece(
    layer,
    "typed-miss",
    x,
    y,
    [
      { opacity: 0.9, transform: "translate(-50%, -50%) scale(0.5)" },
      { opacity: 0, transform: "translate(-50%, -50%) scale(1.5)" },
    ],
    { duration: 320, easing: "ease-out" },
  );
}

// Plays the effect for the letter just typed, which sits right before the caret.
export function playTypedLetter(rail, layer, combo, comboBefore) {
  if (reducedMotion.matches) return;
  const next = rail.querySelector("[data-caret]");
  if (!next) return;
  const finishedWord = next.previousElementSibling
    ? null
    : next.parentElement.previousElementSibling;
  const letter = next.previousElementSibling ?? finishedWord?.lastElementChild;
  if (!letter) return;

  // Read every position first, so the browser lays out the page only once.
  const box = letter.getBoundingClientRect();
  const origin = layer.getBoundingClientRect();
  const x = box.left + box.width / 2 - origin.left;
  const y = box.top + box.height / 2 - origin.top;
  const level = streakLevel(combo);

  rail
    .querySelector(".smooth-caret")
    ?.animate([{ scale: "1 0.72" }, { scale: "1 1" }], {
      duration: 140,
      easing: "ease-out",
      // The bar alone: scaling the caret would also scale its position.
      pseudoElement: "::after",
    });
  if (letter.classList.contains("incorrect")) {
    missLetter(layer, letter.parentElement, x, y);
    return;
  }
  if (finishedWord) {
    if (!finishedWord.querySelector(".incorrect")) rippleWord(finishedWord);
  } else {
    letter.animate(
      [
        {
          color: "var(--accent)",
          transform: "translateY(0.12em) scale(1.25)",
        },
        {},
      ],
      { duration: 200, easing: "ease-out" },
    );
    throwCap(layer, x, y, {
      letter: letter.textContent,
      level,
      side: -between(8, 24),
      up: between(28, 36) + level * 4,
    });
  }
  if (Math.floor(combo / MILESTONE) > Math.floor(comboBefore / MILESTONE))
    for (let count = 0; count < 9; count++)
      throwCap(layer, x, y, {
        level,
        side: (count - 4) * 20 + between(-8, 8),
        up: between(24, 52),
      });
}
