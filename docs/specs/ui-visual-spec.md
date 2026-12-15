# GreenCart UI visual spec (first draft)

Owner: Iris (ui-glass-designer). Status: first draft for the proof of concept, 2026-12-15.
Audience: Kai (frontend) builds from this; Lucas (UX) owns states and behaviour; Aria (accessibility) and Pablo (performance) review; Wren (copy) owns all words. Placeholder copy in this file is marked *(copy: Wren)* and is only there to show size and position.

Sources: `CLAUDE.md`, `docs/README.md`, `docs/04-green-score.md`, `docs/05-nutri-score-and-health-data.md`, `docs/06-rate-limits-polite-use-and-license.md`, `docs/07-greencart-build-plan.md`, `docs/official-docs/tutorials_get-the-nutriscore.md`, `docs/official-docs/tutorials_get-the-green-score.md`. `docs/specs/ux-flows-and-states.md` did not exist yet when this was written.

---

## 1. Visual language

**Idea:** a calm, light, Apple style interface. A soft, static green and sand gradient sits at the back; content floats above it on frosted surfaces; the only strong colour on screen comes from the score badges and product photos. The chrome stays quiet so the scores can be read at a glance.

Principles:

1. **Readable first.** Every text colour passes WCAG AA against the *worst case* colour that can sit behind its surface, computed without any help from blur. Blur is decoration, never a contrast tool.
2. **Three depth levels, no more.**
   * Level 0, background: static gradient (never animated).
   * Level 1, content surfaces: cards and lists. Translucent white, hairline border, soft shadow.
   * Level 2, floating chrome: sticky header, bottom dock, toast, and (later) sheets. Thicker frost with real `backdrop-filter`.
3. **Colour comes from content.** Grade colours and product photos carry colour; buttons use one deep green accent; everything else is ink on frost.
4. **Generous, soft geometry.** Large radii, 4 px spacing grid, 44 px touch targets.
5. **Quiet motion.** Short fades and small lifts that explain a change (score revealed, item added). Never decorative loops.

**Theme decision:** the first draft ships **light theme only**. Set `<meta name="color-scheme" content="light">` and `color-scheme: light` on `:root` so form controls and scrollbars stay light even when the OS is dark. All colours are CSS custom properties, so a dark theme can be added later by redefining the variables under `.dark` without touching components. Dark theme is a follow up, not part of done for this draft.

---

## 2. Design tokens

### 2.1 Colour values (light)

| Token | Value | Use |
| --- | --- | --- |
| `--bg-base` | `#F3F6EF` | Page background colour under the gradient |
| `--bg-mint` | `#CDE8D6` | Gradient blob, top left. **Darkest background colour: the worst case for all contrast checks** |
| `--bg-teal` | `#CFE7E8` | Gradient blob, top right |
| `--bg-sand` | `#F4E9D6` | Gradient blob, bottom |
| `--glass-regular` | `rgb(255 255 255 / 0.62)` | Level 1 cards (over the static background only) |
| `--glass-thick` | `rgb(255 255 255 / 0.85)` | Level 2 chrome (header, dock, toast, sheet); these may float over product photos |
| `--surface-solid` | `#F9FBF8` | Solid fallback for every glass surface (reduced transparency, no backdrop-filter, footer) |
| `--surface-input` | `rgb(255 255 255 / 0.92)` | Text input fill |
| `--glass-edge` | `rgb(255 255 255 / 0.70)` | Inner top highlight (inset shadow) |
| `--hairline` | `rgb(19 37 29 / 0.10)` | 1 px outer border of cards and chrome (white borders vanish on a pale background) |
| `--border-strong` | `#6B7F75` | Input borders, secondary button borders (meets 3:1, see 4.2) |
| `--ink` | `#13251D` | Primary text, icons |
| `--ink-2` | `#3D5248` | Secondary text, captions, placeholders, "unknown" indicators |
| `--accent` | `#1F6B47` | Primary buttons, links, active nav indicator, positive indicator |
| `--accent-strong` | `#185A3B` | Primary button hover and pressed, text on `--accent-soft` |
| `--accent-soft` | `#DDEFE3` | Delta chips ("+26 points"), selected states |
| `--on-accent` | `#FFFFFF` | Text and icons on `--accent` |
| `--negative` | `#A1401F` | Negative indicator, input error text and border |
| `--info-bg` / `--info-border` | `#E4F1F3` / `#9CC9CF` | Info banner (experimental disclaimer, cached data note) |
| `--warn-bg` / `--warn-border` | `#FBF0DC` / `#E2B868` | Warning banner and "Estimate" pill (missing data, rate limited) |
| `--focus` | `#0E5A8A` | Focus ring (blue on purpose: it never blends with the green accent or a grade colour) |
| `--skeleton` | `rgb(19 37 29 / 0.08)` | Loading placeholders |
| `--scrim` | `rgb(19 37 29 / 0.32)` | Behind a sheet or dialog (if Lucas adds one) |

### 2.2 Grade colours (our own, support only)

These colours are **not** the official badge artwork (see section 3). They are used only for GreenCart's own neutral grade chip and the basket score ring. The letter is always printed, and the score name is always written next to it.

| Token | Fill | Letter colour | Letter on fill |
| --- | --- | --- | --- |
| `--grade-a-plus` | `#0A5C32` | white | 8.11:1 |
| `--grade-a` | `#287A3A` | white | 5.34:1 |
| `--grade-b` | `#7DB33A` | `--ink` | 6.40:1 |
| `--grade-c` | `#F2C230` | `--ink` | 9.57:1 |
| `--grade-d` | `#EE8A2A` | `--ink` | 6.34:1 |
| `--grade-e` | `#E86A3A` | `--ink` | 5.00:1 |
| `--grade-f` | `#B8321F` | white | 5.98:1 |
| `--grade-unknown` | `#A3ACA7` | `--ink` | 6.88:1 |

Nutri-Score grade tokens reuse the same hues: `--nutri-a: var(--grade-a)`, `--nutri-b: var(--grade-b)`, `--nutri-c: var(--grade-c)`, `--nutri-d: var(--grade-d)`, `--nutri-e: var(--grade-e)`, `--nutri-unknown` and `--nutri-na: var(--grade-unknown)`. They are only used for the text fallback when an official Nutri-Score image fails to load (section 3.3); GreenCart never draws its own Nutri-Score logo.

