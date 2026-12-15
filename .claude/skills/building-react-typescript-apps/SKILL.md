---
name: building-react-typescript-apps
description: "Builds the GreenCart frontend with Vite, React and strict TypeScript: feature folders, typed API client for the internal endpoints, loading, empty, error and offline states, localStorage basket, Tailwind with shadcn/ui conventions, accessible markup, and tests with Vitest and React Testing Library. Use for any frontend implementation or review."
---
# Building React TypeScript apps

## Setup

* Vite + React + TypeScript (`strict: true`), Tailwind CSS, shadcn/ui conventions (`components/ui`, `cn()` helper with `clsx` and `tailwind-merge`, CSS variables for tokens).
* Path alias `@/` for `src/`.

## Structure

```
src/features/{lookup,product,alternatives,basket,search}/
src/components/ui/        shadcn style primitives and copied 21st.dev / React Bits components
src/lib/api.ts            typed calls to /api/* only (never to OFF directly)
src/lib/model/            shared types and pure functions (grade from score, basket score)
src/content/copy.en.json  all user facing text from ux-writer
```

## Rules

* Every async view has loading, empty, error, not found, rate limited and offline states as designed by ux-cx-designer.
* Search only on submit; no fetch per keystroke.
* Basket in `localStorage` (`[{code, units}]`), read safely (try or catch, schema check).
* Text comes from the copy file; no hard coded strings.
* Semantic HTML first; buttons are `<button>`, forms submit on Enter, labels for every input.
* Respect `prefers-reduced-motion` and `prefers-reduced-transparency`.
* Render OFF text as text, never with `dangerouslySetInnerHTML`.

## Testing

Vitest + React Testing Library + MSW for components and hooks; query by role and accessible name. Pure scoring functions get unit tests with the worked examples from the domain specs.

---
Used by: Ada (solution-architect), Kai (frontend-engineer).
