# Design System

- **Project:** Keysmash
- **Date:** 2026-12-28
- **Source of truth:** the tokens at the top of `src/index.css`
- **Theme support:** light and dark, following the device setting

## 1. Visual direction

Apple-style: quiet surfaces, strong type, one accent. It replaces the neubrutalist look (hard borders, solid yellow blocks, boxed controls).

- Cards separate from the page by tone. They have no borders and no shadows.
- Shadows appear only on things that float: menus, the login window and the "Click here" prompt.
- Only the header is translucent.
- Green marks actions, the current word and the main line in a chart. Nothing else uses it.
- The green comes from the 3D keyboard's dark keycaps (about `#4d6542`).

## 2. Color tokens

| Token | Light | Dark | Role |
|---|---|---|---|
| `--canvas` | `#f5f5f7` | `#000000` | Page |
| `--surface` | `#ffffff` | `#1c1c1e` | Cards, menus |
| `--fill` | `#e8e8ed` | `#2c2c2e` | Quiet buttons, control tracks |
| `--thumb` | `#ffffff` | `#636366` | Selected part of a control |
| `--text` | `#1d1d1f` | `#f5f5f7` | Main text |
| `--muted` | `#65656a` | `#a1a1a6` | Secondary text |
| `--line` | `#d9d9de` | `#38383a` | Gridlines, table rows |
| `--control-line` | `#86868b` | `#7c7c80` | Input borders, quiet chart marks |
| `--accent` | `#456440` | `#93c08a` | Links, focus ring, chart line |
| `--accent-fill` | `#486843` | `#4d7047` | Main button, switches |
| `--accent-hover` | `#3c5838` | `#5a8053` | Main button on hover |
| `--accent-tint` | `#dfe9dc` | `#26352a` | Current word, selected row, new best |
| `--danger` | `#c9001a` | `#ff7a70` | Mistakes, errors |

### Contrast (WCAG 2.2 AA needs 4.5 for text, 3 for controls and marks)

| Pair | Light | Dark |
|---|---|---|
| Text on page | 15.5 | 19.3 |
| Secondary text on page | 5.3 | 8.2 |
| Secondary text on card | 5.8 | 6.6 |
| Secondary text on quiet fill | 4.7 | 5.4 |
| Untyped letters on current word | 4.6 | 5.0 |
| Mistake on current word | 4.8 | 5.1 |
| Green text on page | 6.1 | 10.1 |
| Green text on card | 6.7 | 8.2 |
| Green text on tint | 5.3 | 6.2 |
| White on main button | 6.3 | 5.6 |
| White on main button, hover | 7.9 | 4.5 |
| Quiet chart marks on card | 3.6 | 4.1 |
| Switch on, against card | 6.3 | 3.0 |

## 3. Typography

Geist for the interface. Geist Mono only for the text being typed and for key labels.

| Role | Size | Weight | Tracking |
|---|---|---|---|
| Result number | 72 to 120px | 600 | -0.05em |
| Page title | 34 to 48px | 600 | -0.03em |
| Section heading | 24px | 600 | -0.015em |
| Card heading | 19px | 600 | -0.015em |
| Body | 16px | 400 | 0 |
| Controls | 15px | 400, selected 600 | 0 |
| Labels and notes | 14px | 400 | 0 |
| Typing text | 18px phone, 24px desktop | 400 | 0 |

Apple's SF Pro may not be shipped on a website, so Geist stands in for it.

## 4. Space, corners, depth

- Spacing: 4, 8, 12, 16, 24, 32, 48, 64px. Page width 1080px. Gutter 32px, or 16px on phones.
- Card padding: 24px, or 16px on phones.
- Corners: 6px key labels, 10px inputs, 12px control tracks, 18px cards, full for buttons and switches.
- `--shadow` for floating surfaces, `--thumb-shadow` for the selected part of a control.

## 5. Components

| Component | Class | Notes |
|---|---|---|
| Button | `.button`, `.button.primary` | One primary per screen |
| Text button | `.text-button` | Green text, underlined on hover |
| Segmented control | `.segmented`, `.stats-tabs` | Selected part is raised and bold |
| Switch | `.switch` | Knob position shows the state, not color alone |
| Card | listed under "Charts and tables" | Charts, totals and tables |
| Charts | `src/LineChart.jsx` | Read their colors from the tokens and redraw when the theme changes |

## 6. Motion

Motion explains a change or marks a finished test. It never decorates.

| Where | Motion | Time |
|---|---|---|
| Buttons | Shrink to 97% while pressed | 150ms |
| Segmented controls and tabs | The highlight slides to the new choice | 240ms |
| Switches | Knob slides | 200ms |
| Options menu, login window | Fade and move in, and fade out on close | 180ms |
| Page sections | Fade and rise 8px | 250ms |
| Final score | Counts up from zero | 600ms |
| New personal best | One small pop | 420ms |
| Bars | Grow from the baseline, oldest first | 450ms |
| 3D keyboard | Fades in once loaded | 200ms |
| Progress line | Glides to each new position | 120ms |

- While someone types, only the caret, the progress line and the keyboard move. Words and live numbers stay still.
- `prefers-reduced-motion` turns all of it off, including the score count.
- Screen readers get the final score only, never the counting.
- The sliding highlight needs CSS anchor positioning. Older browsers show the plain highlight.