Every letter passes 4.5:1, so the chip letter is readable even at small sizes. Fill against the glass card (worst case composite `#ECF6EF`, see 4.1): A+ 7.33, A 4.83, F 5.41, B 2.27, C 1.52, D 2.29, E 2.90, unknown 2.11. The light fills are below 3:1 against the card, which is acceptable because the fill is not the information (the printed letter and the written label are; WCAG 1.4.1 and 1.4.11). To keep the chip edge visible anyway, every chip gets a 1 px inner ring of `rgb(19 37 29 / 0.25)`.

### 2.3 Radii, spacing, shadows, blur

| Token | Value | Use |
| --- | --- | --- |
| `--radius-sm` | 10px | Chips, small buttons, thumbnails in lists |
| `--radius-md` | 14px | Inputs, buttons, list rows |
| `--radius-lg` | 20px | Cards |
| `--radius-xl` | 28px | Hero card, dock, sheet top corners |
| `--radius-pill` | 9999px | Pills, stepper, nav indicator |
| Spacing | Tailwind default 4 px scale | Page side padding 16 px (mobile) and 24 px (≥768 px); gap between cards 12 px (mobile) and 16 px (desktop); inside cards 16 px (mobile) and 20 px (desktop) |
| `--shadow-card` | `inset 0 1px 0 var(--glass-edge), 0 1px 2px rgb(19 37 29 / 0.04), 0 8px 24px -8px rgb(19 37 29 / 0.12)` | Level 1 |
| `--shadow-float` | `inset 0 1px 0 var(--glass-edge), 0 2px 6px rgb(19 37 29 / 0.06), 0 16px 40px -10px rgb(19 37 29 / 0.20)` | Level 2 |
| `--blur-regular` | 12px | Hero card only |
| `--blur-thick` | 20px | Header, dock, toast, sheet. **20 px is the cap** |
| Saturation | `saturate(160%)` | Together with every blur |

Continuous (squircle) corners: optional progressive enhancement only, `@supports (corner-shape: squircle) { ... corner-shape: squircle; }`. Not required.

### 2.4 Typography

* Font stack, no web font in the first draft (no download, no licence question, native feel on iPhone):
  `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Inter, Roboto, "Helvetica Neue", Arial, sans-serif`.
  "SF Pro Text" and Inter are only used if installed locally; we never ship SF Pro (Apple licence). If the team later wants Inter everywhere, self host one variable `woff2` with `font-display: swap`.
* Numbers that change (scores, quantities, CO2) use `font-variant-numeric: tabular-nums` (Tailwind `tabular-nums`) so they do not jump.

| Style | Size / line height | Weight | Tailwind |
| --- | --- | --- | --- |
| display | 28 / 34 px (32 / 38 at ≥1024 px) | 700 | `text-display` |
| title | 22 / 28 px | 600 | `text-title` |
| title-sm | 18 / 24 px | 600 | `text-title-sm` |
| body | 16 / 24 px | 400 | `text-body` |
| body-sm | 15 / 22 px | 400 | `text-body-sm` |
| caption | 13 / 18 px | 500 | `text-caption` |
| score | 34 / 40 px | 700, tabular | `text-score` |

Inputs are always 16 px so iOS Safari does not zoom on focus. Letter spacing: `-0.01em` for display and title, normal elsewhere. Nothing smaller than 13 px.

### 2.5 Motion (matches the `animating-with-motion` proposal; Lucas owns the final values)

| Token | Value | Use |
| --- | --- | --- |
| `--dur-instant` | 120ms | Hover, press |
| `--dur-quick` | 200ms | Toggles, chip changes, toast in |
| `--dur-exit` | 150ms | Anything leaving (exit faster than enter) |
| `--dur-reveal` | 480ms | Score reveal, ring fill |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Enter |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | Exit |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Ring fill |
| Spring "standard" | stiffness 300, damping 30 | Motion `layout` and list items |
| Stagger | 40 ms per item, max 6 items | Explanation rows, alternatives |
| Press | `scale: 0.97` | Buttons and cards with an action |

