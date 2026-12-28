# Research Brief

- **Topic / Project:** Keysmash: features worth adding next
- **Date Checked:** 2026-12-28
- **Research Lenses:** Technical / API | Product & Competitors | UX & Platform
- **Status:** Draft

## 1. Summary

Keysmash already covers timed tests, sounds, a 3D keyboard, history, profiles and ghost races. The clearest gap is that it records missed keys but does nothing with them: practising mistakes is the most-upvoted request on Monkeytype's tracker and the core of keybr. The standard word list also needs work first, because it has 138 different words and never uses Q, X or Z. Recommended order: a better word list, weak-key practice, then punctuation and numbers.

## 2. Research Questions

| # | Question | Lens | Why It Matters | Status |
|---|---|---|---|---|
| Q1 | What does the app already do, and where is it weak? | Technical | Avoids duplicate work | Answered |
| Q2 | What do other typing apps offer that this one lacks? | Product | Shows gaps | Partial |
| Q3 | What do users ask for repeatedly? | Product | Ranks the gaps | Partial |
| Q4 | What improves typing, and can a browser measure it? | UX | Keeps practice modes honest | Partial |
| Q5 | What limits apply to races, sharing and word sources? | Technical | Rules options in or out | Answered |

## 3. Findings (Primary-Source Backed)

### Technical, API & Feasibility Findings

| Finding | Evidence | Source | Confidence |
|---|---|---|---|
| The word list is small and incomplete | 183 entries, 138 unique, average 3.6 letters; Q, X and Z absent, J appears twice; about one immediate repeat per two 60-word tests (2,000 simulated tests) | [S1] | high |
| A new word list can be added without breaking old ghosts | Runs store `word_set_version`; the generator currently accepts only version 1 | [S1] | high |
| Misses are counted by expected key only | No attempts per key, wrong key typed, or time per key, so a true miss rate is not available yet | [S2] | high |
| keybr chooses keys by speed, not misses | Confidence is target time divided by actual time; the lowest-confidence key becomes the focus | [S3] | high |
| Live races on Supabase Free are possible but capped | 200 concurrent connections, 100 messages per second, 2M messages per month; projects pause after a week of inactivity | [S4], [S5] | high |
| Result images can be made in the browser | Copying a PNG to the clipboard is widely supported on HTTPS; the system share sheet is not available everywhere | [S6], [S7] | high |
| Competitor code and lists carry licence duties | Monkeytype is GPL-3.0; keybr is AGPL-3.0 | [S8], [S9] | high |

### Product, User & Market Findings

| Finding | Evidence | Source | Confidence |
|---|---|---|---|
| People want to practise their mistakes | Monkeytype #44: 89 upvotes, open. keybr #185: 20, open | [S10], [S11] | high |
| Programmers want symbols | keybr #37: 21 upvotes, closed | [S12] | high |
| Live multiplayer is wanted, and still open on Monkeytype | #255: 48 upvotes | [S13] | high |
| Punctuation, numbers and quotes are standard on Monkeytype | Listed in its README | [S8] | high |
| Monkeytype offers daily leaderboards and streaks | Present in its leaderboard contract and user schema | [S14], [S15] | high (code), UI not seen |

### Comparison (sources: [S1], [S8], [S9], [S18] to [S21])

| Need | Keysmash | Monkeytype | keybr | TypeRacer / 10FastFingers |
|---|---|---|---|---|
| Weak-key practice | Shows misses only | `weakspot` modifier | Core feature | Not checked |
| Punctuation and numbers | Custom text only | Yes | Requested in #156 | Passages (TypeRacer) |
| Racing | Recorded ghosts | Pace caret | Not verified | Live races |
| Languages | English | Many | Not verified | About 50 / over 40 |
| Sounds and 3D keyboard | Both | Flat on-screen keymaps | Not verified | Not checked |

### UX, Platform & Regulatory Constraints

| Constraint | Impact on Scope / Design | Source |
|---|---|---|
| WCAG 2.2.1: time limits should be possible to turn off, adjust or extend unless essential | An untimed mode is the safest answer | [S16] |
| Evidence that weak-key drills raise speed was not found | Offer them as focused practice; do not promise results | [S17] |
| A harder word list changes scores | Old bests are not directly comparable; decide how to separate them | [S1] |

## 4. Options & Trade-offs for Stage 01

Size is a relative engineering judgement: S, M or L.

