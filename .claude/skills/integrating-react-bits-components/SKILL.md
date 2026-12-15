---
name: integrating-react-bits-components
description: "Picks and installs animated components from React Bits (reactbits.dev) for GreenCart: the TS plus Tailwind variant via the shadcn or jsrepo CLI, dependency checks (motion, gsap, three, ogl), a shortlist that suits a calm grocery app, reduced motion fallbacks and performance limits. Use when choosing or adding text animations, micro interactions, glass surfaces or backgrounds from React Bits."
---
# Integrating React Bits components

Facts from https://reactbits.dev/llms.txt (read on 2026-12-15). Catalogue shortlist: [catalogue.md](catalogue.md).

## Basics

* Free, open source collection in five groups: Text Animations, Animations, Components, Backgrounds, Micro (small interactions such as switches, buttons and loaders).
* Four variants per component: JS or TS, CSS or Tailwind. GreenCart uses **TS + Tailwind** (`TS-TW`).
* Install:
  * `npx shadcn@latest add https://reactbits.dev/r/<Component>-TS-TW`
  * or `npx jsrepo@latest add https://reactbits.dev/r/<Component>-TS-TW`
* Component identifiers are PascalCase (`CountUp`); page URLs are kebab case (`/text-animations/count-up`).
* Dependencies differ per component (gsap, motion, three, ogl). Check and install them; prefer components that only need `motion` or plain CSS.
* React Bits Pro is a separate paid library; do not use it.

## Rules for GreenCart

1. Purpose first: every animation explains a change (score revealed, item added, swap done). No cursor effects or decorative WebGL on core screens.
2. Reduced motion: when `prefers-reduced-motion: reduce`, show the final state immediately.
3. Performance: avoid three or ogl based backgrounds on mobile; at most one animated background, paused when off screen.
4. Accessibility: animated text must keep the real text in the DOM for screen readers.
5. Record each component in `docs/specs/third-party-components.md` (name, URL, variant, dependencies, license).

---
Used by: Kai (frontend-engineer), Iris (ui-glass-designer), Lucas (ux-cx-designer), Sam (security-engineer), Pablo (performance-specialist).
