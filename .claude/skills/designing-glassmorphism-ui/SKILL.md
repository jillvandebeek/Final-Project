---
name: designing-glassmorphism-ui
description: "Designs GreenCart's Apple inspired glassmorphism visual language: translucent layered surfaces with backdrop blur, vibrancy, depth, Tailwind design tokens, grade colours, readable text on glass, and fallbacks for reduced transparency and weak devices. Use for any visual design decision, design tokens, screen designs, or restyling third party components."
---
# Designing glassmorphism UI

## Principles (in the spirit of Apple's materials)

* Glass is for layers above content (header, sheets, cards over a background), not for everything.
* Hierarchy through depth: background, content surface, floating controls. Two or three levels at most.
* Readability beats beauty: text on glass needs a solid enough tint behind it.
* Colour comes from content (product images, grade colours), the chrome stays neutral.

## Tokens (proposal, as CSS variables used by Tailwind)

```css
:root {
  --glass-bg: rgb(255 255 255 / 0.55);
  --glass-bg-strong: rgb(255 255 255 / 0.78);
  --glass-border: rgb(255 255 255 / 0.45);
  --glass-blur: 16px;
  --glass-shadow: 0 8px 32px rgb(16 24 40 / 0.12);
  --radius-card: 20px;
  --text-strong: rgb(17 24 39);
}
.glass { background: var(--glass-bg); backdrop-filter: blur(var(--glass-blur)) saturate(160%); -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(160%); border: 1px solid var(--glass-border); box-shadow: var(--glass-shadow); }
@media (prefers-reduced-transparency: reduce) { .glass { background: var(--glass-bg-strong); backdrop-filter: none; } }
@supports not (backdrop-filter: blur(1px)) { .glass { background: var(--glass-bg-strong); } }
```

Provide a dark theme with the same structure.

## Scores

* Use the official Green-Score and Nutri-Score badges; around them, grade colours are support only.
* Never rely on colour alone: letter, number and text label are always visible.

## Contrast

* Body text 4.5:1, large text and UI parts 3:1, measured against the worst case background behind the glass.
* Keep the background calm (soft gradient or blurred image) so contrast is predictable.

## Cost

Limit blurred layers on screen (aim for 3 or fewer), blur radius 20 px or less on mobile, never animate the blur.

Output: `docs/specs/ui-design.md` and `src/styles/tokens.css` proposal.

---
Used by: Kai (frontend-engineer), Iris (ui-glass-designer), Aria (accessibility-specialist), Pablo (performance-specialist).