| # | Option | Pros | Cons / Risks | Size | Recommendation |
|---|---|---|---|---|---|
| 1 | Larger word list (version 2) | Covers the whole alphabet; weak-key practice depends on it | Bests need separating from the old list | S | Recommended first |
| 2 | Practise weak keys | Strongest demand; uses data already collected; 3D keyboard could show a heat map | Needs attempts per key for a fair rate | M | Recommended |
| 3 | Punctuation and numbers toggles | Common elsewhere; more realistic typing | Adds modes to bests, ghosts and profiles | M | Recommended |
| 4 | Daily challenge and streak | One shared text per day reuses seeded text; works for guests | A public daily ranking needs login and cheat checks | S guest / L ranked | Recommended, guest version |
| 5 | Share result image | Self-contained | Needs a download fallback | S | Recommended |
| 6 | Untimed mode | Accessibility; calmer practice | Must stay out of timed bests | S | Alternative |
| 7 | Code and symbols practice | Asked for by programmers | Indentation and Tab clash with Tab to restart | M | Alternative |
| 8 | Live multiplayer | Popular request | Realtime caps, reconnects, cheating, needs enough players | L | Later |
| 9 | Global leaderboard | Familiar motivation | Scores are sent by the browser and can be faked | L | Later |

## 5. Unknowns (Not Yet Verified)

| Unknown | Decision It Blocks | How to Resolve |
|---|---|---|
| Whether weak-key drills cause faster typing | Any improvement claim | Read the full papers, or measure in the app |
| Who the target user is (casual, student, programmer) | Order of options 3, 4 and 7 | Ask the owner |
| Whether Supabase will be set up | Options 8 and 9 | Ask the owner |
| Source and licence of a new word list | Option 1 | Pick a permissively licensed or self-written list |
| Current pricing of competing sites; Typing.com features | Positioning | Check official pages manually |
| How typical the GitHub requests are | Ranking | Ask real users; GitHub voters lean technical |

## 6. Sources

| ID | Title / Primary Source | URL | Date Checked |
|---|---|---|---|
| [S1] | This repository: `src/engine.js`, `src/ghosts.js`, `supabase/migrations/0009_owner_ghosts.sql` | Local files | 2026-12-28 |
| [S2] | This repository: `acceptText` in `src/App.jsx` | Local file | 2026-12-28 |
| [S3] | keybr source: `guided.ts`, `target.ts` | <https://github.com/aradzie/keybr.com/tree/master/packages/keybr-lesson/lib> | 2026-12-28 |
| [S4] | Supabase Realtime limits | <https://supabase.com/docs/guides/realtime/limits> | 2026-12-28 |
| [S5] | Supabase pricing | <https://supabase.com/pricing> | 2026-12-28 |
| [S6] | MDN: Clipboard write | <https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/write> | 2026-12-28 |
| [S7] | MDN: Navigator share | <https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share> | 2026-12-28 |
| [S8] | Monkeytype repository | <https://github.com/monkeytypegame/monkeytype> | 2026-12-28 |
| [S9] | keybr repository | <https://github.com/aradzie/keybr.com> | 2026-12-28 |
| [S10] | Monkeytype issue 44 | <https://github.com/monkeytypegame/monkeytype/issues/44> | 2026-12-28 |
| [S11] | keybr issue 185 | <https://github.com/aradzie/keybr.com/issues/185> | 2026-12-28 |
| [S12] | keybr issue 37 | <https://github.com/aradzie/keybr.com/issues/37> | 2026-12-28 |
| [S13] | Monkeytype issue 255 | <https://github.com/monkeytypegame/monkeytype/issues/255> | 2026-12-28 |
| [S14] | Monkeytype leaderboard contract | <https://raw.githubusercontent.com/monkeytypegame/monkeytype/master/packages/contracts/src/leaderboards.ts> | 2026-12-28 |
| [S15] | Monkeytype user schema | <https://raw.githubusercontent.com/monkeytypegame/monkeytype/master/packages/schemas/src/users.ts> | 2026-12-28 |
| [S16] | W3C: Understanding 2.2.1 Timing Adjustable | <https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html> | 2026-12-28 |
| [S17] | Aalto University: 136 million keystrokes (summary only; paper not read) | <https://userinterfaces.aalto.fi/136Mkeystrokes/> | 2026-12-28 |
| [S18] | Monkeytype config schema (`weakspot`, pace caret, keymaps) | <https://raw.githubusercontent.com/monkeytypegame/monkeytype/master/packages/schemas/src/configs.ts> | 2026-12-28 |
| [S19] | TypeRacer about page (passages, languages, races) | <https://data.typeracer.com/misc/about> | 2026-12-28 |
| [S20] | 10FastFingers home page (languages, races) | <https://10fastfingers.com/> | 2026-12-28 |
| [S21] | keybr issue 156 | <https://github.com/aradzie/keybr.com/issues/156> | 2026-12-28 |