Animate only `transform` and `opacity` (plus the ring's `stroke-dashoffset`). Never animate `backdrop-filter`, blur radius, width or height. Under `prefers-reduced-motion: reduce`, everything shows its final state at once (or a fade of at most 120 ms); use `<MotionConfig reducedMotion="user">`.

### 2.6 Ready to paste: `src/styles/tokens.css` (Tailwind v4, CSS first)

If Ada picks Tailwind v3 instead, the same variables work with the v3 snippet in 2.7.

```css
@import "tailwindcss";

:root {
  color-scheme: light;

  --bg-base: #F3F6EF;
  --bg-mint: #CDE8D6;
  --bg-teal: #CFE7E8;
  --bg-sand: #F4E9D6;

  --glass-regular: rgb(255 255 255 / 0.62);
  --glass-thick: rgb(255 255 255 / 0.85);
  --surface-solid: #F9FBF8;
  --surface-input: rgb(255 255 255 / 0.92);
  --glass-edge: rgb(255 255 255 / 0.70);
  --hairline: rgb(19 37 29 / 0.10);
  --border-strong: #6B7F75;

  --ink: #13251D;
  --ink-2: #3D5248;
  --accent: #1F6B47;
  --accent-strong: #185A3B;
  --accent-soft: #DDEFE3;
  --on-accent: #FFFFFF;
  --negative: #A1401F;
  --info-bg: #E4F1F3;
  --info-border: #9CC9CF;
  --warn-bg: #FBF0DC;
  --warn-border: #E2B868;
  --focus: #0E5A8A;
  --skeleton: rgb(19 37 29 / 0.08);
  --scrim: rgb(19 37 29 / 0.32);

  --grade-a-plus: #0A5C32;
  --grade-a: #287A3A;
  --grade-b: #7DB33A;
  --grade-c: #F2C230;
  --grade-d: #EE8A2A;
  --grade-e: #E86A3A;
  --grade-f: #B8321F;
  --grade-unknown: #A3ACA7;

  --blur-regular: 12px;
  --blur-thick: 20px;

  --shadow-card: inset 0 1px 0 var(--glass-edge), 0 1px 2px rgb(19 37 29 / 0.04), 0 8px 24px -8px rgb(19 37 29 / 0.12);
  --shadow-float: inset 0 1px 0 var(--glass-edge), 0 2px 6px rgb(19 37 29 / 0.06), 0 16px 40px -10px rgb(19 37 29 / 0.20);

  --header-h: 56px;
  --dock-h: 72px;
}

@theme inline {
  --color-bg-base: var(--bg-base);
  --color-glass: var(--glass-regular);
  --color-glass-thick: var(--glass-thick);
  --color-surface: var(--surface-solid);
  --color-input: var(--surface-input);
  --color-hairline: var(--hairline);
  --color-border-strong: var(--border-strong);
  --color-ink: var(--ink);
  --color-ink-2: var(--ink-2);
  --color-accent: var(--accent);
  --color-accent-strong: var(--accent-strong);
  --color-accent-soft: var(--accent-soft);
  --color-on-accent: var(--on-accent);
  --color-negative: var(--negative);
  --color-info: var(--info-bg);
  --color-info-border: var(--info-border);
  --color-warn: var(--warn-bg);
  --color-warn-border: var(--warn-border);
  --color-focus: var(--focus);
  --color-skeleton: var(--skeleton);
  --color-scrim: var(--scrim);
  --color-grade-a-plus: var(--grade-a-plus);
  --color-grade-a: var(--grade-a);
  --color-grade-b: var(--grade-b);
  --color-grade-c: var(--grade-c);
  --color-grade-d: var(--grade-d);
  --color-grade-e: var(--grade-e);
  --color-grade-f: var(--grade-f);
  --color-grade-unknown: var(--grade-unknown);

  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Inter, Roboto, "Helvetica Neue", Arial, sans-serif;

  --text-display: 1.75rem;   --text-display--line-height: 2.125rem; --text-display--font-weight: 700; --text-display--letter-spacing: -0.01em;
  --text-title: 1.375rem;    --text-title--line-height: 1.75rem;    --text-title--font-weight: 600;   --text-title--letter-spacing: -0.01em;
  --text-title-sm: 1.125rem; --text-title-sm--line-height: 1.5rem;  --text-title-sm--font-weight: 600;
  --text-body: 1rem;         --text-body--line-height: 1.5rem;
  --text-body-sm: 0.9375rem; --text-body-sm--line-height: 1.375rem;
  --text-caption: 0.8125rem; --text-caption--line-height: 1.125rem; --text-caption--font-weight: 500;
  --text-score: 2.125rem;    --text-score--line-height: 2.5rem;     --text-score--font-weight: 700;

  --radius-sm: 10px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-xl: 28px;

  --shadow-card: var(--shadow-card);
  --shadow-float: var(--shadow-float);

  --blur-regular: var(--blur-regular);
  --blur-thick: var(--blur-thick);

  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
}

/* Level 0: static background. Put it on a fixed layer, not background-attachment: fixed (janky on iOS). */
.app-bg {
  position: fixed; inset: 0; z-index: -1;
  background-color: var(--bg-base);
  background-image:
    radial-gradient(60% 50% at 10% 0%, var(--bg-mint) 0%, transparent 70%),
    radial-gradient(50% 45% at 95% 15%, var(--bg-teal) 0%, transparent 70%),
    radial-gradient(70% 60% at 50% 105%, var(--bg-sand) 0%, transparent 70%);
}

/* Level 1 without blur: list rows, alternative cards, basket rows, summary blocks. */
@utility surface-card {
  background: var(--glass-regular);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}

/* Level 1 with blur: product hero card only (one per screen). */
@utility glass-card {
  background: var(--glass-regular);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-card);
  -webkit-backdrop-filter: blur(var(--blur-regular)) saturate(160%);
  backdrop-filter: blur(var(--blur-regular)) saturate(160%);
}

/* Level 2: header, dock, toast, sheet. */
@utility glass-chrome {
  background: var(--glass-thick);
  border: 1px solid var(--hairline);
  box-shadow: var(--shadow-float);
  -webkit-backdrop-filter: blur(var(--blur-thick)) saturate(160%);
  backdrop-filter: blur(var(--blur-thick)) saturate(160%);
}

/* Fallbacks: solid surfaces. Text contrast is already AA without blur, so these mainly help calm and speed. */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass-card, .glass-chrome { background: var(--surface-solid); }
}
@media (prefers-reduced-transparency: reduce) {
  .glass-card, .glass-chrome, .surface-card {
    background: var(--surface-solid);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .app-bg { background-image: none; }
}

/* Focus ring that stays visible on glass, on accent buttons and on photos. */
:where(a, button, input, select, textarea, [tabindex]):focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
  box-shadow: 0 0 0 2px #FFFFFF;          /* white halo between element and ring */
  border-radius: inherit;
}

/* Focus must not hide under sticky chrome (WCAG 2.4.11). */
html {
  scroll-padding-top: calc(var(--header-h) + 16px);
  scroll-padding-bottom: calc(var(--dock-h) + 16px + env(safe-area-inset-bottom));
}
@media (min-width: 768px) { html { scroll-padding-bottom: 16px; } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; scroll-behavior: auto !important; }
}
```

Note: the `.glass-card` selectors inside `@supports` and `@media` target the class names that Tailwind v4 generates for `@utility`; Kai should verify this in the build and, if needed, move the fallbacks into the `@utility` blocks as nested rules.

### 2.7 Tailwind v3 alternative (`tailwind.config.ts`, `theme.extend`)

```ts
extend: {
  colors: {
    "bg-base": "var(--bg-base)", glass: "var(--glass-regular)", "glass-thick": "var(--glass-thick)",
    surface: "var(--surface-solid)", input: "var(--surface-input)", hairline: "var(--hairline)",
    "border-strong": "var(--border-strong)", ink: "var(--ink)", "ink-2": "var(--ink-2)",
    accent: { DEFAULT: "var(--accent)", strong: "var(--accent-strong)", soft: "var(--accent-soft)" },
    "on-accent": "var(--on-accent)", negative: "var(--negative)",
    info: { DEFAULT: "var(--info-bg)", border: "var(--info-border)" },
    warn: { DEFAULT: "var(--warn-bg)", border: "var(--warn-border)" },
    focus: "var(--focus)", skeleton: "var(--skeleton)", scrim: "var(--scrim)",
    grade: { "a-plus": "var(--grade-a-plus)", a: "var(--grade-a)", b: "var(--grade-b)", c: "var(--grade-c)",
             d: "var(--grade-d)", e: "var(--grade-e)", f: "var(--grade-f)", unknown: "var(--grade-unknown)" },
  },
  fontFamily: { sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"Segoe UI"', 'Inter', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'] },
  fontSize: {
    display: ["1.75rem", { lineHeight: "2.125rem", fontWeight: "700", letterSpacing: "-0.01em" }],
    title: ["1.375rem", { lineHeight: "1.75rem", fontWeight: "600", letterSpacing: "-0.01em" }],
    "title-sm": ["1.125rem", { lineHeight: "1.5rem", fontWeight: "600" }],
    body: ["1rem", { lineHeight: "1.5rem" }], "body-sm": ["0.9375rem", { lineHeight: "1.375rem" }],
    caption: ["0.8125rem", { lineHeight: "1.125rem", fontWeight: "500" }],
    score: ["2.125rem", { lineHeight: "2.5rem", fontWeight: "700" }],
  },
  borderRadius: { sm: "10px", md: "14px", lg: "20px", xl: "28px" },
  boxShadow: { card: "var(--shadow-card)", float: "var(--shadow-float)" },
  backdropBlur: { regular: "12px", thick: "20px" },
  transitionTimingFunction: { out: "cubic-bezier(0.22, 1, 0.36, 1)", in: "cubic-bezier(0.4, 0, 1, 1)", "in-out": "cubic-bezier(0.65, 0, 0.35, 1)" },
  transitionDuration: { instant: "120ms", quick: "200ms", exit: "150ms", reveal: "480ms" },
}
```
In v3, write `surface-card`, `glass-card` and `glass-chrome` as `@layer components` classes with the same declarations as in 2.6.

---

## 3. Score badges: official assets versus our own

### 3.1 What the docs say

* **Nutri-Score:** "Please use only the official assets to display the Nutri-Score" (`official-docs/tutorials_get-the-nutriscore.md`, summarised in `docs/05`). The tutorial recommends the transition ("blue banner", new formula) logos to avoid ambiguity: `https://static.openfoodfacts.org/images/attributes/dist/nutriscore-{a|b|c|d|e|unknown|not-applicable}-new-en.svg`.
* **Green-Score:** OFF provides official visuals `https://static.openfoodfacts.org/images/attributes/dist/green-score-{a-plus|a|b|c|d|e|f|unknown}.svg` (`docs/04`, tutorial). The score is "materialized by a colored leaf-shaped logo" (`off_green-score.md`).
* Both names and logos are third party marks. The docs do not state a licence for redistributing the SVG files.

### 3.2 Decision

| Where | What we show |
| --- | --- |
| A product's Green-Score (product page, result rows, alternative cards, basket rows) | **Official OFF Green-Score SVG** plus our written label next to it |
| A product's Nutri-Score (same places) | **Official OFF Nutri-Score transition SVG (`-new-en`)** plus our written label |
| No grade (`unknown`, `not-applicable`, missing, null) | The official `unknown` or `not-applicable` SVG plus the reason text (Lucas and Wren own the reason copy) |
| **Basket score** (our own weighted average) | **Our own neutral grade chip and ring** (section 6.4), never the official logo, because it is not an official Green-Score. Clearly labelled, for example "Basket score, weighted average of Green-Scores" *(copy: Wren)* |
| Category baseline in "why this score" | Our own small grade chip labelled "Category average" |
| Official image failed to load | Our own neutral grade chip with the score name written out (`onError` swap) |

Why: the Nutri-Score docs explicitly ask for official assets only, so drawing our own Nutri-Score style badge would break a documented rule. Using the official Green-Score visual too keeps both scores consistent and recognisable. Our own chip is neutral (a rounded square with a letter, no leaf, no banner, no imitation of either logo) and is only used for numbers GreenCart computes itself or as a broken image fallback.

Loading: link the official URLs directly (they are documented; product photos already come from OFF image hosts, so the CSP needs `img-src` for `static.openfoodfacts.org` and `images.openfoodfacts.org`). Self hosting copies is cleaner for privacy and offline demos, but needs Leonie's go ahead on redistribution first.

Never colour alone: every badge has the letter inside the artwork **and** a visible text label: "Green-Score D" plus the impact word from the `docs/04` grade table (Very low, Low, Moderate, High, Very high) plus "35/100". The image is then decorative (`alt=""`) because the visible text says the same; where no visible label fits (compact rows), the image gets `alt="Green-Score D"` / `alt="Nutri-Score E"`. Aria to confirm.

### 3.3 Our neutral grade chip (`GradeChip`)

```
 ┌────┐
 │ C  │  Basket score        <- label always visible, ink, title-sm
 └────┘  52/100 · Moderate   <- ink-2, body-sm, tabular-nums
```
* Rounded square, `rounded-sm`, fill = grade token, letter colour per the table in 2.2, `ring-1 ring-inset ring-[rgb(19_37_29/0.25)]`.
* Sizes: S 28 px (letter 15 px / 700), M 40 px (letter 20 px / 700), L 64 px (letter 32 px / 700).
* "A+" fits in S at 13 px letter size. Unknown shows "?" plus the word "Unknown". Not applicable shows "N/A".
* `aria-hidden="true"` on the chip; the visible label carries the meaning.

---

## 4. Contrast and fallbacks

### 4.1 Method

Relative luminance and contrast as in WCAG 2.2. Worst case composites (alpha blending, no blur, no saturation credit):

| Surface | Worst case behind it | Composite | Luminance |
| --- | --- | --- | --- |
| `glass-regular` card | `--bg-mint` (darkest gradient stop). Rule: Level 1 glass never floats over photos | `#ECF6EF` | 0.900 |
| `glass-thick` chrome | **pure black** (a dark product photo scrolling under the header or dock) | `#D9D9D9` | 0.694 |
| Text directly on the page background | `--bg-mint` | `#CDE8D6` | 0.755 |
| Solid fallback | none | `#F9FBF8` | 0.959 |

### 4.2 Results (all computed)

| Foreground | On glass card | On chrome over black | On page background | On solid fallback | Needs |
| --- | --- | --- | --- | --- | --- |
| `--ink` text | 14.50 | 11.36 | 12.30 | 15.41 | 4.5 |
| `--ink-2` text | 7.60 | 5.95 | 6.45 | 8.08 | 4.5 |
| `--accent` text and links | 5.84 | 4.57 | 4.95 | 6.20 | 4.5 |
| `--negative` text and icons | 5.81 | not used on chrome | not used | 6.17 | 4.5 |
| `--focus` ring (vs surface) | 6.67 | 5.22 | 5.66 | 7.09 | 3.0 |
| `--focus` ring vs its white halo | 7.37 | 7.37 | 7.37 | 7.37 | 3.0 |
| `--border-strong` (input edge) | 3.86 | not used | 3.28 | 4.10 | 3.0 |
| White on `--accent` button | 6.46 | | | | 4.5 |
| White on `--accent-strong` | 8.19 | | | | 4.5 |
| `--accent-strong` on `--accent-soft` chip | 6.84 | | | | 4.5 |
| `--ink` on info and warn banners | above 12 | | | | 4.5 |

Why `glass-thick` is 0.85: at 0.80 over black, accent text would drop to 4.02. At 0.85 everything passes even with a black photo behind. Rule for Kai: **on header and dock, only `--ink`, `--ink-2` and `--accent` are allowed as text colours.**

### 4.3 Fallbacks

* **No `backdrop-filter` support:** `glass-card` and `glass-chrome` switch to `--surface-solid` (snippet in 2.6).
* **`prefers-reduced-transparency: reduce`:** all glass and card surfaces become `--surface-solid`, blur off, background gradient off (flat `--bg-base`). Note: Chromium supports this media query; Safari on iOS does not expose the "Reduce Transparency" setting to the web, which is exactly why our fills already pass AA without blur.
* **Forced colours (Windows high contrast):** do not override; make sure borders are real `border` (not only shadows) so surfaces stay outlined. All our cards have a 1 px `--hairline` border for this reason.

### 4.4 Blur budget (low end phones)

* Blur radius cap: **20 px** (`--blur-thick`); hero card 12 px.
* **At most 3 blurred elements visible at once:** header, dock and one of (hero card, toast, sheet). On the product page with a toast showing, the hero card is the third; Lucas should avoid a sheet over a toast.
* **No blur on repeated items**: result rows, alternative cards and basket rows use `surface-card` (translucent fill, no `backdrop-filter`). Over a smooth static gradient this looks the same and costs nothing.
* Never animate blur or the opacity of a blurred element; move sheets and toasts with `transform` only.
* The background is pure CSS gradients: no image, no canvas, no WebGL, no animation.

---

## 5. Layout system

* Breakpoints: Tailwind defaults. Design at 375 px, check at 320 px (reflow, WCAG 1.4.10). Tablet `md` 768 px, desktop `lg` 1024 px.
* Container: `max-w-[1120px] mx-auto px-4 md:px-6`.
* Mobile chrome: sticky glass header (56 px) at the top and a glass bottom dock (72 px plus safe area) with two items. Page content gets `pb-[calc(var(--dock-h)+env(safe-area-inset-bottom)+16px)]`.
* Desktop chrome (≥768 px): the dock disappears; navigation moves into the header (Search, Basket with count). Header stays sticky.
* Touch targets: 44 by 44 px minimum for every control (stepper buttons included).
* Icons: **Lucide** (`lucide-react`, tree shaken, 1.75 px stroke, 20 px default, 24 px in the dock). Icons used: `Search`, `ScanBarcode` (only if the camera extra is built), `ShoppingBasket`, `Leaf`, `ThumbsUp`, `ThumbsDown`, `CircleHelp`, `Equal`, `Info`, `TriangleAlert`, `Car`, `ArrowRight`, `Plus`, `Minus`, `Trash2`, `Check`, `ExternalLink`, `ChevronRight`, `ChevronLeft`.

### 5.1 Header and dock

```
Mobile header (glass-chrome, sticky top, h-56)
┌───────────────────────────────────────────┐
│ ‹ Back         GreenCart (leaf)     [🧺 3]│   back only on sub pages; basket button with count
└───────────────────────────────────────────┘

Mobile dock (glass-chrome, fixed bottom, rounded-xl, inset 12px from edges)
┌───────────────────────────────────────────┐
│     (Search icon)        (Basket icon) 3  │
│      Search                Basket         │   caption labels always visible
└───────────────────────────────────────────┘
```
* Active dock item: `--accent-soft` pill behind icon and label, label in `--ink` 600, plus `aria-current="page"`. Inactive: `--ink-2`. The pill shape (not only colour) marks the active item.
* Basket count: small pill, `bg-accent text-on-accent`, caption size, min width 20 px; the visible number is part of the link name, for example "Basket, 3 items" *(copy: Wren)*.

---

## 6. Screens

All screens: `.app-bg` behind everything, header, content, footer (section 6.6), dock on mobile.

### 6.1 Home (search)

**Decision: one combined input** ("Search by name or barcode" *(copy: Wren)*). Rationale: one obvious place to start; mobile users do not have to choose between two fields; both paths are submit only anyway (no search as you type). Routing rule proposal for Lucas and Ada: after stripping spaces, 8 to 14 digits means barcode lookup, anything else means name search. A separate camera button can sit inside the field later (optional extra) without changing the layout.

```
Mobile 375
┌───────────────────────────────┐
│ header                        │
│                               │
│  Shop greener,                │  display, ink
│  one product at a time.       │  (copy: Wren)
│  See the Green-Score and      │  body, ink-2
│  Nutri-Score of any product.  │
│                               │
│ ┌ glass-card (hero) ────────┐ │
│ │ Product name or barcode   │ │  label, caption 500, ink
│ │ ┌───────────────────────┐ │ │
│ │ │ 🔍 e.g. hazelnut spread│ │ │  input h-52, rounded-md, surface-input,
│ │ └───────────────────────┘ │ │  border-strong, 16 px text
│ │ Type a name or the 8 to 13│ │  hint, caption, ink-2
│ │ digit number under the    │ │
│ │ barcode.                  │ │
│ │ [        Search         ] │ │  primary button, full width, h-52
│ └───────────────────────────┘ │
│                               │
│  Try an example               │  title-sm
│  (Nutella) (Bio-Time) (Oxfam) │  secondary pills, demo barcodes from docs/07
│                               │
│ footer                        │
│ dock                          │
└───────────────────────────────┘
```
* Desktop: hero card centred, `max-w-[640px]`, the input and button on one row (input grows, button auto width).
* Error state (visual only; Lucas owns rules): input border becomes `--negative` 2 px, message below in `--negative` with `TriangleAlert` icon, linked with `aria-describedby`.

### 6.2 Search results

```
┌───────────────────────────────┐
│ header (‹ Back)               │
│ [ input with the query    🔍 ]│  same input, compact h-48, not in a card
│ 12 results for "choco"        │  caption, ink-2, role=status
│                               │
│ ┌ surface-card row ─────────┐ │
│ │ ┌────┐ Nutella            │ │  thumb 56x56 rounded-sm, object-contain on white
│ │ │img │ Ferrero · 400 g    │ │  name body 600 (2 line clamp), brand caption ink-2
│ │ └────┘ [GS D] [NS E]   ›  │ │  official badges, height 28, alt text (no label room)
│ └───────────────────────────┘ │
│ ┌ row ... ─────────────────┐  │  gap 8 px, whole row is one link, min h 80
└───────────────────────────────┘
```
* Desktop: list stays one column, `max-w-[760px]`, rows get a hover lift (`translateY(-1px)`, shadow a bit stronger, 120 ms).
* Thumbnails: OFF small front image, fixed `width`/`height` attributes, `loading="lazy"` after the first 4, `decoding="async"`, white tile behind (many product photos have white backgrounds; a white tile looks intentional on glass). Missing image: `Leaf` icon in `--ink-2` on `--accent-soft` tile.
* Note for Felix and Lucas: legacy search returns the world `ecoscore_grade`, not the Belgian one; the badge in this list can differ from the product page. Visual suggestion: no extra marker; the product page shows the authoritative grade.

### 6.3 Product page

```
Mobile 375
┌───────────────────────────────┐
│ header (‹ Back)               │
│ ┌ glass-card hero ──────────┐ │
│ │      ┌──────────┐         │ │  image tile 160x160 (mobile), white, rounded-lg
│ │      │  photo   │         │ │
│ │      └──────────┘         │ │
│ │ Nutella                   │ │  title (h1)
│ │ Ferrero · 400 g           │ │  body ink-2
│ │                           │ │
│ │ ┌───────────┐┌──────────┐ │ │  two score tiles, side by side, equal width
│ │ │ [GS svg]  ││ [NS svg] │ │ │  official SVG height 56
│ │ │Green-Score││Nutri-Score│ │ │  label caption 500 ink
│ │ │D · High   ││E          │ │ │  value body-sm 600
│ │ │impact     ││           │ │ │
│ │ │35/100     ││          │ │ │  tabular-nums ink-2
│ │ └───────────┘└──────────┘ │ │
│ │ (i) Estimate: some data   │ │  warn pill, only when estimated
│ │     was missing           │ │
│ │ [ + Add to basket       ] │ │  primary, full width, h-52
│ └───────────────────────────┘ │
│ ┌ info banner ──────────────┐ │  first view only or always small (Lucas)
│ │ (i) Green-Score is        │ │  info-bg, ink, body-sm, link "About the scores"
│ │ experimental outside FR...│ │
│ └───────────────────────────┘ │
│                               │
│ Why this Green-Score          │  title (h2)
│ ┌ surface-card ─────────────┐ │
│ │ [D] Category average      │ │  GradeChip S + text; "Chocolate spread..." 42/100
│ │ ─────────────────────────│ │  hairline divider
│ │ 👎 Origins unknown     -5 │ │  explanation rows (6.3.1)
│ │ 👎 Packaging           -2 │ │
│ │ ＝ No environmental      0 │ │
│ │    label                  │ │
│ │ ＝ No palm oil           0 │ │
│ │ ─────────────────────────│ │
│ │ Total  42 - 7 = 35 → D    │ │  body 600, tabular
│ └───────────────────────────┘ │
│                               │
│ ┌ surface-card CO2 fact ────┐ │
│ │ 🚗  About 3.6 kg CO2e      │ │  text-score size number, ink
│ │     for this 400 g jar    │ │  body ink-2
│ │     like driving ~19 km   │ │  (numbers and copy: Sven, Wren)
│ └───────────────────────────┘ │
│                               │
│ Greener alternatives          │  title (h2)
│ ┌ alternative card ─────────┐ │  vertical stack on mobile (6.3.2)
│ └───────────────────────────┘ │
│ View on Open Food Facts ↗     │  link, accent, body-sm
│ footer                        │
└───────────────────────────────┘
```

Desktop (≥1024 px): two columns, 5/7 split, `gap-6`.
* Left column (sticky, `top: calc(var(--header-h) + 16px)`): hero card with image 220 px, name, badges, add button, disclaimer banner.
* Right column: "Why this score", CO2 fact, alternatives as a 2 column grid (3 columns at ≥1280 px only if the right column is wide enough; otherwise 2).

Score tiles: `surface-card` inside the hero would be a second glass layer on glass; instead use a plain tile with `bg-white/70`, `rounded-lg`, `border border-hairline`, padding 12 px, no shadow, no blur.

#### 6.3.1 Explanation rows ("why this score")

Each row: icon (20 px) + text + value. Indicators are **not colour only**: icon shape, a written value with sign, and a visually hidden prefix.

| State | Icon (Lucide) | Icon colour | Value text | Hidden prefix for screen readers |
| --- | --- | --- | --- | --- |
| Positive (bonus) | `ThumbsUp` | `--accent` | `+20` in `--accent`, 600 | "Bonus:" |
| Negative (penalty) | `ThumbsDown` | `--negative` | `-5` in `--negative`, 600 | "Penalty:" |
| Neutral (zero) | `Equal` | `--ink-2` | `0` in `--ink-2` | "No effect:" |
| Unknown or missing data | `CircleHelp` | `--ink-2` | "Unknown" in `--ink-2` | "Unknown:" |

Which adjustment counts as which state is Sven's rule (sustainability spec); the icon set follows `docs/07` 3.4 (thumbs up, thumbs down, question mark). Row layout: `grid grid-cols-[20px_1fr_auto] gap-3 items-start py-3`, text body-sm ink, optional second line caption ink-2. Values use `tabular-nums` and right alignment. Rows are a `<ul>`; dividers are `border-t border-hairline`.

#### 6.3.2 Alternative card

```
┌ surface-card ───────────────────┐
│ ┌────┐ Bio-Time organic spread  │  thumb 64, name body 600, brand caption
│ │img │ Bio-Time · 400 g         │
│ └────┘                          │
│ [GS B]  [NS ?]   ( +26 points ) │  official badges h-32, delta chip accent-soft
│ 👍 Organic and fair trade labels │  reason, body-sm, ink (copy: Wren/Sven)
│ [ View ]        [ + Add ]       │  secondary and primary, h-44
└─────────────────────────────────┘
```
* Delta chip: `bg-accent-soft text-accent-strong rounded-pill px-2.5 h-7 caption 600`, text includes the word "points" so it is not a bare number.
* No horizontal carousel (hard with keyboard and screen readers, hides cards). Mobile: stacked. Desktop: grid.
* Fewer than 3 alternatives or none: Lucas defines the state; visually an `surface-card` with `Leaf` icon and body text.

### 6.4 Basket page

```
Mobile 375
┌───────────────────────────────┐
│ header                        │
│ Your basket                   │  display (h1)
│                               │
│ ┌ glass-card summary ───────┐ │  the one blurred card on this page
│ │   ╭───────╮               │ │
│ │  ╱  ┌──┐   ╲  Basket score│ │  ScoreRing 120 px, GradeChip M centred
│ │ │   │C │    │ 52/100      │ │  title-sm + score tabular
│ │  ╲  └──┘   ╱  Moderate    │ │
│ │   ╰───────╯               │ │
│ │ Based on 7 of 9 products  │ │  coverage text, body-sm ink
│ │ [███████████░░░]          │ │  coverage bar h-2, accent on skeleton track
│ │ ───────────────────────── │ │
│ │ 🚗 About 12 kg CO2e        │ │  title-sm
│ │    like driving ~63 km    │ │  body-sm ink-2 (copy and numbers: Sven)
│ └───────────────────────────┘ │
│                               │
│ ┌ best swap, surface-card ──┐ │
│ │ Best swap                 │ │  title-sm
│ │ Nutella → Bio-Time spread │ │  ArrowRight icon between names
│ │ ( +6 basket points )      │ │  delta chip
│ │ [ Swap ]                  │ │  primary h-44
│ └───────────────────────────┘ │
│                               │
│ Items (9)                     │  title (h2)
│ ┌ basket row, surface-card ─┐ │
│ │ ┌───┐ Nutella      [GS D] │ │  thumb 48, name body 600, official badge h-28
│ │ │img│ 400 g · default     │ │  "default weight" flag: warn pill when used
│ │ └───┘ weight              │ │
│ │ (−) 2 (+)          [🗑]   │ │  stepper pill + remove icon button 44x44
│ └───────────────────────────┘ │
│ footer, dock                  │
└───────────────────────────────┘
```
* **ScoreRing:** SVG, 120 px mobile / 144 px desktop, stroke 10 px, round caps, track `--skeleton`, progress stroke = grade token of the basket grade, starting at 12 o'clock. The number and the grade letter are always printed, so the ring is a redundant graphic. `role="img"` on the wrapper is not needed; the visible text is read. Fill animation: `stroke-dashoffset` over `--dur-reveal` with `--ease-in-out`; reduced motion shows the final value at once.
* Unknown basket score (no scored items): ring track only, GradeChip unknown "?", label "No score yet" *(copy: Wren)*.
* **Quantity stepper:** pill `rounded-pill border border-border-strong bg-input h-11`, two icon buttons 44 by 44 (`Minus`, `Plus`, accessible names "Decrease quantity of Nutella" / "Increase quantity of Nutella" *(copy: Wren)*), the count in the middle `min-w-8 text-center tabular-nums body 600` with `aria-live="polite"` handled per Lucas. At quantity 1 the minus button stays enabled or becomes remove: Lucas decides; visual for disabled is `opacity-40` plus `cursor-not-allowed` (disabled controls are exempt from contrast).
* Desktop (≥1024 px): two columns, items list 7/12 on the left, summary card and best swap stacked in a sticky right column (`top: calc(var(--header-h) + 16px)`).
* Empty basket: centred `surface-card`, `ShoppingBasket` icon 40 px in `--ink-2`, title-sm, body, primary button back to search.

### 6.5 Shared visual states (Lucas owns when they appear)

* **Loading:** skeletons in the exact shape of the result (hero: image square, two lines, two badge tiles; rows: thumb plus two lines). Fill `--skeleton`, `rounded` matching the real element. Animation: opacity pulse 1.6 s between 0.6 and 1; off under reduced motion.
* **Toast:** `glass-chrome rounded-lg`, bottom centre above the dock (`bottom: calc(var(--dock-h) + 12px + safe area)`), max width 420 px, icon (`Check` in `--accent`) plus body-sm ink text, optional text button "Undo" in `--accent`. Enter: `y: 12 → 0`, opacity 0 → 1, `--dur-quick`, `--ease-out`; exit `--dur-exit`. Announced through a polite live region.
* **Banners:** info (`--info-bg`, border `--info-border`, `Info` icon ink) and warning (`--warn-bg`, border `--warn-border`, `TriangleAlert` icon ink). `rounded-md`, padding 12 px, body-sm ink. Used for: experimental disclaimer, rate limited, showing cached data, search unavailable.
* **Estimate pill:** `bg-warn border border-warn-border rounded-pill h-7 px-2.5 caption 600 ink` with `Info` icon 14 px, word "Estimate" always written.
* **Not found / error:** centred `surface-card`, Lucide icon 40 px `--ink-2` (`CircleHelp` for not found, `TriangleAlert` for errors), title-sm, body, one primary action, one text link (for example "Add it on Open Food Facts ↗").

### 6.6 Footer (every page)

* Solid surface (no blur, keeps the blur budget free): `bg-surface border-t border-hairline`, padding 24 px 16 px, plus dock clearance on mobile. Text caption/body-sm in `--ink-2` (8.08:1), links in `--accent` with underline (links in text must not rely on colour; keep underline).
* Content, in this order *(final copy: Wren and Leonie; base text from `docs/06`)*:
  1. Attribution: "Product data from Open Food Facts (openfoodfacts.org), available under the Open Database License. Images CC BY-SA." with links.
  2. Disclaimer: the Green-Score is experimental outside France and its formula can change (text from `docs/04`).
  3. Data is crowdsourced and may be incomplete or wrong.
  4. Link "About the scores".
* On the product page, the product specific link "View on Open Food Facts" sits above the footer (6.3), as `docs/06` asks for a product page link when showing a product's data.

---

## 7. Components

Preference for the first draft: **plain shadcn/ui style components written with Tailwind** (copy into `src/components/ui/`, restyle to our tokens). They are small, accessible (Radix where needed) and add no animation libraries. No three.js, ogl or gsap.

| Component | Source | Why | Styling notes |
| --- | --- | --- | --- |
| `Button` (primary, secondary, ghost, icon) | shadcn/ui Button, https://ui.shadcn.com/docs/components/button | Variants via `cva`, no extra runtime | Primary `bg-accent text-on-accent hover:bg-accent-strong rounded-md h-11 md:h-12 px-5 font-semibold`; secondary `bg-white/70 border border-border-strong text-ink`; ghost `text-accent hover:bg-accent-soft`; icon 44 by 44; press `scale-[0.97]` over 120 ms |
| `Input` | shadcn/ui Input, https://ui.shadcn.com/docs/components/input | Plain input | `h-12 rounded-md bg-input border border-border-strong text-body text-ink placeholder:text-ink-2 pl-11` (search icon inside, `aria-hidden`) |
| `Card` | shadcn/ui Card, https://ui.shadcn.com/docs/components/card | Structure only | Replace the default classes with `surface-card` or `glass-card` |
| `Badge` (pills: estimate, default weight, delta) | shadcn/ui Badge, https://ui.shadcn.com/docs/components/badge | Tiny | Variants `warn`, `accent-soft`, `count` as in 6.x |
| `Skeleton` | shadcn/ui Skeleton, https://ui.shadcn.com/docs/components/skeleton | Tiny | `bg-skeleton`; pulse disabled under reduced motion |
| `Toast` | shadcn/ui Sonner, https://ui.shadcn.com/docs/components/sonner (adds the `sonner` package) | Built in live region, stacking, swipe | Theme with `glass-chrome`, our radius and offset above the dock. If Ada wants zero extra packages: a 40 line custom toast with `role="status"` is fine |
| `ScoreBadge` | Custom | Official SVG + visible label (3.2) | Explicit `width`/`height` to avoid layout shift |
| `GradeChip` | Custom | Our neutral chip (3.3) | Tokens from 2.2 |
| `ScoreRing` | Custom SVG | Basket score (6.4) | No library needed |
| `ExplanationRow` | Custom | 6.3.1 | |
| `QuantityStepper` | Custom | 6.4 | Two `Button` icon variants |
| `Header`, `BottomDock`, `Footer`, `Banner`, `EmptyState` | Custom | Layout pieces | `glass-chrome` for header and dock only |
| Score number count up (optional) | React Bits **Count Up** (`CountUp`), https://reactbits.dev/text-animations/count-up, variant TS + Tailwind: `npx shadcn@latest add https://reactbits.dev/r/CountUp-TS-TW` | The only motion effect worth a dependency: makes the score reveal feel alive | Optional, low priority. Kai must check its dependencies (expected: `motion`, already in the stack) and that the final number is in the DOM from the start for screen readers and reduced motion. If it needs anything else, drop it and use a plain fade |

**21st.dev:** no component chosen for the first draft. The shadcn base covers every need, the free plan allows only 2 code retrievals per day, and 21st.dev could not be reached to vet anything. Candidates for later (to vet with the checklist in `integrating-21st-dev-components`): a nicer dock and a bottom sheet.

**Not used, on purpose:** animated or WebGL backgrounds (Aurora style effects, Silk, Iridescence), React Bits Glass Surface (adds SVG filter cost and we already have a CSS glass utility), cursor effects, Click Spark, Spotlight Card. They add cost and distraction without explaining anything.

Every third party component goes into `docs/specs/third-party-components.md` (name, URL, author, licence, variant, dependencies) when Kai installs it.

### 7.1 Focus style

* `:focus-visible` only (no ring on mouse click): 2 px `--focus` outline, 2 px offset, with a 2 px white halo (snippet in 2.6). Ring vs halo 7.37:1, ring vs every surface at least 5.2:1, so it stays visible on glass, on the green button and on photos.
* Whole row links (result rows, basket rows): the ring goes around the row's `rounded-lg` shape.
* Inputs: the same ring plus border colour change to `--focus`.
* Sticky chrome never covers the focused element (`scroll-padding` in 2.6).

---

## 8. Checklist for Kai

- [ ] `tokens.css` pasted, `.app-bg` layer rendered once in the root layout
- [ ] Only `glass-card` (one per screen) and `glass-chrome` (header, dock, toast) use blur; lists use `surface-card`
- [ ] Header and dock text limited to `--ink`, `--ink-2`, `--accent`
- [ ] Official Green-Score and Nutri-Score (`-new-en`) SVGs with visible labels; own `GradeChip` only for basket, category average and image fallback
- [ ] Every score shows letter + written score name + number or impact word
- [ ] Explanation rows: icon shape + signed value + hidden prefix
- [ ] Focus ring visible everywhere; `scroll-padding` set
- [ ] 44 px targets; 16 px inputs; tabular numbers for scores and quantities
- [ ] Reduced motion, reduced transparency and no `backdrop-filter` checked in the browser
- [ ] Checked at 320 px width and 200 percent text zoom
