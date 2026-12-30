---
name: killit-design-system
description: Use whenever you create or modify any UI, screen, component, or stylesheet for K!LL!T (exam prep and tech-course learning app). Enforces the warm cream-and-navy brand, light and dark mode parity, and distraction-free study design. Apply before writing any markup or styles.
---

# K!LL!T Design System

> If a screen could belong to any generic edtech app, it is wrong.
> K!LL!T is warm, calm, and exam-serious.

## 1. Philosophy

1. **Warm.** Cream and navy, never sterile. No pure black. In light mode the page is Cream, never White. White is for raised surfaces only. Shadows are soft and navy-tinted.
2. **Distraction-free.** One question, one task, one primary action per screen. Orange is rare (≤10%), so it always means "act here."
3. **Confident and student-friendly.** Bold, legible type. Generous spacing. Friendly 12px corners.
4. **Parity.** Light and dark are equal citizens built from the same semantic tokens. Dark is navy-warm, not black and neon.

Before building any screen, write one line: *"The focal point of this screen is ___."*

## 2. Brand palette (exact values only)

| Name | Hex | Role |
|---|---|---|
| Navy | `#0B1B3A` | Dark page bg, light-mode text |
| Orange | `#E04E0F` | Primary CTA, selected state, key icon |
| Cream | `#F3E9D8` | Light page bg |
| White | `#FFFFFF` | Light raised surfaces, dark-mode text |
| Abyss | `#060F22` | Deepest dark layer (nav, sheets, terminal) |
| Ink Blue | `#1B3263` | Dark surfaces and cards |
| Slate | `#5B6B8C` | Muted text (light), borders (dark) |
| Mist | `#D5DCEA` | Muted text (dark), focus ring (dark) |
| Ember | `#B23A07` | Pressed state, small orange text on light |
| Flame | `#FF7A33` | Hover state |
| Peach | `#FCDCC8` | Warm tint, empty-state backgrounds |
| Sand | `#E2D2B6` | Light borders, pills, tracks |
| Stone | `#A39A8A` | Disabled, tertiary text, placeholder |
| Gold | `#F5B82E` | Streaks and rewards (Navy text on top) |
| Success | `#2FA36B` | Correct states |
| Error | `#D92D43` | Incorrect states, final-minute timer |
| Signal Teal | `#19C3B1` | Code accents, info |

### 60 / 30 / 10
- **60%** Navy + Cream: backgrounds, primary text.
- **30%** Secondary tones (Slate, Ink Blue, Sand, Mist, Stone): surfaces, borders, muted text.
- **10%** Orange: primary CTA, selected state, one key icon. Never more.

## 3. Semantic tokens

Components use **tokens only**. Never hard-code hex in a component.

| Token | Light | Dark |
|---|---|---|
| `--bg` | Cream `#F3E9D8` | Navy `#0B1B3A` |
| `--bg-deep` | Sand @40% | Abyss `#060F22` |
| `--surface` | White | Ink Blue `#1B3263` |
| `--surface-sunken` | Sand @60% | Ink Blue @70% |
| `--border` | Sand `#E2D2B6` | Slate @35% |
| `--text` | Navy | White |
| `--text-muted` | Slate | Mist |
| `--text-disabled` | Stone | Slate |
| `--primary` | Orange | Orange |
| `--primary-hover` | Flame | Flame |
| `--primary-pressed` | Ember | Ember |
| `--primary-strong` | Ember | Ember |
| `--on-primary` | White | White |
| `--success` / `--success-tint` | `#2FA36B` / 12% | `#2FA36B` / 20% |
| `--error` / `--error-tint` | `#D92D43` / 10% | `#D92D43` / 18% |
| `--highlight` / `--on-highlight` | Gold / Navy | Gold / Navy |
| `--info` | Signal Teal | Signal Teal |
| `--focus-ring` | Navy | Mist |

