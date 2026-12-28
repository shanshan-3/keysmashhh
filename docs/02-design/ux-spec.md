# UX and Responsive Specification

- **Project:** Keysmash
- **Date:** 2026-12-28

## 1. Layout

| Width | Navigation | Layout |
|---|---|---|
| 360px | Header with a menu button | One column, 16px gutter, no 3D keyboard |
| 768px | Header links | Settings wrap to two rows, 3D keyboard shown |
| 1280px | Header links | 1080px column, settings on one row |

## 2. Screens and states

| Screen | Default | Loading | Empty | Error |
|---|---|---|---|---|
| Type | Settings, clock, text, keyboard | Text is instant; the 3D keyboard appears when loaded | Custom: "Apply your text to begin" | "The 3D keyboard could not load. Typing still works." |
| Results | Scores, actions, pace chart, missed keys | None needed | "None. Every key was right the first time." | Storage or cloud save message under the charts |
| Stats, Progress | One-sentence summary, a bar for each of the last 10 tests, missed-key map | "Loading your progress..." | "No tests yet." with Start a test | Message with Try again |
| Stats, Past tests | Selected test, then the table | "Loading your tests..." | "No tests yet." with Start a test | Message with Try again |
| Profile | Totals, bests, weekly charts | Status message | Explains what fills the page | "Profile could not load." with Retry |
| Login | Google and email | Buttons lock while sending | Not applicable | Message inside the window |

## 3. Interaction

- Buttons: quiet grey or green, darker on hover, 97% size when pressed, 45% opacity when disabled.
- Focus: 2px green ring, 3px away from the control.
- Tab restarts a test and Escape leaves it. Arrow keys move between the Stats tabs and between weeks.
- During a test the settings fold away.

## 4. Words on Stats

Written for someone who has never used a typing site.

- Say "test", "speed", "words a minute" and "keys right". Do not say run, net, raw, WPM trend, mode or consistency.
- Lead with one sentence that answers "am I getting better?". It compares the last 5 tests with the 5 before, and only within one test type.
- Each chart opens with a sentence that explains it, such as "You sped up, from about 61 to 66 words a minute."
- Bars carry their number, so no axis has to be read.
- Details such as every second of a test stay folded away.

## 5. Accessibility checklist

- [x] Controls are at least 44px tall.
- [x] Text and control contrast meet WCAG 2.2 AA in both themes (see `design-system.md`).
- [x] Mistakes are underlined or marked with a cross, not shown by color alone.
- [x] Charts have text labels; exact values are in tables or lists.
- [x] Reduced motion is respected.
- [ ] Full screen-reader pass: not done.
- [ ] Profile, login and cloud screens with a real Supabase project: not done.
