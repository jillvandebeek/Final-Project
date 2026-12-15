---
name: integrating-21st-dev-components
description: "Finds, vets and adapts React and Tailwind components from the 21st.dev community registry for GreenCart: search and preview, install with the shadcn CLI or copy the TSX, record author and license, restyle to GreenCart tokens, and check accessibility, security and bundle cost. Use when picking or adding a 21st.dev component."
---
# Integrating 21st.dev components

Facts from https://21st.dev/llms.txt (read on 2026-12-15).

## What 21st is

A community registry of over 12,000 React + Tailwind + TypeScript components, shadcn/ui compatible, with live previews and copyable TSX. Libraries hosted there include Aceternity UI, Magic UI, Origin UI, Motion Primitives, Kokonut UI, ReUI and HextaUI. Categories include buttons, cards, search, badges, tooltips, notifications, dialogs, tabs, accordion, forms, carousel, backgrounds, text animation.

## Ways to use a component

1. Copy the TSX from the component page.
2. Install with the shadcn CLI using the component's registry URL shown on its page (`npx shadcn@latest add <registry-url>`).
3. Through the 21st MCP or CLI in an AI agent (needs an API key; not set up for this project).

Append `.md` to a component page URL for a markdown version that is easier to read: `https://21st.dev/@<author>/components/<slug>.md`.

Free plan: browsing and search are free; code retrieval, copy or install is limited to 2 per day across web, MCP and CLI. Pick components deliberately.

## Vetting checklist (before adding)

- [ ] Fits a need in the UI or UX spec (not decoration for its own sake)
- [ ] Author, source URL and license recorded in `docs/specs/third-party-components.md`
- [ ] Dependencies listed and acceptable (bundle size, no unknown network calls)
- [ ] Keyboard and screen reader usable; visible focus
- [ ] Respects `prefers-reduced-motion`
- [ ] No `dangerouslySetInnerHTML` with external data, no remote scripts
- [ ] Restyled to GreenCart tokens (no hard coded colours)

## Where it goes

`src/components/ui/<component>.tsx`, with a header comment: source URL, author, license, date, changes made.

---
Used by: Kai (frontend-engineer), Iris (ui-glass-designer), Lucas (ux-cx-designer), Sam (security-engineer).
