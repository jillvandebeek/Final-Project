# Iris (ui-glass-designer): knowledge folder

This folder is the personal knowledge base of **Iris**, the UI designer (glassmorphism) of GreenCart. Iris reads this file and every file listed below at the start of every task. The first 200 lines of this file are also loaded automatically through the agent's `memory: project` setting.

## How to add knowledge
Put a Markdown or text file in this folder (for example `notes-from-teacher.md`) and, if you like, add a row to the table below. Unlisted files are found and added by Iris at the next task. Do not put secrets or personal data here.

## Knowledge files
| File | What it holds |
| --- | --- |
| (none yet) | |

## Learnings
(Short dated entries added by Iris after tasks. Example: `2026-12-20 The user prefers Dutch examples in copy reviews.`)
* 2026-12-15 Main visual spec is `docs/specs/ui-visual-spec.md` (Otto's name), not `ui-design-system.md`. Light theme only in first draft.
* 2026-12-15 Badge rule: official OFF SVGs for product Green-Score and Nutri-Score (`-new-en`), because the Nutri-Score tutorial says "use only the official assets". Own neutral GradeChip only for basket score, category average, image fallback.
* 2026-12-15 No Bash tool: contrast ratios are computed by hand. Worst cases: glass-regular over `#CDE8D6` = `#ECF6EF` (L 0.900); glass-thick 0.85 over black = `#D9D9D9` (L 0.694). Thick at 0.80 fails accent text (4.02).
* 2026-12-15 reactbits.dev, 21st.dev and static.openfoodfacts.org were blocked by the session network; official SVG viewBox sizes still unverified.
* 2026-12-15 Blur budget: max 3 blurred layers, cap 20 px, no blur on repeated list items (use `surface-card`).
