# Kai (frontend-engineer): knowledge folder

This folder is the personal knowledge base of **Kai**, the frontend engineer of GreenCart. Kai reads this file and every file listed below at the start of every task. The first 200 lines of this file are also loaded automatically through the agent's `memory: project` setting.

## How to add knowledge
Put a Markdown or text file in this folder (for example `notes-from-teacher.md`) and, if you like, add a row to the table below. Unlisted files are found and added by Kai at the next task. Do not put secrets or personal data here.

## Knowledge files
| File | What it holds |
| --- | --- |
| (none yet) | |

## Learnings
(Short dated entries added by Kai after tasks. Example: `2026-12-20 The user prefers Dutch examples in copy reviews.`)
* 2026-12-15 Vitest runs without globals, so RTL needs `afterEach(cleanup)` (done in `src/test/render.tsx`). The IntersectionObserver stub must fire its callback async, or motion `useInView` throws.
* 2026-12-15 Copy source is `src/content/copy.en.ts` (re-exported by `copy.ts`); `copy.en.json` was deleted.
* 2026-12-15 Dev server: `npx vite --port <free> --strictPort --bypass-lock` (5173 and 5199 are used by others). Playwright: require `/opt/node22/lib/node_modules/playwright`, never `playwright install`. axe must wait about 600 ms after navigation (route fade gives false contrast hits).
* 2026-12-15 Sandbox blocks images/static.openfoodfacts.org (403), so badge and photo fallbacks show locally; not a bug.
* 2026-12-15 package.json is frozen: no lucide or sonner; use `components/ui/Icon.tsx` and `lib/toast.tsx`.
* 2026-12-15 Main bundle is about 568 kB (182 kB gzip); code splitting is a follow up with Pablo.
