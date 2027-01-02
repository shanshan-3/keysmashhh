# KEYSMASH

KEYSMASH is a browser typing app for practicing speed and accuracy through timed tests, custom text, and ghost races. Its Apple-style interface follows your light or dark setting and supports phones, keyboard controls, and reduced motion.

The app includes:

- Timed tests of 15, 30, 60, or 120 seconds that always run to the end of the clock, and word tests of 25, 50, or 100 words. Bests from older tests that had both limits are kept and can still be raced.
- Independent Punctuation (with capitals) and Numbers toggles for standard tests, with separate personal bests and ghost races.
- Three lines of text that slide up as you type.
- A 924-word list that covers every letter, with bests kept separate from the original list.
- Missed-key practice that builds text from the letters missed most often in recent runs, and missed-word practice that drills words you mistyped on this device.
- Slow-letter practice that times every two letters in a row, such as "th" or "io", and builds text from the ones that hold you back.
- Quotes in three lengths from public domain books, with the source shown.
- Custom practice text up to 2,000 characters, with remembered applied text and timer settings when browser storage is available.
- Optional mechanical keyboard sounds with 22 switches and a volume control, for physical keyboards. See [sound credits](public/sound-credits.txt).
- A 3D keyboard on larger screens whose keys move as you type, with an on/off setting, mistake flash on wrong keys, and an optional next-key hint. Between tests you can click its keys. See [model credits](public/models/CREDITS.txt).
- Six key color sets (Forest, Ember, Rose, Ocean, Plum, Mono) that repaint the 3D keyboard, keycaps, accent, charts, and share card.
- Key-shaped controls, a streak counter for correct letters in a row, and small animations that an Animations switch or the device setting turns off.
- Backspace fixes the word being typed. Finished words cannot be changed.
- Typing effects: keycaps jump from each letter, finished words ripple, mistakes shake, and the caret grows a tail with your streak. They have their own switch.
- A focus view that hides the settings while a test is running.
- Short results on one screen: your speed on keycaps, how it compares with your usual, accuracy, mistakes, steadiness, best streak, and a slim speed chart. The words and keys you missed open under "See details".
- Past-run browsing with mode filters, 20 runs per page, individual run charts, and Newer/Older controls.
- Progress in plain words: whether you are getting faster, speed and accuracy charts of your last 20 tests, your best for every standard test, a keyboard map of the keys that trip you up, and a calendar of the days you practiced.
- Optional Google and email magic-link login, session restoration, and cloud saving for standard runs.
- Publishable profiles with performance summaries, weekly improvement, and activity charts.
- Ghost races against personal bests or published profile records.
- A shared daily 50-word test each UTC day with a 7-day completion row and shareable result card.
- Casual live friend races for up to 6 people over a shareable 6-character room code, with no account needed.
- Chart.js charts and staggered fade-ins that respect reduced-motion preferences.

Guest typing works without an account. Device history retains the latest 50 runs; signed-in users can browse older saved cloud runs. Custom, quote, missed-key, slow-letter, missed-word, daily, and friend-race results remain local and can be reviewed individually, but are excluded from standard trends, personal bests, public profiles, and ghost races. Account, cloud, and friend-race features require Supabase configuration.

Built with **React**, **JavaScript**, **Vite**, **Chart.js**, **Three.js**, **Tailwind CSS**, and **Supabase**.

## Architecture

KEYSMASH is a React single-page application. Typing, timing, scoring, and ghost playback run in the browser. Optional Supabase services provide authentication and cloud data through direct calls from the frontend.

```mermaid
flowchart LR
    App["React browser app"]
    Local[("Browser local storage")]
    Auth["Supabase Auth"]
    API["Supabase data APIs"]
    DB[("PostgreSQL")]
    App -->|History, records, custom setup| Local
    App -->|Login and sessions| Auth
    App -->|Results, profiles, ghost lookups| API
    API -->|Tables and database functions| DB
```

### Browser application

React components present the typing workspace, results, history, and profiles. The typing engine generates repeatable word sets from a seed, calculates scores, and records pace samples. Ghost playback uses the same seeded text with a recorded progress trace or an average-pace fallback. Shared Chart.js components draw run analytics and profile trends, with tables for exact values.

Vite provides the development server and builds the application into static files. Custom CSS and Tailwind CSS support the visual styling and responsive layout.

### Local persistence

Browser local storage holds recent runs, standard personal bests, the number of tests finished each day, the applied custom text and timer, and key sound, key color, 3D keyboard, animation and typing effect settings. Run history falls back to memory for the current session when storage cannot be written. Custom practice remains on the device and is excluded from standard records and cloud saving.

### Authentication and cloud data

Supabase Auth handles Google and email magic-link login and session restoration. Signed-in users can save completed standard runs to the cloud and manage their profile's handle and publication state.

The frontend accesses PostgreSQL through Supabase table APIs and database functions. Cloud history loads pages of run summaries, fetches detailed samples when a run is selected, and caches visited pages and details. Recent trends load separately so browsing older pages keeps the overview stable.

SQL migrations define the schema, owner access policies, profile summaries, weekly trends, activity data, and ghost lookups. Public profile and ghost functions return only the data needed for those features; raw run analytics remain private to the owner.

### Hosting

The repository has no separate application server. Vercel serves the static frontend, while its configured rewrites let profile, history, login callback, and ghost-race URLs load the application directly. Supabase supplies the optional backend services.