```css
:root {
  --bg: #F3E9D8;
  --bg-deep: rgba(226, 210, 182, .40);
  --surface: #FFFFFF;
  --surface-sunken: rgba(226, 210, 182, .60);
  --border: #E2D2B6;
  --text: #0B1B3A;
  --text-muted: #5B6B8C;
  --text-disabled: #A39A8A;
  --primary: #E04E0F;
  --primary-hover: #FF7A33;
  --primary-pressed: #B23A07;
  --primary-strong: #B23A07;
  --on-primary: #FFFFFF;
  --success: #2FA36B;
  --success-tint: rgba(47, 163, 107, .12);
  --error: #D92D43;
  --error-tint: rgba(217, 45, 67, .10);
  --highlight: #F5B82E;
  --on-highlight: #0B1B3A;
  --info: #19C3B1;
  --focus-ring: #0B1B3A;
  --shadow-1: 0 1px 2px rgba(11,27,58,.06), 0 4px 12px rgba(11,27,58,.05);
  --radius-card: 12px;
  --radius-btn: 14px;
  --radius-pill: 999px;
}

[data-theme="dark"] {
  --bg: #0B1B3A;
  --bg-deep: #060F22;
  --surface: #1B3263;
  --surface-sunken: rgba(27, 50, 99, .70);
  --border: rgba(91, 107, 140, .35);
  --text: #FFFFFF;
  --text-muted: #D5DCEA;
  --text-disabled: #5B6B8C;
  --success-tint: rgba(47, 163, 107, .20);
  --error-tint: rgba(217, 45, 67, .18);
  --focus-ring: #D5DCEA;
  --shadow-1: none; /* dark uses surface shifts + 1px borders */
}

/* System preference fallback when no explicit theme is set */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
    --bg: #0B1B3A; --bg-deep: #060F22; --surface: #1B3263;
    --surface-sunken: rgba(27,50,99,.70); --border: rgba(91,107,140,.35);
    --text: #FFFFFF; --text-muted: #D5DCEA; --text-disabled: #5B6B8C;
    --success-tint: rgba(47,163,107,.20); --error-tint: rgba(217,45,67,.18);
    --focus-ring: #D5DCEA; --shadow-1: none;
  }
}
```

```js
// tailwind.config.js
theme: { extend: { colors: {
  bg: 'var(--bg)', 'bg-deep': 'var(--bg-deep)',
  surface: 'var(--surface)', sunken: 'var(--surface-sunken)',
  border: 'var(--border)', text: 'var(--text)', muted: 'var(--text-muted)',
  primary: { DEFAULT: 'var(--primary)', hover: 'var(--primary-hover)',
             pressed: 'var(--primary-pressed)', strong: 'var(--primary-strong)',
             on: 'var(--on-primary)' },
  success: 'var(--success)', 'success-tint': 'var(--success-tint)',
  error: 'var(--error)', 'error-tint': 'var(--error-tint)',
  highlight: 'var(--highlight)', 'on-highlight': 'var(--on-highlight)',
  info: 'var(--info)',
}}}
```

## 4. Typography

- **Headings:** Sora, a wide geometric sans with a confident, slightly technical feel that suits an exam and tech brand and avoids the Inter default.
- **Body and UI:** DM Sans (humanist-geometric, very legible at small sizes).
- **Code:** JetBrains Mono.
- Never use Inter, Roboto, Arial, or system-default as the visible brand face. System sans is a fallback only.
- Sentence case everywhere. No all-caps body text. Use `font-variant-numeric: tabular-nums` for timers and scores.

| Role | Font | Size / line | Weight |
|---|---|---|---|
| Display | Sora | 32 / 38 | 700 |
| H1 | Sora | 26 / 32 | 700 |
| H2 | Sora | 20 / 26 | 700 |
| Question text | Sora | 20–22 / 28 | 600–700 |
| Body | DM Sans | 16 / 24 (min 16) | 400 |
| Option label | DM Sans | 18 / 24 | 600 (selected 700) |
| Caption | DM Sans | 13 / 18 | 500 |
| Button | Sora | 18–19 / 24 | 700 |

