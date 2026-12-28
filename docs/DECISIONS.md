# Decisions

## 2026-12-28: Apple-style design system

- Replaces the neubrutalist look and the dark "Night" theme.
- Light and dark, following the device setting.
- Accent is a green taken from the 3D keyboard's keycaps.
- Geist stays as the font.
- Navigation and page structure are unchanged.

## 2026-12-28: Stats in plain words

- Stats is written for people new to typing tests: tests, speed, words a minute and keys right.
- The trend lines became one labeled bar per test. The accuracy chart became a number with a sentence.

## 2026-12-28: Logo

- The green keycap stays. The letter K became three "typing" dots. A text cursor was tried and read as the letter I.

## 2026-12-28: Motion and loading

- Motion was added after an audit; the list is in `02-design/design-system.md`.
- Chart code loads after the page is quiet. The main script went from 155 KB to 99 KB compressed.
- The 3D keyboard stays on from 768px, not the 1100px the optimization guide suggests, because it is a main feature and only draws while a key moves. It starts off when the browser saves data or the device has 2 GB of memory or less.
