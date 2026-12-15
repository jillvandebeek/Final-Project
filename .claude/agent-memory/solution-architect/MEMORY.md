# Ada (solution-architect): knowledge folder

This folder is the personal knowledge base of **Ada**, the solution architect of GreenCart. Ada reads this file and every file listed below at the start of every task. The first 200 lines of this file are also loaded automatically through the agent's `memory: project` setting.

## How to add knowledge
Put a Markdown or text file in this folder (for example `notes-from-teacher.md`) and, if you like, add a row to the table below. Unlisted files are found and added by Ada at the next task. Do not put secrets or personal data here.

## Knowledge files
| File | What it holds |
| --- | --- |
| (none yet) | |

## Learnings
(Short dated entries added by Ada after tasks. Example: `2026-12-20 The user prefers Dutch examples in copy reviews.`)

* 2026-12-15 Architecture v1: ONE function `netlify/functions/api.ts` (`config.path "/api/*"`) delegating to `server/router.ts`; server code in `server/` (outside functions dir); `shared/` = types + pure domain, the only code both sides import. Spec: docs/specs/architecture.md, ADRs 001 to 003.
* 2026-12-15 Local dev needs no Netlify CLI: `dev/api-dev-plugin.ts` routes /api/* in `vite` to the same router. Integration tests call `handleApiRequest(new Request(...))`.
* 2026-12-15 Installed majors are newer than memory: Vite 8, TypeScript 7, Vitest 5, MSW 3 (`onUnhandledFrame`, not `onUnhandledRequest`), react-router 8, Node >=22.12. Check installed types before assuming an API.
* 2026-12-15 docs.netlify.com was unreachable from the session; Netlify facts were read from `@netlify/functions` 7 types (`SYNCHRONOUS_FUNCTION_TIMEOUT` = 30 s, `config.path` arrays, `method`, `rateLimit`). CDN header names still need Nina to verify.
* 2026-12-15 Otto commits other agents' files while they work; expect files to appear in git mid task. package.json is frozen during parallel work (deps go through Otto).
* 2026-12-15 Domain specs drive contract shapes: re-read green-score-rules, nutrition-rules and product-backlog before finalising contracts (they changed alternatives tiers, display basis, basket snapshot fields).