## 5. Spacing, shape, elevation

- 4px grid. Screen padding 20px. Gap between answer options 10–12px. Section gaps 24–32px.
- Radii: cards and options 12px, buttons 12–14px, pills and chips 999px. Nothing rounder.
- Light elevation: `var(--shadow-1)` only (navy-tinted). Dark elevation: surface color shifts plus 1px `--border`. No shadows in dark.
- Prefer whitespace to dividers. Hierarchy comes from size, weight, and space, not stacked boxes.

## 6. Components

All states: default, hover, pressed, focus-visible, disabled. Focus always uses `--focus-ring` (2px, 2px offset).

### Header
Back arrow (left), centered K!LL!T wordmark with orange "!" marks, menu (right). Height 56px, `--bg` background. In exam mode, no extra icons.

### Primary button
Full width, `--primary` fill, `--on-primary` label, 52–56px tall, 14px radius, Sora 18–19px/700. Hover → `--primary-hover`. Pressed → `--primary-pressed`. Disabled → `--surface-sunken` fill, `--text-disabled` label. **One per screen.**

```html
<button class="kl-btn-primary">Next question</button>
```
```css
.kl-btn-primary {
  width: 100%; min-height: 54px; border: 0;
  border-radius: var(--radius-btn);
  background: var(--primary); color: var(--on-primary);
  font: 700 18px/24px 'Sora', sans-serif;
  transition: background-color .15s ease-out;
}
.kl-btn-primary:hover { background: var(--primary-hover); }
.kl-btn-primary:active { background: var(--primary-pressed); }
.kl-btn-primary:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
.kl-btn-primary:disabled { background: var(--surface-sunken); color: var(--text-disabled); }
```

### Secondary / ghost button
`--surface` fill, 1px `--border`, `--text` label. Never orange.

### Answer option
Surface card, 1px `--border`, 12px radius, min-height 52px, letter prefix (A–D) then label.
- **Selected:** solid `--primary` fill, `--on-primary` text, 700 weight, leading check icon.
- **Incorrect:** neutral card with a small `--error` ✕ badge. Do not flood the card red.
- **Correct:** shown in the feedback banner. Do not recolor every option.

```html
<button class="kl-option" role="radio" aria-checked="true" data-state="selected">
  <span class="kl-option__letter">B.</span>
  <span class="kl-option__label">Resource management</span>
</button>
```
```css
.kl-option {
  display: flex; align-items: center; gap: 12px; width: 100%;
  min-height: 52px; padding: 0 16px; text-align: left;
  background: var(--surface); color: var(--text);
  border: 1px solid var(--border); border-radius: var(--radius-card);
  box-shadow: var(--shadow-1);
  font: 600 18px/24px 'DM Sans', sans-serif;
  transition: background-color .15s ease-out, border-color .15s ease-out;
}
.kl-option[data-state="selected"] {
  background: var(--primary); border-color: var(--primary);
  color: var(--on-primary); font-weight: 700;
}
.kl-option:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
```

### Timer pill
`--surface-sunken` pill, orange clock icon, tabular numerals, `--text`. Turns `--error` only in the last 60 seconds. Never flashes, pulses, or shakes.

### Feedback banner
- "Correct!" → `--success-tint` background, `--success` check icon, `--text` label.
- "Not quite." → `--error-tint`, `--error` ✕ icon, `--text` label, with one line pointing to the topic to review.
- Optional streak chip: `--highlight` pill, `--on-highlight` text, drawn flame icon ("7-day streak").
- Never use Success green for small text on Cream (≈3:1). Use it for icons and tints only.

### Progress indicator
Thin 4px bar, `--primary` fill on a `--border`/`--surface-sunken` track, plus "Question 7 of 20" caption. Never animated on loop.

### List rows (Exam prep, Tech courses, Progress)
`--surface` card, leading 2px-stroke icon in `--text`, label, trailing chevron in `--text-muted`. Min height 56px. Orange only on the active row's icon.

### Code / terminal block
Abyss background, Mist text, Signal Teal for prompt and commands, Success for `[✓]`, Gold for warnings. JetBrains Mono 14px. Same in both themes.

### Inputs
`--surface` fill, 1px `--border`, 12px radius, 52px tall. Focus uses `--focus-ring`, **not orange**, so orange keeps its "primary action" meaning. Error → `--error` border plus icon plus message text.

## 7. Distraction-free rules

- One primary action per screen. Orange ≤10% of screen area.
- Exam and quiz mode hides tab bar, banners, promos, and social elements.
- One question at a time. At most 4–5 interactive elements beyond the answer options.
- No gradients, glassmorphism, parallax, autoplay media, or looping animation.
- Motion: 150–200ms ease-out, state changes only. Honor `prefers-reduced-motion` (disable all transitions beyond opacity).
- Celebrate quietly: a banner and a chip. No confetti, no full-screen takeovers.
- Notifications and streak reminders never interrupt an active session.
- Whitespace over dividers.

## 8. Warm UI rules

- Light page = Cream. White only on raised surfaces.
- Neutrals come from Sand, Peach, Stone. No cool grays.
- Icons: 2px stroke, rounded caps, `--text` color. Orange only for the active or key icon.
- Dark = Navy and Ink Blue. Abyss is the deepest layer only. No `#000`.
- Shadows are navy-tinted, never gray or black.

## 9. Anti-slop directives

### Banned patterns
- Purple/blue-to-pink gradients, mesh gradients, glow or neon shadows
- Emoji as UI icons (the streak flame is a drawn SVG, not 🔥)
- Cards with a colored left-border accent
- Uniform 3-up feature-card grids; centered "hero + subtitle + two buttons" layouts
- Glassmorphism, blurred backdrops, floating blobs
- Pure black, cool gray neutrals, default Tailwind blue/indigo
- Fake stats, fake testimonials, lorem ipsum, "John Doe"
- Over-rounding: 12px cards, pills only for chips
- Decorative icons with no function
- Inter, Roboto, or Arial as the visible brand face

### Intentional design
- One focal point per screen, named before building.
- Use real content: course codes like CSC 305, plausible exam questions, real timings.
- Asymmetry and left-alignment are fine. Do not center everything.
- Add K!LL!T-specific character: the wordmark with orange "!", cream warmth, the terminal motif for tech content.

### Voice and microcopy
Direct, encouraging, never gimmicky. Short sentences, sentence case. No emoji in copy. No exclamation marks except the single "Correct!" moment.

### Bad → Good

| Context | Bad | Good |
|---|---|---|
| Quiz card | White card with a 4px orange left border, gradient header, "Test your knowledge! 🚀" | Cream page, "CSC 305 · Question 7 of 20", timer pill, question in Sora 600, four plain option cards |
| Streak celebration | Full-screen confetti, "Awesome job, superstar! 🎉" | Success-tint banner "Correct!" plus Gold chip "7-day streak" with a drawn flame |
| Empty state | Centered illustration of a rocket, "Unlock your potential!", two buttons | Peach-tinted panel, left-aligned: "No attempts yet." / "Start with a 10-question Operating Systems set." / one primary button "Start practice" |

## 10. Accessibility

- Body text contrast ≥4.5:1. Large text and UI icons ≥3:1.
- **White on Orange `#E04E0F` is ≈4.0:1.** It is acceptable only for large or bold text (≥18.66px bold). That is why button labels are 18–19px/700 and selected option labels are 18px/700. For any smaller label on orange, use `--primary-strong` (Ember, ≈6:1) as the fill.
- Orange text on Cream (≈3.3:1) is for large text and icons only. Use Ember for small orange text on light surfaces.
- Never rely on color alone: pair success and error with ✓ / ✕ icons and text.
- Touch targets ≥44×44px. Visible focus ring on every interactive element.
- Verify every token pair in both themes before shipping.

## 11. Theme implementation

- Toggle via `data-theme="light|dark"` on `<html>`. Default to system preference, persist user choice in storage.
- Set the theme before first paint (inline script in `<head>`) to avoid a flash.
- Components reference semantic tokens only.
- Optional theme-switch transition: ≤150ms on `background-color` and `color` only.

## 12. Reference screen: quiz

Top to bottom:
1. Header (back, wordmark, menu)
2. Label "CSC 305 · Question 7 of 20" (Sora 600, centered)
3. Timer pill "12:45"
4. Question: "Which of the following is a primary function of an operating system?"
5. Four options: A. Web page rendering · **B. Resource management (selected)** · C. Code compilation (✕ badge) · D. Network routing
6. Feedback banner "Correct!" plus streak chip "7-day streak"
7. Full-width primary button "Next question"

| Element | Light | Dark |
|---|---|---|
| Page | `--bg` Cream | `--bg` Navy |
| Option cards | White, Sand border | Ink Blue, Slate@35% border |
| Selected option | Orange, white text | Orange, white text |
| Timer pill | Sand@60% | Ink Blue@70% |
| Banner | Success@12% | Success@20% |
| Streak chip | Gold, Navy text | Gold, Navy text |
| CTA | Orange | Orange |

## 13. Do / Don't

**Do**
- Use Cream as the light-mode page and keep White to cards.
- Keep exactly one orange primary button per screen.
- Use drawn 2px-stroke icons, including the streak flame.
- Use ✓ / ✕ icons plus text for every correct or incorrect state.
- Show "Question X of Y" and a thin progress bar in quizzes.
- Use real course codes and plausible exam content.
- Use Ember for small orange text on light surfaces.
- Test both themes at 320px and 430px widths.
- Keep timers calm; switch to Error color only in the final 60 seconds.
- Use `--focus-ring` for all focus states.

**Don't**
- Don't use gradients, glow, glassmorphism, or confetti.
- Don't flood incorrect answers in red.
- Don't use orange for focus rings, links, or decoration.
- Don't use pure black or cool gray anywhere.
- Don't center-align everything or use identical 3-up card grids.
- Don't add promos, banners, or social elements in exam mode.
- Don't use emoji in UI or copy.
- Don't hard-code hex values in components.
- Don't use Inter, Roboto, or Arial as the brand face.
- Don't interrupt a session with notifications or reminders.

## 14. Self-review (run before outputting any UI)

1. Squint test: exactly one focal point and one orange element?
2. Could this be any app? If yes, add K!LL!T character.
3. Is orange ≤10% of the screen?
4. Any banned pattern present? Remove it.
5. Any hard-coded hex? Replace with a token.
6. Does dark mode feel navy-warm, not black and neon?

## 15. Pre-ship checklist

- [ ] Light and dark both render correctly from the same tokens
- [ ] Light page is Cream, not White; dark has no `#000`
- [ ] 60/30/10 balance holds; orange ≤10%
- [ ] Exactly one primary CTA per screen
- [ ] No banned patterns (gradients, emoji icons, left-border cards, glass)
- [ ] No hard-coded hex values in components
- [ ] Text contrast ≥4.5:1; large text and icons ≥3:1
- [ ] White-on-orange labels are ≥18px bold, or use Ember
- [ ] Success and error states use icon plus text, not color alone
- [ ] Visible focus ring on all interactive elements, none in orange
- [ ] Touch targets ≥44px; option rows ≥52px
- [ ] `prefers-reduced-motion` respected; no looping animation
- [ ] Copy is sentence case, with no emoji and no stray exclamation marks
- [ ] Exam mode hides tab bar, promos, and social elements